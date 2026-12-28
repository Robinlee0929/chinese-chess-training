// Loopback only. / is unmodified runtime. /uat/ injects a local test clock only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { sample } from './fixture.mjs';

const port = Number(process.argv[2] || 41772);
const base = new URL('../../', import.meta.url);
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg' };
const url = 'http://127.0.0.1:' + port;
const clock = `<script>
const nativeDate = Date;
const offset = Number(sessionStorage.getItem('uat-clock') || 0);
window.Date = class extends nativeDate {
  constructor(...args) { super(...(args.length ? args : [nativeDate.now() + offset])); }
  static now() { return nativeDate.now() + offset; }
};
addEventListener('DOMContentLoaded', () => {
  const menu = document.createElement('details');
  menu.style.cssText = 'position:fixed;right:4px;bottom:4px;z-index:3000;color:white;background:#281f17;padding:6px;font-size:13px';
  menu.innerHTML = '<summary>驗收時鐘</summary><div>' + new Date().toLocaleString() + '</div><a style="color:gold" href="/sample.json" download>下載練習題</a><br>';
  for (const n of [10, 1440, 4320, 10080, 20160, 43200, 0]) {
    const b = document.createElement('button');
    b.textContent = n === 0 ? '歸零' : n === 10 ? '+10 分' : '+' + n/1440 + ' 天';
    b.onclick = () => { sessionStorage.setItem('uat-clock', n ? offset + n*60000 : 0); location.reload(); };
    menu.append(b);
  }
  document.body.append(menu);
});
</script>`;
createServer(async (req, res) => {
  try {
    if (req.headers.host !== new URL(url).host) throw Error();
    const path = new URL(req.url, url).pathname;
    if (path === '/sample.json') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="sample.json"' });
      return res.end(sample());
    }
    const file = path.replace(/^\/(uat\/|chinese-chess-training\/)?/, '') || 'index.html';
    if (!/^(?:(?:game-transfer\/)?[\w-]+\.js|index\.html|css\/style\.css|favicon\.ico|og-image\.jpg|apple-touch-icon\.png)$/.test(file)) throw Error();
    let data = await readFile(new URL(file, base));
    if (path === '/uat/') data = data.toString().replace('</head>', clock + '</head>');
    res.writeHead(200, { 'Content-Type': mime[extname(file)], 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404).end(); }
}).listen(port, '127.0.0.1', () => console.log('Training UAT ' + url + '/uat/'));
