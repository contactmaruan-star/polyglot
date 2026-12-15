// Serves the renderer in a browser for development/testing: `npm run web` → http://localhost:5173
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'renderer'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
http.createServer((req, res) => {
  const p = path.join(root, path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''));
  const f = p.endsWith(path.sep) || !path.extname(p) ? path.join(p, 'index.html') : p;
  fs.readFile(f, (e, d) => e ? (res.writeHead(404), res.end('not found')) : (res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }), res.end(d)));
}).listen(process.env.PORT || 5173, '127.0.0.1', () => console.log('Cadence web preview on http://127.0.0.1:' + (process.env.PORT || 5173)));
