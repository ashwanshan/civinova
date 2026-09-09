// Proxy server to forward requests from port 5176 to Vite dev server on port 5173
import http from 'http';
import net from 'net';

const TARGET_HOST = '127.0.0.1';
const TARGET_PORT = 5173;
const LISTEN_PORT = 5176;

const server = http.createServer((req, res) => {
  const options = {
    hostname: TARGET_HOST,
    port: TARGET_PORT,
    path: req.url,
    method: req.method,
    headers: {
      ...req.headers,
      host: `127.0.0.1:${TARGET_PORT}`,
    },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Gateway Error connecting to Vite dev server: ' + err.message);
  });

  req.pipe(proxyReq, { end: true });
});

// Proxy WebSocket connections for Vite HMR
server.on('upgrade', (req, socket, head) => {
  const proxySocket = net.connect(TARGET_PORT, TARGET_HOST, () => {
    proxySocket.write(
      `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n` +
      Object.entries(req.headers)
        .map(([key, val]) => `${key}: ${val}`)
        .join('\r\n') +
      '\r\n\r\n'
    );
    proxySocket.write(head);
    proxySocket.pipe(socket);
    socket.pipe(proxySocket);
  });

  proxySocket.on('error', () => {
    socket.destroy();
  });
  socket.on('error', () => {
    proxySocket.destroy();
  });
});

server.listen(LISTEN_PORT, '0.0.0.0', () => {
  console.log(`Proxy server listening on http://localhost:${LISTEN_PORT} -> forwarding to http://${TARGET_HOST}:${TARGET_PORT}`);
});
