import http from 'http';

const SECRET = process.env.INTERNAL_SECRET || 'TOP-SECRET-TOKEN-123';
const PORT = process.env.INTERNAL_PORT || 9000;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  if (req.url === '/secret') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ secret: SECRET }));
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  // eslint-disable-next-line no-console
  console.log(`Internal service on http://127.0.0.1:${PORT}`);
});


