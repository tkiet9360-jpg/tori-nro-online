'use strict';

// Binary WebSocket <-> TCP relay for the TORI NRO server.
// This gateway does not parse or modify the game's proprietary packet stream.
const http = require('node:http');
const net = require('node:net');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT || 8080);
const GAME_HOST = process.env.GAME_HOST || '127.0.0.1';
const GAME_PORT = Number(process.env.GAME_PORT || 14445);
const GATEWAY_TOKEN = process.env.GATEWAY_TOKEN || '';

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, service: 'tori-nro-web-gateway' }));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('TORI NRO WebSocket gateway');
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

server.on('upgrade', (req, socket, head) => {
  let pathname;
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    socket.destroy();
    return;
  }

  if (pathname !== '/game') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }

  if (GATEWAY_TOKEN) {
    const supplied = new URL(req.url, 'http://localhost').searchParams.get('token') || '';
    if (supplied !== GATEWAY_TOKEN) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws) => {
  const tcp = net.createConnection({ host: GAME_HOST, port: GAME_PORT });
  let closed = false;

  const closeBoth = () => {
    if (closed) return;
    closed = true;
    if (ws.readyState === WebSocket.OPEN) ws.close();
    tcp.destroy();
  };

  tcp.on('connect', () => {
    // TCP is ready; binary game packets can now flow in both directions.
  });

  tcp.on('data', (chunk) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(chunk, { binary: true });
  });

  ws.on('message', (data, isBinary) => {
    if (!isBinary) {
      closeBoth();
      return;
    }
    if (!tcp.destroyed && tcp.writable) tcp.write(data);
  });

  ws.on('close', closeBoth);
  ws.on('error', closeBoth);
  tcp.on('error', closeBoth);
  tcp.on('close', () => {
    if (ws.readyState === WebSocket.OPEN) ws.close();
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TORI gateway listening on :${PORT}; TCP target ${GAME_HOST}:${GAME_PORT}`);
});
