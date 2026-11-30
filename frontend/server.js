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
  '.ico': 'image/x-icon',
};

const PUBLIC_DIR = path.join(__dirname, 'public');
const SRC_DIR = path.join(__dirname, 'src');

const server = http.createServer((req, res) => {
  let reqPath = req.url.split('?')[0];

  let targetFile = null;

  // 1. Direct page routes
  if (reqPath === '/' || reqPath === '/index' || reqPath === '/index.html') {
    targetFile = path.join(PUBLIC_DIR, 'index.html');
  } else if (reqPath === '/admin' || reqPath === '/admin.html') {
    targetFile = path.join(PUBLIC_DIR, 'admin.html');
  } else if (reqPath === '/user' || reqPath === '/user.html') {
    targetFile = path.join(PUBLIC_DIR, 'user.html');
  } else if (reqPath.startsWith('/css/')) {
    targetFile = path.join(SRC_DIR, 'css', reqPath.replace('/css/', ''));
  } else if (reqPath.startsWith('/js/')) {
    targetFile = path.join(SRC_DIR, 'js', reqPath.replace('/js/', ''));
  } else if (reqPath.startsWith('/src/')) {
    targetFile = path.join(SRC_DIR, reqPath.replace('/src/', ''));
  } else {
    // Check in public directory
    const pubCandidate = path.join(PUBLIC_DIR, reqPath);
    if (fs.existsSync(pubCandidate) && fs.statSync(pubCandidate).isFile()) {
      targetFile = pubCandidate;
    }
  }

  if (targetFile && fs.existsSync(targetFile) && fs.statSync(targetFile).isFile()) {
    const ext = path.extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(targetFile).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🌐 Frontend Server running at: http://localhost:${PORT}`);
  console.log(`   👉 Admin Portal:     http://localhost:${PORT}/admin.html`);
  console.log(`   👉 Candidate Portal: http://localhost:${PORT}/user.html`);
});
