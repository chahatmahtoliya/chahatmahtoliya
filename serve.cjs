const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/styles.css': ['styles.css', 'text/css'], '/script.js': ['script.js', 'text/javascript'], '/index-classic.html': ['index-classic.html', 'text/html'], '/styles2.css': ['styles2.css', 'text/css'], '/script2.js': ['script2.js', 'text/javascript'] };
http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const image = pathname.match(/^\/images\/([a-z]+\.(jpg|svg))$/);
  const page = pathname.match(/^\/projects\/([a-z]+\.html)$/);
  const file = image ? ['images/' + image[1], image[2] === 'svg' ? 'image/svg+xml' : 'image/jpeg'] : page ? ['projects/' + page[1], 'text/html'] : files[pathname];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, file[0]), (error, data) => {
    res.writeHead(error ? 500 : 200, { 'Content-Type': file[1] + '; charset=utf-8' });
    res.end(error ? 'Unable to load page' : data);
  });
}).listen(8765, '127.0.0.1', () => console.log('Portfolio: http://127.0.0.1:8765'));
