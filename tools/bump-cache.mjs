#!/usr/bin/env node
// ============================================================
// 快取清除：為本地 JS/CSS 產生「內容雜湊」版本號 ?v=<hash>
// ------------------------------------------------------------
// GitHub Pages 固定回應 Cache-Control: max-age=600（10 分鐘），
// 更版後瀏覽器仍可能拿到舊的 JS/CSS。此腳本把目前內容的雜湊
// 寫進 index.html 與所有本地模組的引用位址（?v=<hash>），
// 讓每次內容變更都對應到全新網址，瀏覽器立即載入新版。
//
// 用法：
//   node tools/bump-cache.mjs           # 依內容重算並改寫版本號
//   node tools/bump-cache.mjs --check   # 只檢查是否需要更新（CI／hook 用）
// ============================================================
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';
import { parse } from './vendor/acorn/acorn.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// 參與雜湊的本地檔案（內容任一變動 → 版本號改變）
// Include the dedicated transfer Worker graph, while keeping tools/test directories excluded.
function transferModules(directory) {
  if (!existsSync(join(root, directory))) return [];
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`;
    return entry.isDirectory() ? transferModules(path) : entry.isFile() && entry.name.endsWith('.js') ? [path] : [];
  });
}
const MODULES = [...readdirSync(root).filter(name => name.endsWith('.js')), ...transferModules('game-transfer')].sort();
const ASSETS = ['css/style.css', ...MODULES];
const modulePaths = new Set(MODULES);
const htmlPaths = new Set(['css/style.css', 'main.js']);

// Only actual dependency URLs resolving to managed assets belong to this tool.
// Opaque release labels and hexadecimal hashes use the same rule.
function managedURL(file, url, version, allowed) {
  const match = /^(\.{1,2}\/[^?#]+)(\?[^#]*)?(#.*)?$/.exec(url);
  if (!match) return url;
  const [, pathname, query = '', fragment = ''] = match;
  const target = posix.normalize(posix.join(posix.dirname(file), pathname));
  if (!allowed.has(target)) return url;
  if (query && !/^\?v=[^&?#\s]*$/.test(query)) {
    throw new Error(`Unsupported managed cache URL in ${file}: ${url}`);
  }
  return pathname + (version === null ? '' : `?v=${version}`) + fragment;
}

function references(file, content, version) {
  if (file === 'index.html') {
    // Scan every tag boundary, not just target tags: markup inside another
    // attribute, comment, raw-text or RCDATA body is not a dependency.
    let cursor = 0, output = '';
    while (cursor < content.length) {
      const start = content.indexOf('<', cursor);
      if (start < 0) return output + content.slice(cursor);
      output += content.slice(cursor, start);
      if (content.startsWith('<!--', start)) {
        const close = content.indexOf('-->', start + 4);
        const end = close < 0 ? content.length : close + 3;
        output += content.slice(start, end); cursor = end; continue;
      }
      let end = start + 1, quote = '';
      for (; end < content.length; end++) {
        const ch = content[end];
        if (quote) { if (ch === quote) quote = ''; }
        else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') break;
      }
      if (end === content.length) return output + content.slice(start);
      end++;
      const whole = content.slice(start, end), tag = /^<([a-z][\w:-]*)(?=[\s/>])/i.exec(whole)?.[1]?.toLowerCase();
      if (tag === 'template') throw new Error(`Unsupported inert HTML template in ${file}`);
      if (tag === 'script' || tag === 'link') {
        const attributes = whole.slice(1 + tag.length, -1), attributeName = tag === 'script' ? 'src' : 'href';
        const updated = attributes.replace(/([^\s"'<>\/=]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))|[^\s"'<>\/=]+/g,
          (attribute, name, equals, double, single, unquoted) => {
            if (name?.toLowerCase() !== attributeName) return attribute;
            const quote = double !== undefined ? '"' : single !== undefined ? "'" : '';
            const url = double ?? single ?? unquoted;
            return name + equals + quote + managedURL(file, url, version, htmlPaths) + quote;
          });
        output += whole.slice(0, 1 + tag.length) + updated + '>';
      } else output += whole;
      cursor = end;
      if (tag === 'plaintext') return output + content.slice(cursor);
      if (['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes', 'noscript'].includes(tag)) {
        const close = new RegExp(`</${tag}(?=[\\s/>])`, 'ig'); close.lastIndex = cursor;
        const match = close.exec(content), until = match ? match.index : content.length;
        output += content.slice(cursor, until); cursor = until;
      }
    }
    return output;
  }
  if (!modulePaths.has(file)) return content;
  const ast = parse(content, { ecmaVersion: 'latest', sourceType: 'module' });
  const ranges = [];
  const add = node => {
    if (node?.type !== 'Literal' || typeof node.value !== 'string') {
      throw new Error(`Unresolved module URL in ${file}`);
    }
    const next = managedURL(file, node.value, version, modulePaths);
    if (next !== node.value) {
      const raw = content.slice(node.start, node.end), quote = raw[0];
      if (raw.includes('\\')) throw new Error(`Escaped managed module URL in ${file}`);
      ranges.push({ start: node.start, end: node.end, text: quote + next + quote });
    }
  };
  const walk = node => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'ImportDeclaration' || ((node.type === 'ExportNamedDeclaration'
      || node.type === 'ExportAllDeclaration') && node.source)) add(node.source);
    if (node.type === 'ImportExpression') add(node.source);
    if (node.type === 'NewExpression' && node.callee.name === 'URL'
      && node.arguments[1]?.type === 'MemberExpression'
      && node.arguments[1].object?.type === 'MetaProperty'
      && node.arguments[1].object.meta.name === 'import'
      && node.arguments[1].object.property.name === 'meta'
      && node.arguments[1].property.name === 'url') add(node.arguments[0]);
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(walk);
      else if (child && typeof child === 'object') walk(child);
    }
  };
  walk(ast);
  for (const range of ranges.sort((a, b) => b.start - a.start)) {
    content = content.slice(0, range.start) + range.text + content.slice(range.end);
  }
  return content;
}

// 去掉既有 ?v= 後再計算雜湊 → 同內容重複執行不會改寫（冪等）
// These JS/CSS text assets use canonical LF for hashing only; never rewrite source EOL.
const normalized = ASSETS.map((p) => references(p,
  readFileSync(join(root, p), 'utf8').replace(/\r\n?/g, '\n'), null));
const version = createHash('sha256').update(normalized.join('\0')).digest('hex').slice(0, 10);

// Validate the complete rewrite plan before any write, including HTML URLs.
const updates = ['index.html', ...MODULES].map(file => {
  const original = readFileSync(join(root, file), 'utf8');
  return { file, original, updated: references(file, original, version) };
});

const check = process.argv.includes('--check');
let dirty = false;

for (const { file, original, updated } of updates) {
  const path = join(root, file);
  if (updated !== original) {
    dirty = true;
    if (!check) writeFileSync(path, updated);
    console.log(`  ✎ ${file} → ?v=${version}`);
  }
}

if (check) {
  console.log(dirty ? `需要更新版本號（${version}）` : `版本號已是最新（${version}）`);
  process.exit(dirty ? 1 : 0);
}
console.log(dirty ? `已更新版本號：${version}` : `版本號無變更（${version}）`);
