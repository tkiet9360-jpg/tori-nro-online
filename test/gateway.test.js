'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const WebSocket = require('ws');
const { createGatewayServer } = require('../server');

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server.address().port;
}

async function close(server) {
  if (!server.listening) return;
  await new Promise((resolve) => server.close(resolve));
}

async function request(port, pathname) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: pathname }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    }).once('error', reject);
  });
}

test('health endpoint reports that the gateway process is alive', async (t) => {
  const gateway = createGatewayServer({ port: 0, logger: { warn() {}, error() {} } });
  const port = await listen(gateway.server);
  t.after(async () => gateway.close());
  const response = await request(port, '/health');
  assert.equal(response.status, 200);
  assert.equal(response.headers['access-control-allow-origin'], '*');
  assert.deepEqual(JSON.parse(response.body), { ok: true, service: 'tori-nro-web-gateway' });
});

test('ready endpoint reports an unreachable Java server', async (t) => {
  const gateway = createGatewayServer({
    port: 0, gameHost: '127.0.0.1', gamePort: 1,
    logger: { warn() {}, error() {} }
  });
  const port = await listen(gateway.server);
  t.after(async () => gateway.close());
  const response = await request(port, '/ready');
  assert.equal(response.status, 503);
  assert.equal(response.headers['access-control-allow-origin'], '*');
  assert.deepEqual(JSON.parse(response.body), {
    ok: false, gateway: true, gameServer: 'unreachable'
  });
});

test('binary WebSocket frames are relayed to and from the TCP game server', async (t) => {
  const game = net.createServer((socket) => socket.pipe(socket));
  const gamePort = await listen(game);
  const gateway = createGatewayServer({
    port: 0, gameHost: '127.0.0.1', gamePort,
    logger: { warn() {}, error() {} }
  });
  const gatewayPort = await listen(gateway.server);
  t.after(async () => {
    gateway.close();
    await close(game);
  });

  const ws = new WebSocket(`ws://127.0.0.1:${gatewayPort}/game`);
  t.after(() => { if (ws.readyState === WebSocket.OPEN) ws.close(); });
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });

  const payload = Buffer.from([0, 1, 2, 127, 128, 255]);
  const echoed = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for TCP echo')), 2000);
    ws.once('message', (data, isBinary) => {
      clearTimeout(timer);
      try {
        assert.equal(isBinary, true);
        assert.deepEqual(Buffer.from(data), payload);
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
  ws.send(payload, { binary: true });
  await echoed;
});

test('gateway token rejects unauthenticated WebSocket upgrades', async (t) => {
  const gateway = createGatewayServer({
    port: 0, gatewayToken: 'test-secret',
    logger: { warn() {}, error() {} }
  });
  const port = await listen(gateway.server);
  t.after(async () => gateway.close());

  const ws = new WebSocket(`ws://127.0.0.1:${port}/game?token=wrong`);
  const status = await new Promise((resolve, reject) => {
    ws.once('unexpected-response', (_request, response) => {
      response.resume();
      resolve(response.statusCode);
    });
    ws.once('error', (error) => {
      if (!error.message.includes('Unexpected server response')) reject(error);
    });
  });
  assert.equal(status, 401);
});
