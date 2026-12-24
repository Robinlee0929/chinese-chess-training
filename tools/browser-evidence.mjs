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
  return { log, checkpoint, action, observe };
}
