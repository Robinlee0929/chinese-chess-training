// Test-environment adapter only. Existing suites retain their assertions/timeouts.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium as driver } from 'playwright';

export const chromium = {
  async launch(options = {}) {
    assert.equal(options.channel, 'chrome');
    assert.equal(options.headless, true);
    assert(!options.args && !options.ignoreDefaultArgs && options.chromiumSandbox !== false);
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pr32-chrome-'));
    // Do not inherit automation defaults that disable the sandbox/GPU security.
    const args = ['--remote-debugging-pipe', '--headless=new', '--no-first-run',
      '--no-default-browser-check', '--user-data-dir=' + profile];
    const server = await driver.launchServer({ channel: 'chrome', headless: true,
      host: '127.0.0.1', chromiumSandbox: true, ignoreDefaultArgs: true, args, timeout: 30000 });
    let browser;
    try {
      const pid = server.process().pid;
      const actual = process.platform === 'linux'
        ? fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\0').filter(Boolean)
        : server.process().spawnargs;
      assert(actual && actual.length > 1, 'BROWSER_ARGUMENT_EVIDENCE_REQUIRED');
      assert(!actual.some(a => /^--(?:no-sandbox|disable-setuid-sandbox|enable-unsafe-swiftshader|ignore-gpu-blocklist|disable-web-security)(?:=|$)/.test(a)), 'SECURITY_OVERRIDE_FORBIDDEN');
      browser = await driver.connect(server.wsEndpoint());
      fs.appendFileSync(process.env.QA_OUTPUT + '/browser-launches.jsonl', JSON.stringify({
        utc: new Date().toISOString(), sha: process.env.QA_EXPECTED_SHA,
        browser: browser.version(), pid, args: actual, sandbox: true,
        endpointHost: new URL(server.wsEndpoint()).hostname }) + '\n');
      const close = browser.close.bind(browser);
      browser.close = async () => { try { await close(); } finally { await server.close(); } };
      return browser;
    } catch (error) {
      if (browser) await browser.close().catch(() => {});
      await server.close();
      throw error;
    }
  }
};
