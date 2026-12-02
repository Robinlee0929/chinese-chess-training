import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import test from 'node:test';

const toolSource = readFileSync(new URL('./bump-cache.mjs', import.meta.url), 'utf8');
const parserSource = readFileSync(new URL('./vendor/acorn/acorn.mjs', import.meta.url));
function installParser(root) {
  mkdirSync(join(root, 'tools/vendor/acorn'), { recursive: true });
  writeFileSync(join(root, 'tools/vendor/acorn/acorn.mjs'), parserSource);
}
// Deliberately create modules out of order. Unrelated nested directories stay excluded.
const files = {
  'z.js': "export const label = '棋盤';\n",
  'main.js': "import './a.js?v=deadbeef00';\n",
  'a.js': "import './z.js?v=deadbeef00';\nexport const turn = 1;\n",
  'css/style.css': '/* 棋盤 */\nbody { color: red; }\n',
  'index.html': '<link href="./css/style.css?v=deadbeef00">\n<script type="module" src="./main.js?v=deadbeef00"></script>\n',
  'ignored.mjs': 'not a cache asset\n',
  'nested/ignored.js': 'not a root module\n',
};
const canonicalInput = [
  files['css/style.css'],
  "import './z.js';\nexport const turn = 1;\n",
  "import './a.js';\n",
  files['z.js'],
].join('\0');
const expectedVersion = createHash('sha256').update(canonicalInput).digest('hex').slice(0, 10);

for (const eol of ['LF', 'CRLF', 'CR', 'MIXED']) {
  test(`${eol}: canonical cache version, read-only check, and idempotent bump`, (t) => {
    const fixtureRoot = mkdtempSync(join(tmpdir(), 'chess-cache-eol-'));
    t.after(() => {
      // Delete only this test's freshly created directory under the real temp directory.
      const target = realpathSync(fixtureRoot);
      assert.equal(dirname(target), realpathSync(tmpdir()));
      assert.match(basename(target), /^chess-cache-eol-/);
      rmSync(target, { recursive: true, force: true });
    });
    const convert = (text) => {
      let line = 0;
      return text.replace(/\n/g, () => eol === 'LF' ? '\n' : eol === 'CRLF' ? '\r\n'
        : eol === 'CR' ? '\r' : ['\r\n', '\r', '\n'][line++ % 3]);
    };
    const originals = new Map();
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(fixtureRoot, path)), { recursive: true });
      const text = convert(content);
      originals.set(path, text);
      writeFileSync(join(fixtureRoot, path), text);
    }
    const binary = Buffer.from([0, 255, 13, 10, 128]);
    writeFileSync(join(fixtureRoot, 'ignored.png'), binary);
    mkdirSync(join(fixtureRoot, 'tools'));
    const fixtureTool = join(fixtureRoot, 'tools', 'bump-cache.mjs');
    writeFileSync(fixtureTool, toolSource);
    installParser(fixtureRoot);
    const run = (...args) => spawnSync(process.execPath, [fixtureTool, ...args], { encoding: 'utf8' });
    const snapshot = () => Object.fromEntries(Object.keys(files).map(path =>
      [path, readFileSync(join(fixtureRoot, path), 'utf8')]));

    const bump = run();
    assert.equal(bump.status, 0, bump.stderr);
    const generated = snapshot();
    const version = generated['index.html'].match(/style\.css\?v=([0-9a-f]+)/)?.[1];
    assert.equal(version, expectedVersion, `${eol} must hash the canonical LF input`);
    console.log(`${eol}_FIXTURE_CACHE_VERSION: ${version}`);
    // The existing bump may replace tokens, but must not rewrite source EOL or other bytes.
    for (const [path, before] of originals) {
      assert.equal(generated[path], before.replace(/\?v=deadbeef00/g, `?v=${expectedVersion}`), path);
    }
    assert.deepEqual(readFileSync(join(fixtureRoot, 'ignored.png')), binary);

    const check = run('--check');
    assert.equal(check.status, 0, check.stdout + check.stderr);
    assert.deepEqual(snapshot(), generated, '--check must not write');
    assert.equal(run().status, 0);
    assert.deepEqual(snapshot(), generated, 'a second bump must not change content');

    // Meaningful source changes must still invalidate the cache, without --check fixing them.
    writeFileSync(join(fixtureRoot, 'z.js'), convert("export const label = '新棋盤';\n"));
    const changed = snapshot();
    const stale = run('--check');
    assert.equal(stale.status, 1, 'changed source must fail the cache check');
    assert.deepEqual(snapshot(), changed, 'a failing --check must also remain read-only');
  });
}

test('transfer subdirectory, Worker URLs and parent imports share the content cache version', (t) => {
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'chess-cache-transfer-'));
  t.after(() => {
    const target = realpathSync(fixtureRoot);
    assert.equal(dirname(target), realpathSync(tmpdir()));
    assert.match(basename(target), /^chess-cache-transfer-/);
    rmSync(target, { recursive: true, force: true });
  });
  const fixtureFiles = { ...files,
    'main.js': "void import('./game-transfer/ui.js');\n",
    'game-transfer/ui.js': "new Worker(new URL('./validation-worker.js', import.meta.url), {type:'module'});\n",
    'game-transfer/validation-worker.js': "import '../a.js';\nimport './core/parser.js';\n",
    'game-transfer/core/parser.js': "export const version = 1;\n",
  };
  for (const [file, text] of Object.entries(fixtureFiles)) {
    mkdirSync(dirname(join(fixtureRoot, file)), { recursive: true });
    writeFileSync(join(fixtureRoot, file), text);
  }
  mkdirSync(join(fixtureRoot, 'tools'));
  writeFileSync(join(fixtureRoot, 'tools/bump-cache.mjs'), toolSource);
  installParser(fixtureRoot);
  const run = (...args) => spawnSync(process.execPath, [join(fixtureRoot, 'tools/bump-cache.mjs'), ...args], { encoding:'utf8' });
  assert.equal(run().status, 0); assert.equal(run('--check').status, 0);
  const version = readFileSync(join(fixtureRoot, 'index.html'), 'utf8').match(/\?v=([a-f0-9]+)/)[1];
  for (const file of ['main.js','game-transfer/ui.js','game-transfer/validation-worker.js']) {
    const text=readFileSync(join(fixtureRoot,file),'utf8');
    assert.ok([...text.matchAll(/\.{1,2}\/[^'"\s]+\.js\?v=([a-f0-9]+)/g)].every(match=>match[1]===version));
    assert.doesNotMatch(text,/\.js['"]/);
  }
  writeFileSync(join(fixtureRoot,'game-transfer/core/parser.js'), 'export const version = 2;\n');
  assert.equal(run('--check').status,1);assert.equal(run().status,0);
  assert.notEqual(readFileSync(join(fixtureRoot,'index.html'),'utf8').match(/\?v=([a-f0-9]+)/)[1],version);
  assert.equal(readFileSync(join(fixtureRoot,'nested/ignored.js'),'utf8'),files['nested/ignored.js']);
});

// Independent temporary repositories exercise the CLI, including failed checks.
function managedFixture(t, fixtureFiles) {
  const root = mkdtempSync(join(tmpdir(), 'chess-cache-managed-'));
  t.after(() => {
    const target = realpathSync(root);
    assert.equal(dirname(target), realpathSync(tmpdir()));
    assert.match(basename(target), /^chess-cache-managed-/);
    rmSync(target, { recursive: true, force: true });
  });
  for (const [file, bytes] of Object.entries(fixtureFiles)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), bytes);
  }
  mkdirSync(join(root, 'tools'));
  const tool = join(root, 'tools/bump-cache.mjs');
  writeFileSync(tool, toolSource);
  installParser(root);
  return {
    run: (...args) => spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8' }),
    read: file => readFileSync(join(root, file)),
    write: (file, bytes) => writeFileSync(join(root, file), bytes),
    snapshot: () => Object.fromEntries(Object.keys(fixtureFiles).map(file => [file, readFileSync(join(root, file))])),
    version: () => readFileSync(join(root, 'index.html'), 'utf8').match(/style\.css\?v=([a-f0-9]{10})["']/)?.[1],
  };
}

for (const eol of ['LF', 'CRLF', 'CR', 'MIXED']) {
  test(`${eol}: named legacy tokens fail read-only check and update without unrelated byte changes`, t => {
    let line = 0;
    const convert = text => text.replace(/\n/g, () => eol === 'LF' ? '\n' : eol === 'CRLF' ? '\r\n'
      : eol === 'CR' ? '\r' : ['\r\n', '\r', '\n'][line++ % 3]);
    const input = Object.fromEntries(Object.entries(files).map(([file, text]) => [file,
      convert(text.replaceAll('deadbeef00', 'piece-glyph-orientation-v1'))]));
    input['untouched.bin'] = Buffer.from([0, 255, 13, 10, 128, 13]);
    const f = managedFixture(t, input), before = f.snapshot();
    const stale = f.run('--check');
    assert.equal(stale.status, 1, 'NAMED_VERSION_CHECK_MUST_FAIL: legacy text is managed, not ignored');
    assert.deepEqual(f.snapshot(), before, 'failed check must remain read-only');
    const bump = f.run();
    assert.equal(bump.status, 0, bump.stdout + bump.stderr);
    assert.equal(f.version(), expectedVersion, 'old text must not contribute to content hash');
    for (const [file, bytes] of Object.entries(before)) {
      const expected = file === 'untouched.bin' ? bytes : Buffer.from(bytes.toString('utf8')
        .replaceAll('?v=piece-glyph-orientation-v1', `?v=${expectedVersion}`));
      assert.deepEqual(f.read(file), expected, file);
    }
    const updated = f.snapshot();
    assert.equal(f.run('--check').status, 0);
    assert.deepEqual(f.snapshot(), updated);
    assert.equal(f.run().status, 0);
    assert.deepEqual(f.snapshot(), updated, 'second bump must preserve every byte');
    f.write('z.js', convert("export const label = '修改內容';\n"));
    const changed = f.snapshot();
    assert.equal(f.run('--check').status, 1);
    assert.deepEqual(f.snapshot(), changed);
    assert.equal(f.run().status, 0);
    assert.notEqual(f.version(), expectedVersion, 'actual content change must invalidate version');
    const final = f.snapshot();
    assert.equal(f.run().status, 0);
    assert.deepEqual(f.snapshot(), final);
  });
}

test('managed opaque, hexadecimal and absent tokens produce identical hashes', t => {
  const versions = [];
  for (const token of ['?v=release-v1', '?v=another-release-2026', '?v=123abc', '']) {
    const input = Object.fromEntries(Object.entries(files).map(([file, text]) => [file,
      text.replaceAll('?v=deadbeef00', token)]));
    const f = managedFixture(t, input);
    assert.equal(f.run().status, 0);
    versions.push(f.version());
    assert.equal(f.run('--check').status, 0);
  }
  assert.deepEqual(versions, Array(4).fill(expectedVersion));
});

test('external, unmanaged URLs and ordinary version text remain source content', t => {
  const extra = "import 'https://example.invalid/a.js?v=abcdef1234';\n"
    + "import './nested/ignored.js?v=outside-v1';\n"
    + "const text = 'ordinary ?v=abcdef1234';\n";
  const f = managedFixture(t, { ...files, 'main.js': files['main.js'] + extra });
  const before = f.snapshot();
  assert.equal(f.run().status, 0);
  const version = f.version();
  for (const [file, bytes] of Object.entries(before)) {
    assert.deepEqual(f.read(file), Buffer.from(bytes.toString('utf8').replaceAll('?v=deadbeef00', `?v=${version}`)), file);
  }
  assert.equal(f.run('--check').status, 0);
  f.write('main.js', f.read('main.js').toString('utf8').replaceAll('abcdef1234', 'abcdef9876'));
  assert.equal(f.run('--check').status, 1, 'unmanaged content must not be stripped from hashing');
  assert.equal(f.run().status, 0);
  assert.notEqual(f.version(), version);
});

test('named dynamic imports, re-exports, Worker URLs and normalized parent paths are managed', t => {
  const f = managedFixture(t, { ...files,
    'main.js': "void import('./game-transfer/ui.js?v=dynamic-v1');\nexport * from './a.js?v=reexport-v1';\n",
    'game-transfer/ui.js': "new Worker(new URL('./worker.js?v=worker-v1', import.meta.url));\n",
    'game-transfer/worker.js': "import '.././a.js?v=parent-v1';\n",
  });
  assert.equal(f.run('--check').status, 1);
  assert.equal(f.run().status, 0);
  const version = f.version();
  for (const file of ['main.js', 'game-transfer/ui.js', 'game-transfer/worker.js']) {
    const tokens = [...f.read(file).toString('utf8').matchAll(/\?v=([^'"\s]+)/g)];
    assert.ok(tokens.length > 0, file);
    assert.ok(tokens.every(match => match[1] === version), file);
  }
  const before = f.snapshot();
  assert.equal(f.run('--check').status, 0);
  assert.equal(f.run().status, 0);
  assert.deepEqual(f.snapshot(), before);
});

test('unsupported managed query fails before any file writes, including HTML validation', t => {
  for (const file of ['main.js', 'index.html']) {
    const input = { ...files, [file]: files[file].replaceAll('?v=deadbeef00', '?raw=1&v=legacy') };
    const f = managedFixture(t, input), before = f.snapshot();
    for (const args of [['--check'], []]) {
      const result = f.run(...args);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Unsupported managed cache URL/);
      assert.deepEqual(f.snapshot(), before, 'validation failure must not partially update files');
    }
  }
});

test('managed-looking data, comments, template text and HTML non-entry attributes are untouched', t => {
  const data = "export const savedLabel = './a.js?v=child-note-1';\n"
    + "// Example import './a.js?v=documentation-v1'\n"
    + "/* import './a.js?v=comment-v1' */\n"
    + "const template = `import './a.js?v=template-v1'`;\n"
    + "const pattern = /import '.\\/a.js?v=regex-v1'/;\n";
  const html = "<!-- <script src='./main.js?v=comment-v1'></script> -->\n"
    + "<div data-src='./main.js?v=help-example'></div>\n"
    + "<script data-src='./main.js?v=help-example'>const x = \"<link href='./main.js?v=example'>\";</script>\n"
    + "<link data-href='./main.js?v=data-v1' title=\" src='./main.js?v=title-v1'\" href='./css/style.css?v=deadbeef00'>\n"
    + "<style>/* <link href='./main.js?v=style-v1'> */</style>\n";
  const f = managedFixture(t, { ...files, 'main.js': files['main.js'] + data, 'index.html': files['index.html'] + html });
  const before = f.snapshot();
  assert.equal(f.run().status, 0);
  const version = f.version();
  for (const [file, bytes] of Object.entries(before)) {
    assert.deepEqual(f.read(file), Buffer.from(bytes.toString('utf8').replaceAll('?v=deadbeef00', `?v=${version}`)), 'DEPENDENCY_ONLY_REWRITE '+file);
  }
  f.write('main.js', f.read('main.js').toString('utf8').replace('child-note-1', 'child-note-2'));
  assert.equal(f.run('--check').status, 1, 'DATA_CONTENT_MUST_AFFECT_HASH');
  assert.equal(f.run().status, 0);
  assert.notEqual(f.version(), version);
});

test('HTML attributes, RCDATA and unfinished comments cannot masquerade as entry tags', t => {
  for (const ordinary of [
    "<div title=\"<script src='./main.js?v=help-example'></script>\"></div>",
    "<textarea><script src='./main.js?v=typed-example'></script></textarea>",
    "<title><link href='./css/style.css?v=title-example'></title>",
    "<!-- unfinished comment <script src='./main.js?v=comment-example'></script>",
  ]) {
    const f = managedFixture(t, { ...files, 'index.html': files['index.html'] + ordinary });
    assert.equal(f.run().status, 0);
    assert.equal(f.read('index.html').toString('utf8'), files['index.html'].replaceAll('?v=deadbeef00', '?v='+f.version()) + ordinary, 'HTML_TEXT_MUST_STAY_UNCHANGED');
    assert.equal(f.run('--check').status, 0);
  }
});

test('unparseable and unresolved module syntax fails read-only instead of skipping dependencies', t => {
  for (const source of ["import './a.js'; invalid syntax!", "void import(moduleName);", "new URL(moduleName, import.meta.url);"]) {
    const f = managedFixture(t, { ...files, 'main.js': source }), before = f.snapshot();
    for (const args of [['--check'], []]) {
      const result = f.run(...args);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /SyntaxError|Unresolved module URL/);
      assert.deepEqual(f.snapshot(), before);
    }
  }
});
