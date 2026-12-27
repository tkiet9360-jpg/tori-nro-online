'use strict';

// Binary WebSocket <-> TCP relay plus read-only serving of original game resources.
// The gateway does not parse or modify the proprietary game packet stream.
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs/promises');
const path = require('node:path');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT || 8080);
const GAME_HOST = process.env.GAME_HOST || '127.0.0.1';
const GAME_PORT = Number(process.env.GAME_PORT || 14445);
const GATEWAY_TOKEN = process.env.GATEWAY_TOKEN || '';
const RESOURCE_ROOT = path.resolve(process.env.TORI_RES_DIR || path.join(__dirname, 'java-server', 'res'));
const MIME_TYPES = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.bin': 'application/octet-stream'
};

async function serveResource(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' }).end();
    return;
  }

  let relative;
  try {
    relative = decodeURIComponent(pathname.slice('/assets/'.length));
  } catch {
    res.writeHead(400).end('Bad asset path');
    return;
  }
  if (!relative || relative.includes('\\0') || relative.includes('\\\\')) {
    res.writeHead(400).end('Bad asset path');
    return;
  }

  try {
    const root = await fs.realpath(RESOURCE_ROOT);
    const target = await fs.realpath(path.resolve(root, relative));
    if (target !== root && !target.startsWith(root + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const stat = await fs.stat(target);
    if (!stat.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME_TYPES[path.extname(target).toLowerCase()] || 'application/octet-stream',
      'content-length': stat.size,
      'cache-control': 'public, max-age=3600',
      'x-content-type-options': 'nosniff'
    });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(target).pipe(res);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') res.writeHead(404).end('Not found');
    else {
      console.error('Resource serving error:', error.message);
      res.writeHead(500).end('Resource unavailable');
    }
  }
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, service: 'tori-nro-web-gateway' }));
    return;
  }
  if (pathname.startsWith('/assets/')) {
    void serveResource(req, res, pathname);
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('TORI NRO WebSocket gateway');
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

server.on('upgrade', (req, socket, head) => {
  let pathname;
  try {
    const url = new URL(req.url, 'http://localhost');
    pathname = url.pathname;
    if (pathname !== '/game') {
      socket.write('HTTP/1.1 404 Not Found\\r\\n\\r\\n');
      socket.destroy();
      return;
    }
    if (GATEWAY_TOKEN && url.searchParams.get('token') !== GATEWAY_TOKEN) {
      socket.write('HTTP/1.1 401 Unauthorized\\r\\n\\r\\n');
      socket.destroy();
      return;
    }
  } catch {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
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

  const connectTimeout = setTimeout(closeBoth, 10000);
  tcp.on('connect', () => clearTimeout(connectTimeout));
  tcp.on('data', (chunk) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(chunk, { binary: true });
  });
  ws.on('message', (data, isBinary) => {
    if (!isBinary) return closeBoth();
    if (!tcp.destroyed && tcp.writable) tcp.write(data);
  });
  ws.on('close', closeBoth);
  ws.on('error', closeBoth);
  tcp.on('error', closeBoth);
  tcp.on('close', () => {
    clearTimeout(connectTimeout);
    if (ws.readyState === WebSocket.OPEN) ws.close();
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TORI gateway listening on :${server.address().port}; TCP target ${GAME_HOST}:${GAME_PORT}`);
});
