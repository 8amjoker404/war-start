import {
  blocked,
  spawns,
  eye,
  aim,
  target,
  vault,
  obstruction,
  height,
} from "../frontend/src/game/compound.js";
const step = 0.04;
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const clamp = (v, n = 1) =>
  Number.isFinite(v) ? Math.max(-n, Math.min(n, v)) : 0;
// Route around cover and through doors using a shared walkable grid.
const nodes = new Map();
for (let x = -17.5; x < 18; x++)
  for (let z = -11.5; z < 12; z++)
    if (!blocked(x, z, 0.37)) nodes.set(x + "," + z, { x, z });
for (const n of nodes.values())
  n.edges = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(([x, z]) => nodes.get(n.x + x + "," + (n.z + z)))
    .filter((m) => m && !blocked((m.x + n.x) / 2, (m.z + n.z) / 2));
function nearest(p) {
  let best,
    dist = Infinity;
  for (const n of nodes.values()) {
    const d = distance(n, p);
    if (d < dist) {
      best = n;
      dist = d;
    }
  }
  return best;
}
function path(p, q) {
  const start = nearest(p),
    end = nearest(q),
    prev = new Map([[start, null]]),
    queue = [start];
  for (const n of queue) {
    if (n === end) break;
    for (const m of n.edges)
      if (!prev.has(m)) {
        prev.set(m, n);
        queue.push(m);
      }
  }
  const route = [];
  if (prev.has(end))
    for (let n = end; n !== start; n = prev.get(n)) route.unshift(n);
  return route;
}
function think(a, players, t) {
  const p = a.p,
    o = eye(p);
  let enemy,
    dist = Infinity;
  for (const q of players) {
    if (!q.hp || q === p) continue;
    const d = distance(p, q),
      yaw = Math.atan2(q.x - p.x, p.z - q.z),
      pitch = Math.atan2(q.y + height(q) * 0.61 - o.y, d);
    if (
      d < dist &&
      d < 20 &&
      Math.cos(yaw - p.yaw) > -0.25 &&
      obstruction(o, aim(yaw, pitch)) > d / Math.cos(pitch)
    ) {
      enemy = q;
      dist = d;
    }
  }
  if (enemy) {
    if (a.focus !== enemy) {
      a.focus = enemy;
      a.ready = t + 1.6 + Math.random();
    }
    const yaw = Math.atan2(enemy.x - p.x, p.z - enemy.z);
    const delta = yaw - p.yaw;
    p.yaw += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), 0.13);
    p.pitch = Math.atan2(enemy.y + height(enemy) * 0.61 - o.y, dist);
    const fire = t > a.ready;
    if (fire) {
      a.ready = t + 1.5 + Math.random();
      p.yaw += (Math.random() - 0.5) * 0.25;
    }
    return { z: dist > 8 ? -0.5 : 0, fire };
  }
  a.focus = null;
  if ((!a.route?.length || a.plan < t) && !(a.retry > t)) {
    const others = players.filter((q) => q.hp && q !== p);
    const goal =
      t > 35
        ? others[Math.floor(Math.random() * others.length)]
        : spawns[Math.floor(Math.random() * 8)];
    a.route = path(p, goal || p);
    a.plan = t + 6;
    a.retry = t + 0.5;
  }
  const next = a.route[0];
  if (!next) return {};
  if (distance(p, next) < 0.19) a.route.shift();
  p.yaw = Math.atan2(next.x - p.x, p.z - next.z);
  p.pitch = 0;
  return { z: -0.66 };
}
export function player(id, skin, bot = false) {
  const pos = spawns[id];
  return {
    p: {
      ...pos,
      id,
      skin,
      bot,
      y: 0,
      yaw: Math.atan2(-pos.x, pos.z),
      pitch: 0,
      pose: 0,
      hp: 3,
      tags: 0,
      shots: 0,
      vaulting: false,
    },
    input: {},
    vy: 0,
    cool: 0,
  };
}
export function move(a, i) {
  const p = a.p;
  if (!p.bot) {
    p.yaw = clamp(i.yaw, 1e6);
    p.pitch = clamp(i.pitch, 1.35);
  }
  if (!p.y && !a.climb) p.pose = [1, 2].includes(i.pose) ? i.pose : 0;
  const x = clamp(i.x),
    z = clamp(i.z),
    speed =
      (p.pose === 2 ? 1.15 : p.pose ? 2.15 : i.sprint ? 6 : 3.65) /
      Math.max(1, Math.hypot(x, z));
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  if (i.jump && !p.y && !p.pose && !a.climb) {
    const end = vault(p, s, -c);
    if (end) a.climb = { x: p.x, z: p.z, end, t: 0 };
    else a.vy = 5.45;
  }
  i.jump = false;
  if (a.climb) {
    const v = a.climb,
      t = (v.t = Math.min(1, v.t + step / 0.68)),
      f = Math.max(0, Math.min(1, (t - 0.19) / 0.62));
    p.x = v.x + (v.end.x - v.x) * f;
    p.z = v.z + (v.end.z - v.z) * f;
    p.y = Math.min(1, t * 5, (1 - t) * 5) * 0.92;
    p.vaulting = t < 1;
    if (t === 1) a.climb = null;
    return;
  }
  const dx = (x * c - z * s) * speed * step,
    dz = (x * s + z * c) * speed * step;
  if (!blocked(p.x + dx, p.z)) p.x += dx;
  if (!blocked(p.x, p.z + dz)) p.z += dz;
  a.vy -= 14 * step;
  p.y = Math.max(0, p.y + a.vy * step);
  if (!p.y) a.vy = 0;
}
export function attach(server, WebSocketServer, waitMs = 30000) {
  const ws = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  server.on("upgrade", (req, socket, head) => {
    if (req.url === "/round")
      ws.handleUpgrade(req, socket, head, (c) => ws.emit("connection", c));
  });
  const rooms = new Set();
  ws.on("connection", (socket) => {
    let a;
    socket.on("message", (raw) => {
      let i;
      try {
        i = JSON.parse(raw);
      } catch {
        return;
      }
      if (!i || typeof i !== "object") return;
      if (!a) {
        if (i.join !== true) return;
        let room = [...rooms].find(
          (r) => !r.live && r.start > Date.now() && r.seats.size < 8,
        );
        if (!room) {
          room = { start: Date.now() + waitMs, seats: new Map(), live: false };
          rooms.add(room);
        }
        const id = spawns.findIndex((_, j) => !room.seats.has(j));
        a = player(id, [0, 1, 2, 3].includes(i.skin) ? i.skin : 0);
        // Assemble in the front room before moving everyone to separate starts.
        const angle = (id * Math.PI) / 4;
        Object.assign(a.p, {
          x: -11 + Math.sin(angle) * 1.95,
          z: -4 + Math.cos(angle) * 1.95,
          yaw: -angle,
        });
        a.socket = socket;
        room.seats.set(id, a);
        socket.on("close", () => {
          if (!room.live) room.seats.delete(id);
          a.p.hp = 0;
        });
        return;
      }
      if (i.warmup && a.started) return;
      a.trigger ||= !!i.fire;
      a.input = { ...i, jump: !!(i.jump || a.input.jump), fire: !!i.fire };
      a.last = Date.now();
    });
  });
  const interval = setInterval(() => {
    const now = Date.now();
    for (const r of rooms) {
      const { seats } = r;
      if (![...seats.values()].some((a) => a.socket?.readyState === 1)) {
        rooms.delete(r);
        continue;
      }
      if (!r.live && now >= r.start) {
        r.live = true;
        for (const a of seats.values()) {
          // Discard any jump, vault or stance still in progress at the bell.
          const fresh = player(a.p.id, a.p.skin);
          Object.assign(a, fresh, { started: true, climb: null });
          a.trigger = false;
          a.last = 0;
        }
        for (let i = 0; i < 8; i++)
          if (!seats.has(i)) seats.set(i, player(i, i % 4, true));
      }
      const actors = [...seats.values()],
        players = actors.map((a) => a.p),
        events = [];
      const alive = () => players.filter((p) => p.hp);
      for (const a of actors) {
        const p = a.p;
        if (!p.hp || (r.live && alive().length <= 1)) continue;
        const i = p.bot
          ? think(a, players, (now - r.start) / 1000)
          : now - a.last < 500
            ? a.input
            : { yaw: p.yaw, pitch: p.pitch, pose: p.pose };
        move(a, i);
        const firing = i.fire || (a.trigger && now - a.last < 500);
        a.trigger = false;
        if (r.live && firing && !p.vaulting && now >= a.cool) {
          a.cool = now + 425;
          p.shots++;
          const hit = target(p, players);
          if (hit && !--hit.hp) {
            p.tags++;
            hit.rank = alive().length + 1;
          }
          events.push({ from: p.id, to: hit?.id, out: hit?.hp === 0 });
        }
      }
      const done = r.live && alive().length <= 1;
      for (const a of actors)
        if (a.socket?.readyState === 1) {
          if (done && a.p.hp) a.p.rank = 1;
          if (a.socket.bufferedAmount < 65536)
            a.socket.send(
              JSON.stringify({
                id: a.p.id,
                wait: Math.max(0, Math.ceil((r.start - now) / 1000)),
                players,
                events,
                done,
              }),
            );
        }
      if (done) rooms.delete(r);
    }
  }, step * 1000);
  server.once("close", () => {
    clearInterval(interval);
    ws.close();
  });
}
