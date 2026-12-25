import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { WebSocket, WebSocketServer } from "ws";
import { attach, move, player } from "../../backend/server.js";
import { spawns, blocked, target } from "../src/game/compound.js";

test("eight clear, concealed spawn locations", () => {
  const players = spawns.map((_, i) => player(i, 0).p);
  assert.equal(players.length, 8);
  for (const a of players) {
    assert(!blocked(a.x, a.z));
    for (const b of players)
      if (a !== b) {
        a.yaw = Math.atan2(b.x - a.x, a.z - b.z);
        assert.equal(target(a, players), undefined);
      }
  }
});
test("vault requires a clear opening, upright stance and correct facing", () => {
  for (const [x, yaw, pose, ok] of [
    [-11, 0, 0, true],
    [-11, Math.PI, 0, false],
    [-11, 0, 2, false],
    [-9, 0, 0, false],
  ]) {
    const a = player(0, 0);
    Object.assign(a.p, { x, z: -7.45 });
    for (let j = 0; j < 22; j++) move(a, { yaw, jump: j === 0, pose, z: -1 });
    assert.equal(a.p.z < -8, ok);
    assert.equal(a.p.y, 0);
  }
});
test("window passes a standing shot but conceals a prone player", () => {
  const p = player(0, 0).p,
    q = player(1, 0).p;
  Object.assign(p, { x: -11, z: -7, yaw: 0 });
  Object.assign(q, { x: -11, z: -9 });
  assert.equal(target(p, [p, q]), q);
  q.pose = 2;
  assert.equal(target(p, [p, q]), undefined);
});
test(
  "shared countdown, disconnects, quick tap, three hits and last player standing",
  { timeout: 10000 },
  async (t) => {
    const server = createServer();
    attach(server, WebSocketServer, 800);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const clients = [];
    t.after(() => {
      for (const c of clients) c.terminate();
      server.close();
    });
    for (let i = 0; i < 8; i++) {
      const c = new WebSocket(
        "ws://127.0.0.1:" + server.address().port + "/round",
      );
      clients.push(c);
      await once(c, "open");
      c.send(JSON.stringify({ join: true, skin: i % 4 }));
    }
    const [a, b] = clients;
    async function until(check) {
      for (;;) {
        const [data] = await once(a, "message"),
          s = JSON.parse(data);
        if (check(s)) return s;
      }
    }
    const waiting = await until((s) => s.players.length === 8);
    assert(waiting.wait > 0);
    a.send(JSON.stringify({ warmup: true, x: 1, fire: true, jump: true }));
    const moving = await until(
      (s) => s.players[0].x > waiting.players[0].x || !s.wait,
    );
    assert(moving.wait > 0);
    assert(moving.players[0].y > 0);
    assert.equal(moving.players[0].shots, 0);
    const start = await until((s) => !s.wait);
    assert.equal(start.players[0].x, spawns[0].x);
    assert.equal(start.players[0].z, spawns[0].z);
    assert.equal(start.players[0].y, 0);
    assert.equal(start.players[0].shots, 0);
    for (const c of clients.slice(2)) c.close();
    for (const c of [a, b]) c.send(JSON.stringify({ x: -1 }));
    await until((s) => s.players[0].x <= -11.9);
    b.send("{}");
    a.send(JSON.stringify({ yaw: Math.PI, fire: true }));
    a.send(JSON.stringify({ yaw: Math.PI, fire: false }));
    const hit = await until((s) => s.players[0].shots === 1);
    assert.equal(hit.players[1].hp, 2);
    const timer = setInterval(
      () => a.send(JSON.stringify({ yaw: Math.PI, fire: true })),
      80,
    );
    t.after(() => clearInterval(timer));
    const final = await until((s) => s.done);
    assert.equal(final.players[0].rank, 1);
    assert.equal(final.players[0].tags, 1);
    assert.equal(final.players[1].rank, 2);
  },
);
