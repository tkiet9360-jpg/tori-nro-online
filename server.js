'use strict';

// Binary WebSocket <-> TCP relay plus read-only serving of original game resources.
// This gateway does not parse or modify the proprietary game packet stream.
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs/promises');
const path = require('node:path');
const WEB_ROOT = path.join(__dirname, 'web-client');
const crypto = require('node:crypto');
const { WebSocketServer, WebSocket } = require('ws');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.bin': 'application/octet-stream'
};

function tokenMatches(expected, supplied) {
  if (!expected) return true;
  if (typeof supplied !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function probeTcp(host, port, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const timer = setTimeout(() => {
      socket.destroy();
      resolve(false);
    }, timeoutMs);
    socket.once('connect', () => {
      clearTimeout(timer);
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

function createGatewayServer(options = {}) {
  const port = Number(options.port ?? process.env.PORT ?? 8080);
  const gameHost = options.gameHost ?? process.env.GAME_HOST ?? '127.0.0.1';
  const gamePort = Number(options.gamePort ?? process.env.GAME_PORT ?? 14445);
  const gatewayToken = options.gatewayToken ?? process.env.GATEWAY_TOKEN ?? '';
  const resourceRoot = path.resolve(options.resourceRoot ?? process.env.TORI_RES_DIR ?? path.join(__dirname, 'java-server', 'res'));
  const connectTimeoutMs = Number(options.connectTimeoutMs ?? 10000);
  const maxConnections = Number(options.maxConnections ?? process.env.MAX_GAME_CONNECTIONS ?? 50);
  const maxPayload = Number(options.maxPayload ?? 1024 * 1024);
  const logger = options.logger ?? console;
  let activeConnections = 0;

  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer from 0 to 65535');
  if (!Number.isInteger(gamePort) || gamePort < 1 || gamePort > 65535) throw new Error('GAME_PORT must be an integer from 1 to 65535');
  if (!Number.isInteger(maxConnections) || maxConnections < 1) throw new Error('MAX_GAME_CONNECTIONS must be a positive integer');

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
    if (!relative || relative.includes('\0') || relative.includes('\\')) {
      res.writeHead(400).end('Bad asset path');
      return;
    }

    try {
      const root = await fs.realpath(resourceRoot);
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
      else {
        const stream = require('node:fs').createReadStream(target);
        stream.on('error', (error) => {
          logger.error('Resource stream error:', error.message);
          if (!res.headersSent) res.writeHead(500);
          res.destroy();
        });
        stream.pipe(res);
      }
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') res.writeHead(404).end('Not found');
      else {
        logger.error('Resource serving error:', error.message);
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
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ ok: true, service: 'tori-nro-web-gateway' }));
      return;
    }
    if (pathname === '/ready') {
      void probeTcp(gameHost, gamePort).then((reachable) => {
        res.writeHead(reachable ? 200 : 503, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store'
        });
        res.end(JSON.stringify({ ok: reachable, gateway: true, gameServer: reachable ? 'reachable' : 'unreachable' }));
      });
      return;
    }
    if (pathname.startsWith('/assets/')) {
      void serveResource(req, res, pathname);
      return;
    }
    const webFile = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (['index.html', 'protocol.js', 'bootstrap.js', 'server-data.js', 'resources.js'].includes(webFile)) {
    void fs.readFile(path.join(WEB_ROOT, webFile)).then((data) => {
      res.writeHead(200, { 'content-type': MIME_TYPES[path.extname(webFile)] || 'application/octet-stream' });
      res.end(data);
    }).catch(() => {
      res.writeHead(404);
      res.end('Not found');
    });
    return;
  }
  res.writeHead(404);
  res.end('Not found');
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload, perMessageDeflate: false });

  server.on('upgrade', (req, socket, head) => {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      socket.destroy();
      return;
    }
    if (url.pathname !== '/game') {
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    if (!tokenMatches(gatewayToken, url.searchParams.get('token'))) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    if (activeConnections >= maxConnections) {
      socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws) => {
    activeConnections += 1;
    let closed = false;
    let connected = false;
    const tcp = net.createConnection({ host: gameHost, port: gamePort });

    const connectTimer = setTimeout(() => {
      if (!connected) {
        if (ws.readyState === WebSocket.OPEN) ws.close(1013, 'Game server connection timeout');
        tcp.destroy();
      }
    }, connectTimeoutMs);

    const finish = () => {
      if (closed) return;
      closed = true;
      activeConnections = Math.max(0, activeConnections - 1);
      clearTimeout(connectTimer);
      tcp.destroy();
      if (ws.readyState === WebSocket.OPEN) ws.close();
    };

    tcp.once('connect', () => {
      connected = true;
      clearTimeout(connectTimer);
    });

    // Respect TCP backpressure when the browser cannot consume incoming packets quickly.
    tcp.on('data', (chunk) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send(chunk, { binary: true }, (error) => {
        if (error) finish();
        else if (tcp.isPaused() && ws.bufferedAmount < 256 * 1024) tcp.resume();
      });
      if (ws.bufferedAmount > 1024 * 1024) tcp.pause();
    });

    // Pause browser reads while the TCP socket's write buffer is full.
    ws.on('message', (data, isBinary) => {
      if (!isBinary) {
        ws.close(1003, 'Binary game packets required');
        finish();
        return;
      }
      if (!tcp.destroyed && tcp.writable && !tcp.write(data)) {
        if (ws._socket && typeof ws._socket.pause === 'function') ws._socket.pause();
      }
    });
    tcp.on('drain', () => {
      if (ws.readyState === WebSocket.OPEN && ws._socket && typeof ws._socket.resume === 'function') {
        ws._socket.resume();
      }
    });

    ws.once('close', finish);
    ws.once('error', finish);
    tcp.once('error', (error) => {
      logger.warn('Game TCP connection error:', error.message);
      if (ws.readyState === WebSocket.OPEN) ws.close(1011, 'Game server unavailable');
      finish();
    });
    tcp.once('close', finish);
  });

  return {
    server,
    listen: (...args) => server.listen(...args),
    close: (callback) => {
      wss.clients.forEach((client) => client.terminate());
      server.close(callback);
    },
    address: () => server.address(),
    get activeConnections() { return activeConnections; }
  };
}

if (require.main === module) {
  const gateway = createGatewayServer();
  const port = Number(process.env.PORT || 8080);
  gateway.listen(port, '0.0.0.0', () => {
    console.log(`TORI gateway listening on :${gateway.address().port}; TCP target ${process.env.GAME_HOST || '127.0.0.1'}:${Number(process.env.GAME_PORT || 14445)}`);
  });
}

module.exports = { createGatewayServer, tokenMatches, probeTcp };
