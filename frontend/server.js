const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];

  // Route aliases
  if (reqPath === '/' || reqPath === '/index') reqPath = '/public/index.html';
  if (reqPath === '/admin') reqPath = '/public/admin.html';
  if (reqPath === '/user') reqPath = '/public/user.html';
  if (reqPath === '/admin.html') reqPath = '/public/admin.html';
  if (reqPath === '/user.html') reqPath = '/public/user.html';
  if (reqPath === '/index.html') reqPath = '/public/index.html';

  const filePath = path.join(__dirname, reqPath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`🌐 Frontend web app running at: http://localhost:${PORT}`);
  console.log(`   👉 Candidate Portal: http://localhost:${PORT}/user.html`);
  console.log(`   👉 Admin Portal:     http://localhost:${PORT}/admin.html`);
});
