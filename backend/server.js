import { advance, player } from "../frontend/src/game/simulation.js";
import { spawns } from "../frontend/src/game/compound.js";
export { move, player } from "../frontend/src/game/simulation.js";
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
      const actors = [...seats.values()];
      const { players, events, done } = advance(r, now);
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
  }, 40);
  server.once("close", () => {
    clearInterval(interval);
    ws.close();
  });
}
