// Append as we go. A killed browser must leave the last action, not just its suite name.
import fs from 'node:fs';
import path from 'node:path';

export function evidence(out, engine) {
  const file = path.join(out, 'events.jsonl');
  const origin = performance.now();
  const log = (event, fields = {}) => {
    fs.appendFileSync(file, JSON.stringify({ utc: new Date().toISOString(),
      elapsedMs: Math.round(performance.now() - origin), engine, event, ...fields }) + '\n');
  };
  function checkpoint(label) {
    const resources = {};
    // Shared Linux runner counters, not per-browser CPU or GPU utilization.
    if (process.platform === 'linux') {
      for (const name of ['cpu.stat', 'memory.current']) {
        try { resources[name] = fs.readFileSync('/sys/fs/cgroup/' + name, 'utf8').trim(); }
        catch { resources[name] = null; }
      }
    }
    log('checkpoint', { label, resources });
  }
  async function action(label, operation) {
    const start = performance.now();
    log('start', { label });
    try {
      const result = await operation();
      log('done', { label, ms: Math.round(performance.now() - start) });
      return result;
    } catch (error) {
      log('error', { label, ms: Math.round(performance.now() - start), reason: error.message.slice(0, 300) });
      throw error;
    }
  }
  function observe(context) {
    let pages = 0;
    context.on('page', page => {
      const tab = ++pages;
      page.on('download', item => log('download', { tab, filename: item.suggestedFilename() }));
      page.on('requestfinished', request => {
        const u = new URL(request.url());
        if (!['http:', 'https:'].includes(u.protocol)) return;
        const t = request.timing();
        log('resource', { tab, host: u.hostname, path: u.pathname,
          firstByteMs: t.responseStart, totalMs: t.responseEnd });
      });
      page.on('console', message => {
        if (['warning', 'error'].includes(message.type()) || message.text().startsWith('QA download click ')) {
          log('console', { tab, text: message.text().slice(0, 240) });
        }
      });
    });
  }
  // Navigation and application startup compete for the same renderer. Reuse
  // their existing combined budget. Do not extend the enclosing phase.
  async function boot(page, url, ready, totalMs) {
    const deadline = performance.now() + totalMs;
    const remaining = () => {
      const ms = Math.floor(deadline - performance.now());
      if (ms <= 0) throw Error('Browser startup deadline exceeded');
      return ms;
    };
    await action('navigate', () => page.goto(url, { timeout: remaining() }));
    await action('application ready', () => page.waitForFunction(ready, undefined, { timeout: remaining() }));
    log('renderer', await page.evaluate(() => {
      const gl = window.__chess.renderer.getContext();
      const navigation = performance.getEntriesByType('navigation')[0];
      return { renderer: gl.getParameter(gl.RENDERER), width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight, cores: navigator.hardwareConcurrency,
        responseEnd: navigation?.responseEnd, interactive: navigation?.domInteractive,
        load: navigation?.loadEventEnd, visibility: document.visibilityState };
    }));
  }
  return { log, checkpoint, action, observe, boot };
}
