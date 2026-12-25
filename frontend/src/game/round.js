import { advance, player } from "./simulation.js";
import { award } from "./career.js";
import * as T from "three";
import { avatar, stage, wooden, part } from "./models.js";
import { Motion, direction } from "./motion.js";
import { eye, vault, obstruction } from "./compound.js";
import { build } from "./site.js";

let audio, buffers, noise;
function stepSound(distance, pan, quiet) {
  if (localStorage.muted === "yes" || distance > 11) return;
  if (!noise) {
    noise = audio.createBuffer(
      1,
      Math.floor(audio.sampleRate * 0.13),
      audio.sampleRate,
    );
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    stereo = audio.createStereoPanner();
  source.buffer = noise;
  filter.frequency.value = 260 + Math.random() * 220;
  gain.gain.value = (quiet ? 0.045 : 0.34) / (1 + 0.42 * distance);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.13);
  stereo.pan.value = pan;
  source
    .connect(filter)
    .connect(gain)
    .connect(stereo)
    .connect(audio.destination);
  source.start();
}
export function unlock() {
  audio ??= new AudioContext();
  audio.resume();
  buffers ??= Promise.all(
    ["voice", "pow"].map(async (name) =>
      audio.decodeAudioData(
        await (await fetch("/" + name + ".wav")).arrayBuffer(),
      ),
    ),
  ).catch(() => []);
}
async function pow(distance, pan) {
  if (localStorage.muted === "yes") return;
  const rate = 1.1 + Math.random() * 0.28;
  for (const [i, buffer] of (await buffers).entries()) {
    const source = audio.createBufferSource(),
      gain = audio.createGain(),
      stereo = audio.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = (i ? 0.35 : 1) / (1 + distance * 0.34);
    stereo.pan.value = pan;
    source.connect(gain).connect(stereo).connect(audio.destination);
    source.start();
  }
}
export function startRound(canvas, controls, look, update, finish) {
  const { skin } = look;
  const view = stage(canvas),
    { scene, cam, renderer } = view;
  build(view);
  cam.fov = 75;
  cam.updateProjectionMatrix();
  scene.add(cam);
  const toy = wooden(cam);
  toy.rotation.order = "YXZ";
  toy.rotation.y = Math.PI - 0.22;
  const ball = new T.SphereGeometry(0.5, 12, 8);
  const tone = ["#995035", "#85462e"][skin];
  for (const z of [-0.04, 0.34]) {
    part(toy, tone, 0, -0.12, z, 0.18, 0.19, 0.17, ball);
    part(
      toy,
      tone,
      z > 0 ? 0.15 : 0,
      -0.25,
      z - 0.14,
      0.155,
      0.18,
      0.58,
      ball,
    ).rotation.y = z > 0 ? -0.8 : 0;
  }
  const keys = new Set(),
    models = new Map(),
    events = new AbortController(),
    touch = new Map();
  const on = (el, type, fn) =>
    el.addEventListener(type, fn, { signal: events.signal });
  let me,
    state,
    live = false,
    yaw = 0,
    pitch = 0,
    pose = 0,
    jump = false,
    fire = false,
    axis,
    third = true,
    closed = false;
  let hit = 0,
    hurt = 0,
    msg = "",
    until = 0,
    last = performance.now(),
    hud = "";
  const human = player(0, skin);
  Object.assign(human.p, { x: -11, z: -2.05, yaw: 0, look });
  const room = {
    seats: new Map([[0, human]]),
    live: false,
    start: performance.now() + 30000,
  };
  const timer = setInterval(() => {
    if (closed) return;
    const now = performance.now();
    if (!room.live && now >= room.start) {
      room.live = true;
      Object.assign(human, player(0, skin), { climb: null });
      human.p.look = look;
      yaw = human.p.yaw;
      pitch = pose = 0;
      jump = fire = human.trigger = false;
      for (let i = 1; i < 8; i++) {
        const bot = player(i, i % 2, true);
        bot.p.look = { skin: bot.p.skin, outfit: Math.floor(i / 2) };
        room.seats.set(i, bot);
      }
    }
    human.input = {
      ...direction(keys, axis),
      yaw,
      pitch,
      pose,
      jump,
      fire: live && fire,
    };
    human.last = now;
    jump = false;
    state = {
      ...advance(room, now),
      wait: Math.max(0, Math.ceil((room.start - now) / 1000)),
      id: 0,
    };
    if (state.done && human.p.hp) human.p.rank = 1;
    receive();
  }, 40);
  function reset() {
    keys.clear();
    fire = false;
    axis = null;
    touch.clear();
  }
  function action(key) {
    if (key === "Space") {
      jump = !pose;
      pose = 0;
    }
    if (key === "KeyC") pose = pose === 1 ? 0 : 1;
    if (key === "KeyZ") pose = pose === 2 ? 0 : 2;
    if (key === "KeyV") third = !third;
  }
  function turnCamera(x, y) {
    yaw += x * 0.0032;
    pitch = T.MathUtils.clamp(pitch - y * 0.0032, -1.35, 1.35);
  }
  on(window, "keydown", (e) => {
    if (controls.querySelector(".cover") || e.repeat) return;
    keys.add(e.code);
    action(e.code);
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", reset);
  on(document, "pointerlockchange", reset);
  on(controls, "pointerdown", (e) => {
    const key = e.target.closest("[data-key]")?.dataset.key;
    if (!key && e.target !== canvas) return;
    if (e.pointerType === "mouse") {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock()?.catch(() => {});
        return;
      }
      if (e.button === 0) {
        fire = true;
        human.trigger = live;
      }
      return;
    }
    e.target.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, {
      key,
      x: e.clientX,
      y: e.clientY,
      target: e.target,
    });
    if (key === "fire") {
      fire = true;
      human.trigger = live;
    }
    action(key);
  });
  on(document, "pointermove", (e) => {
    if (document.pointerLockElement === canvas) {
      turnCamera(e.movementX, e.movementY);
      return;
    }
    const f = touch.get(e.pointerId);
    if (!f) return;
    const x = e.clientX - f.x,
      z = e.clientY - f.y;
    if (f.key === "stick") {
      const n = Math.max(35, Math.hypot(x, z));
      axis = { x: x / n, z: z / n, sprint: n > 44 };
      f.target.firstChild.style.transform =
        "translate(" + axis.x * 34 + "px," + axis.z * 34 + "px)";
    } else if (!f.key || f.key === "fire") {
      turnCamera(x * 1.6, z * 1.6);
      f.x = e.clientX;
      f.y = e.clientY;
    }
  });
  function release(e) {
    const f = touch.get(e.pointerId);
    if (f?.key === "stick") {
      axis = null;
      f.target.firstChild.style.transform = "";
    }
    if (f?.key === "fire" || e.pointerType === "mouse") fire = false;
    touch.delete(e.pointerId);
  }
  on(window, "pointerup", release);
  on(window, "pointercancel", release);
  function receive() {
    const p = state.players.find((q) => q.id === state.id);
    if (!me || (!live && !state.wait)) {
      yaw = p.yaw;
      pitch = 0;
      pose = 0;
      fire = false;
      jump = false;
    }
    const starting = !live && !state.wait;
    live = !state.wait;
    me = p;
    if (p.rank) {
      closed = true;
      finish(award({ rank: p.rank, tags: p.tags, kills: p.tags }));
      return;
    }
    for (const q of state.players) {
      const old = models.get(q.id);
      if (starting && old) {
        old.g.position.set(q.x, 0, q.z);
        old.angle = q.yaw;
        old.motion = new Motion();
        old.crouch = old.prone = 0;
      }
      if (old && old.skin !== q.skin) {
        old.g.visible = false;
        models.delete(q.id);
      }
      if (!models.has(q.id)) {
        const m = avatar(scene, q.look ?? q);
        m.g.position.set(q.x, q.y, q.z);
        models.set(q.id, {
          ...m,
          skin: q.skin,
          motion: new Motion(),
          kick: 0,
          crouch: 0,
          prone: 0,
          angle: q.yaw,
        });
      }
    }
    for (const event of state.events) {
      const q = state.players.find((q) => q.id === event.from);
      const dx = q.x - p.x,
        dz = q.z - p.z,
        dist = Math.hypot(dx, dz);
      pow(dist, (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, dist));
      models.get(q.id).kick = 1;
      const now = performance.now();
      if (event.from === p.id && event.to != null) {
        hit = now + 240;
        msg = event.out ? "TAGGED OUT!" : "HIT!";
        until = now + 600;
      }
      if (event.to === p.id) hurt = now + 320;
    }
  }
  renderer.setAnimationLoop(() => {
    if (!me) return;
    const now = performance.now(),
      dt = Math.min(0.08, (now - last) / 1000),
      blend = 1 - Math.exp(-dt * 17);
    last = now;
    const mine = models.get(me.id);
    const dir = new T.Vector3();
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
    cam.getWorldDirection(dir);
    const origin = eye(me);
    cam.position.copy(origin);
    const back = dir.clone().negate();
    const length = third
      ? Math.min(
          3.05,
          obstruction(origin, back) - 0.23,
          (origin.y - 0.16) / Math.max(0.01, dir.y),
        )
      : 0;
    const external = length > 1;
    if (external) {
      cam.position.addScaledVector(back, length);
      // Keep the aiming line clear over the right shoulder.
      const offset = new T.Vector3(
        Math.cos(yaw),
        0.32,
        Math.sin(yaw),
      ).normalize();
      const shift = Math.min(
        0.78,
        Math.max(0, obstruction(cam.position, offset) - 0.18),
      );
      cam.position.addScaledVector(offset, shift);
      const aimPoint = new T.Vector3()
        .copy(origin)
        .addScaledVector(dir, Math.min(18, obstruction(origin, dir)));
      cam.lookAt(aimPoint);
    }
    toy.visible = !external && live;
    toy.position.set(
      0.225,
      -0.235 +
        0.012 * Math.sin(mine.motion.stride) * Math.min(1, mine.motion.speed) -
        mine.kick * 0.012,
      -0.42 + mine.kick * 0.07,
    );
    toy.rotation.x = -0.105 - mine.kick * 0.18;
    for (const m of models.values()) m.g.visible = false;
    for (const q of state.players) {
      const m = models.get(q.id),
        pos = m.g.position,
        self = q === me;
      m.g.visible = !!q.hp && (!self || external);
      const dx = (q.x - pos.x) * blend,
        dz = (q.z - pos.z) * blend;
      pos.x += dx;
      pos.z += dz;
      pos.y += (q.y - pos.y) * blend;
      m.angle = self
        ? yaw
        : m.angle +
          Math.atan2(Math.sin(q.yaw - m.angle), Math.cos(q.yaw - m.angle)) *
            blend;
      m.g.rotation.y = Math.PI - m.angle;
      const foot = Math.floor(m.motion.stride / Math.PI);
      m.motion.travel(dx, dz, dt, m.angle);
      if (!q.y && Math.floor(m.motion.stride / Math.PI) !== foot) {
        const x = q.x - me.x,
          z = q.z - me.z,
          d = Math.hypot(x, z);
        stepSound(
          d,
          (x * Math.cos(yaw) + z * Math.sin(yaw)) / Math.max(1, d),
          q.pose,
        );
      }
      m.crouch += ((q.pose === 1 || q.vaulting ? 1 : 0) - m.crouch) * blend;
      m.prone += ((q.pose === 2 ? 1 : 0) - m.prone) * blend;
      m.kick *= Math.exp(-dt * 12);
      const jump =
        q.y > 0 ? T.MathUtils.clamp(0.5 + (pos.y - q.y) * 1.3, 0.12, 0.88) : -1;
      m.pose(
        now / 1000,
        live ? "fight" : "idle",
        Math.min(1, m.motion.speed / 3.5),
        {
          ...m.motion,
          crouch: m.crouch,
          prone: m.prone,
          kick: m.kick,
          jump,
          aim: live ? 1 : 0,
          slope: -q.pitch,
        },
      );
    }
    const next = {
      hp: me.hp,
      count: state.players.filter((q) => q.hp).length,
      wait: state.wait,
      lock: !!document.pointerLockElement,
      hit: hit > now,
      hurt: hurt > now,
      message: until > now ? msg : "",
      vault: !pose && !!vault(me, Math.sin(yaw), -Math.cos(yaw)),
    };
    const signature = JSON.stringify(next);
    if (hud !== signature) {
      hud = signature;
      update(next);
    }
    renderer.render(scene, cam);
  });
  return () => {
    closed = true;
    events.abort();
    clearInterval(timer);

    if (document.pointerLockElement === canvas) document.exitPointerLock();
    view.dispose();
  };
}
