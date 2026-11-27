// Tiny WebSocket relay: players in the same room name see each other's
// presence (position, team, ...) and receive each other's events (shots, hits...).
const http = require('http');
const { WebSocketServer } = require('ws');

const MAX_ROOM = 16;
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('Frontline relay OK');
});
const wss = new WebSocketServer({ server, maxPayload: 8192 });
const rooms = new Map();
let nextId = 1;

const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const broadcast = (room, o, except) => {
  for (const c of room.members) if (c !== except) send(c, o);
};
const BAD = new Set(['__proto__', 'constructor', 'prototype']);

wss.on('connection', (ws) => {
  ws.id = 'p' + (nextId++).toString(36) + Math.random().toString(36).slice(2, 6);
  ws.room = null;
  ws.rname = null;
  ws.pres = Object.create(null);
  ws.bucket = 80;
  ws.last = Date.now();
  send(ws, { t: 'hello', id: ws.id });

  ws.on('message', (buf) => {
    // simple rate limit: about 50 messages per second, bursts up to 80
    const now = Date.now();
    ws.bucket = Math.min(80, ws.bucket + ((now - ws.last) / 1000) * 50);
    ws.last = now;
    if (ws.bucket < 1) return;
    ws.bucket--;

    let m;
    try { m = JSON.parse(buf.toString()); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;

    if (m.t === 'join') {
      if (ws.room || typeof m.room !== 'string' || !/^[a-z0-9-]{1,32}$/.test(m.room)) return;
      let r = rooms.get(m.room);
      if (!r) { r = { members: new Set() }; rooms.set(m.room, r); }
      if (r.members.size >= MAX_ROOM) { send(ws, { t: 'full' }); return; }
      ws.room = r;
      ws.rname = m.room;
      r.members.add(ws);
      send(ws, {
        t: 'snap',
        list: [...r.members].filter((c) => c !== ws).map((c) => ({ peer: c.id, presence: c.pres })),
      });
      broadcast(r, { t: 'joined', peer: ws.id, presence: ws.pres }, ws);
      return;
    }
    if (!ws.room) return;

    if (m.t === 'pres' && m.p && typeof m.p === 'object') {
      const patch = {};
      for (const k of Object.keys(m.p)) {
        if (BAD.has(k)) continue;
        patch[k] = m.p[k];
        if (m.p[k] === null) delete ws.pres[k]; else ws.pres[k] = m.p[k];
      }
      broadcast(ws.room, { t: 'pres', peer: ws.id, p: patch }, ws);
    } else if (m.t === 'emit' && typeof m.topic === 'string' && m.topic.length < 24) {
      broadcast(ws.room, { t: 'ev', peer: ws.id, topic: m.topic, data: m.data }, ws);
    }
  });

  ws.on('close', () => {
    const r = ws.room;
    if (!r) return;
    r.members.delete(ws);
    broadcast(r, { t: 'left', peer: ws.id });
    if (!r.members.size) rooms.delete(ws.rname);
  });
});

server.listen(process.env.PORT || 8080, () => console.log('Relay listening'));
