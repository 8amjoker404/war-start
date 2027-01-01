import { ChaseCamera, preferences, sensitivity } from "./gameFeel.js";
import { soundContext } from "./music.js";
import { names, designs, finishes } from "./catalog.js";
import { complexions } from "./characters.js";
import { advance, player } from "./simulation.js";
import { bursts, finalShot, flyIn, tagOut } from "./highlights.js";
import { award, callsigns } from "./career.js";
import * as T from "three";
import { avatar, stage, wooden, part } from "./models.js";
import { Motion, direction } from "./motion.js";
import { eye, height, vault, obstruction } from "./compound.js";
import { build } from "./site.js";
import { createActiveClock, isMobilePortrait } from "./landscape.js";

let audio, buffers, footsteps, loadingSteps;
function stepSound(player, listener, yaw, foot, speed, landing) {
  if (!footsteps || localStorage.muted === "yes") return;
  const dx = player.x - listener.x,
    dz = player.z - listener.z;
  const distance = Math.hypot(dx, dz);
  const run = T.MathUtils.smoothstep(speed, 3.8, 5.8);
  const radius =
    player.pose === 2 ? 3 : player.pose ? 5 : landing ? 14 : 10 + run * 3;
  if (distance >= radius) return;
  const source = audio.createBufferSource(),
    volume = audio.createGain(),
    stereo = audio.createStereoPanner();
  const strength = landing
    ? 0.78
    : player.pose === 2
      ? 0.08
      : player.pose
        ? 0.18
        : 0.43 + 0.2 * run;
  volume.gain.value = strength * (1 - distance / radius) ** 1.45;
  stereo.pan.value =
    (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(distance, 1);
  const index = landing
    ? 5
    : player.pose
      ? 4
      : (foot % 2) + 2 * Math.floor(Math.random() * 2);
  source.buffer = footsteps;
  source.playbackRate.value =
    (landing ? 0.88 : 0.96 + run * 0.1) + Math.random() * 0.08;
  source.connect(volume);
  if (distance > 0) {
    const from = eye(listener),
      to = eye(player);
    const ray = new T.Vector3(dx, to.y - from.y, dz);
    const length = ray.length();
    if (obstruction(from, ray.normalize()) < length) {
      const wall = audio.createBiquadFilter();
      wall.frequency.value = 720;
      volume.gain.value *= 0.45;
      volume.connect(wall).connect(stereo);
    } else volume.connect(stereo);
  } else volume.connect(stereo);
  stereo.connect(audio.destination);
  source.start(0, index * 0.35, 0.35);
}

export function unlock() {
  audio = soundContext();
  loadingSteps ??= fetch("/steps.wav")
    .then((r) => r.arrayBuffer())
    .then((bytes) => audio.decodeAudioData(bytes))
    .then((decoded) => {
      footsteps = decoded;
    })
    .catch(() => {
      loadingSteps = null;
    });
  buffers ??= Promise.all(
    ["voice", "pow"].map(async (name) =>
      audio.decodeAudioData(
        await (await fetch("/" + name + ".wav")).arrayBuffer(),
      ),
    ),
  ).catch(() => []);
}
let streetBuffers;
export function storyAudio() {
  streetBuffers ??= Object.fromEntries(
    ["street", "horn"].map((name) => [
      name,
      fetch("/" + name + ".wav")
        .then((r) => r.arrayBuffer())
        .then((bytes) => audio.decodeAudioData(bytes))
        .catch(() => null),
    ]),
  );
  const sources = new Set();
  let stopped = false;
  return {
    async play(name, offset, duration) {
      if (localStorage.muted === "yes") return;
      const clips =
        name === "pow" ? await buffers : [await streetBuffers[name]];
      if (stopped) return;
      for (const [i, clip] of clips.entries()) {
        if (!clip) continue;
        const source = audio.createBufferSource(),
          gain = audio.createGain();
        source.buffer = clip;
        gain.gain.value = i ? 0.28 : 0.84;
        source.connect(gain).connect(audio.destination);
        source.onended = () => sources.delete(source);
        sources.add(source);
        source.start(0, offset, duration);
      }
    },
    stop() {
      stopped = true;
      for (const source of sources) source.stop();
    },
  };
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
  const gameTime = createActiveClock(isMobilePortrait);
  const { skin } = look;
  const view = stage(canvas),
    { scene, cam, renderer } = view;
  build(view);
  const fx = bursts(scene);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const threats = new Map();
  let ending,
    lastHit = 0,
    lastHurt = 0,
    attacker;
  let settings = preferences(),
    focus = false,
    shoulder = 1,
    sight,
    lastShot = 0;
  const chase = new ChaseCamera();
  const frames = [];
  let metrics = "",
    sampleAt = 0;
  cam.fov = settings.fov;
  cam.updateProjectionMatrix();
  scene.add(cam);
  const toy = wooden(cam, look);
  toy.rotation.order = "YXZ";
  toy.rotation.y = Math.PI - 0.22;
  const ball = new T.SphereGeometry(0.5, 12, 8);
  const tone = complexions[skin];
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
    last = gameTime(),
    hud = "";
  const human = player(0, skin);
  Object.assign(human.p, { x: -11, z: -2.05, yaw: 0, look });
  const room = {
    seats: new Map([[0, human]]),
    live: false,
    start: gameTime() + 30000,
  };
  let intro = !reduced;
  const timer = setInterval(() => {
    if (closed) return;
    const now = gameTime();
    if (isMobilePortrait()) {
      reset();
      return;
    }
    if (!room.live && now >= room.start) {
      room.live = true;
      sight = undefined;
      chase.distance = 3.7;
      reset();
      Object.assign(human, player(0, skin), { climb: null });
      human.p.look = look;
      yaw = human.p.yaw;
      pitch = pose = 0;
      jump = fire = human.trigger = false;
      for (let i = 1; i < 8; i++) {
        const bot = player(i, i % names.length, true);
        bot.p.look = {
          skin: bot.p.skin,
          gun: i % designs.length,
          finish: i % finishes.length,
          outfit: Math.floor(i / 4),
        };
        room.seats.set(i, bot);
      }
    }
    const movement = direction(keys, axis);
    human.sight = sight;
    human.input = {
      ...movement,
      sprint: movement.sprint && !focus,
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
    for (const f of touch.values())
      if (f.key === "stick") f.target.firstChild.style.transform = "";
    keys.clear();
    focus = false;
    human.trigger = false;
    jump = false;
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
    if (key === "KeyQ" && third) shoulder *= -1;
    if (key === "focus") focus = !focus;
  }
  function turnCamera(x, y, finger = false) {
    const gain = sensitivity(settings, finger, chase.zoom);
    yaw += x * gain;
    pitch = T.MathUtils.clamp(pitch - y * gain, -1.35, 1.35);
  }
  on(window, "keydown", (e) => {
    if (closed || isMobilePortrait() || controls.querySelector(".cover"))
      return;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    intro = false;
    keys.add(e.code);
    action(e.code);
  });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "war-feel", () => {
    settings = preferences();
  });
  on(canvas, "contextmenu", (e) => e.preventDefault());
  // Mouse buttons can overlap. Pointerup alone only reports the last release.
  on(document, "mousedown", (e) => {
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 2) focus = true;
    if (e.button === 0) {
      fire = true;
      human.trigger = live;
    }
  });
  on(window, "mouseup", (e) => {
    if (e.button === 2) focus = false;
    if (e.button === 0) fire = false;
  });
  on(window, "blur", reset);
  on(document, "pointerlockchange", reset);
  on(controls, "pointerdown", (e) => {
    if (closed) return;
    intro = false;
    const button = e.target.closest("[data-key]");
    const key = button?.dataset.key;
    if (!key && e.target !== canvas) return;
    if (!key && e.pointerType === "mouse") {
      if (document.pointerLockElement !== canvas)
        canvas.requestPointerLock?.()?.catch(() => {});
      return;
    }
    const target = button || canvas;
    if (target.disabled) return;
    target.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, {
      key,
      x: e.clientX,
      y: e.clientY,
      target,
    });
    if (key === "fire") {
      fire = true;
      human.trigger = live;
    }
    action(key);
  });
  on(document, "pointermove", (e) => {
    if (closed) return;
    if (document.pointerLockElement === canvas) {
      turnCamera(e.movementX, e.movementY);
      return;
    }
    const f = touch.get(e.pointerId);
    if (!f) return;
    const x = e.clientX - f.x,
      z = e.clientY - f.y;
    if (f.key === "stick") {
      const radius = Math.hypot(x, z);
      const strength =
        T.MathUtils.clamp((radius - 4) / 30, 0, 1) / Math.max(radius, 1);
      axis = { x: x * strength, z: z * strength, sprint: radius > 42 };
      f.target.firstChild.style.transform =
        "translate(" + axis.x * 34 + "px," + axis.z * 34 + "px)";
    } else if (!f.key || f.key === "fire") {
      turnCamera(x, z, true);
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
  on(controls, "lostpointercapture", release);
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

    for (const q of state.players) {
      const old = models.get(q.id);
      if (starting && old) {
        old.g.position.set(q.x, 0, q.z);
        old.angle = q.yaw;
        old.motion = new Motion();
        old.airborne = false;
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
          flinch: 0,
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
      if (q === p) lastShot = gameTime();
      const now = gameTime();
      if (event.to == null) continue;
      const victim = state.players.find((actor) => actor.id === event.to);
      const model = models.get(event.to);
      model.flinch = 1;
      if (event.out) {
        model.fall = tagOut(model, q);
        model.downAt = now;
      }
      if (!reduced && (victim !== p || third)) {
        fx.emit(
          { ...victim, y: victim.y + height(victim) * 0.65 },
          now,
          event.out ? "out" : "hit",
        );
      }
      if (event.from === p.id) {
        lastHit = now;
        hit = now + 280;
        msg = event.out
          ? callsigns[event.to] + " tagged out"
          : "Hit · " + victim.hp + "/3 left";
        until = now + (event.out ? 1200 : 400);
      }
      if (victim === p) {
        attacker = callsigns[q.id];
        lastHurt = now;
        hurt = now + 350;
        threats.set(q.id, { angle: Math.atan2(dx, -dz), until: now + 1550 });
      }
    }
    if (p.rank) {
      closed = true;
      reset();
      const won = p.rank === 1;
      const now = gameTime();
      ending = { now, won, shot: finalShot(models.get(p.id), won, reduced) };
      if (won && !reduced) fx.emit({ ...p, y: 1.45 }, now, "win");
    }
  }
  renderer.setAnimationLoop(() => {
    const now = gameTime();
    if (isMobilePortrait()) {
      last = now;
      return;
    }
    if (!me) return;
    const dt = Math.min(0.08, (now - last) / 1000),
      blend = 1 - Math.exp(-dt * 17);
    last = now;
    const mine = models.get(me.id);
    const dir = new T.Vector3();
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
    cam.getWorldDirection(dir);
    const origin = eye(me);
    const sprint =
      !!human.input.sprint &&
      !pose &&
      !focus &&
      Math.hypot(human.vx, human.vz) > 4;
    const external = chase.update(
      cam,
      origin,
      dir,
      { third, shoulder, focus, sprint, reduced, fov: settings.fov },
      dt,
    );
    if (intro) {
      const elapsed = (now - room.start + 30000) / 1000;
      if (elapsed < 2.35) flyIn(cam, origin, elapsed);
      else intro = false;
    }
    toy.visible = !external && !intro && !ending;
    if (!ending && !reduced && now < hurt) {
      const impact = (hurt - now) / 350;
      cam.rotateZ(Math.sin(impact * 12) * 0.036 * impact);
      cam.rotateX(0.035 * impact * impact);
    }
    // Keep the simulation on the same ray as the displayed reticle, including impact rotations.
    sight = {
      origin: cam.position.clone(),
      direction: cam.getWorldDirection(dir),
    };
    const zoom = chase.zoom,
      kick = reduced ? 0 : mine.kick;
    const sway = reduced
      ? 0
      : Math.min(1, mine.motion.speed / 3) *
        (1 - zoom) *
        (0.01 + 0.009 * chase.run);
    toy.position.set(
      0.225 - 0.22 * zoom + sway * Math.cos(mine.motion.stride),
      -0.235 +
        0.075 * zoom +
        sway * Math.sin(2 * mine.motion.stride) -
        kick * 0.012 -
        0.035 * chase.run,
      -0.42 + 0.045 * zoom + kick * 0.065,
    );
    toy.rotation.y = Math.PI - 0.22 + 0.19 * zoom;
    toy.rotation.x = -0.105 + 0.085 * zoom - kick * 0.18 - 0.09 * chase.run;
    for (const m of models.values()) m.g.visible = false;
    for (const q of state.players) {
      const m = models.get(q.id),
        pos = m.g.position,
        self = q === me;
      if (!q.hp) {
        if (m.fall) {
          const elapsed = (now - m.downAt) / 1000;
          m.fall(elapsed);
          if (elapsed >= 1.96) m.fall = null;
        }
        continue;
      }
      m.g.visible = !self || external;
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
      m.motion.travel(dx, dz, dt, m.angle, m.g.scale.y);
      const landing = m.airborne && !q.y;
      m.airborne = q.y > 0;
      if (
        !ending &&
        !m.airborne &&
        (landing || Math.floor(m.motion.stride / Math.PI) !== foot)
      ) {
        stepSound(q, me, yaw, foot, m.motion.speed, landing);
      }
      m.crouch += ((q.pose === 1 || q.vaulting ? 1 : 0) - m.crouch) * blend;
      m.prone += ((q.pose === 2 ? 1 : 0) - m.prone) * blend;
      m.kick *= Math.exp(-dt * 12);
      m.flinch *= Math.exp(-dt * 9);
      m.mesh.material.emissive.setHex(0xff983c);
      m.mesh.material.emissiveIntensity = m.flinch * 0.85;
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
          flinch: m.flinch,
          jump,
          aim: live ? 1 : 0,
          slope: -q.pitch,
        },
      );
    }
    fx.draw(now);
    const incoming = [];
    for (const [id, threat] of threats) {
      if (now > threat.until) threats.delete(id);
      else
        incoming.push({
          id,
          angle: Math.round(((threat.angle - yaw) * 180) / Math.PI),
        });
    }
    if (ending) {
      const elapsed = (now - ending.now) / 1000;
      ending.shot(cam, elapsed);
      if (elapsed >= (ending.won ? 2.85 : 1.92)) {
        renderer.setAnimationLoop(null);
        finish(award({ rank: me.rank, tags: me.tags, kills: me.tags }));
        return;
      }
    }
    if (settings.metrics) {
      frames.push(now);
      if (now - sampleAt >= 1000 && frames.length >= 2) {
        const ms = (now - frames[0]) / (frames.length - 1);
        metrics =
          Math.round(1000 / ms) +
          " FPS · " +
          ms.toFixed(1) +
          " ms · " +
          renderer.info.render.calls +
          " calls";
        frames.length = 0;
        sampleAt = now;
      }
    } else frames.length = 0;
    const next = {
      ending: ending && (ending.won ? "win" : "out"),
      attacker,
      incoming,
      lastHit,
      lastHurt,
      tags: me.tags,
      sprint,
      focus,
      third,
      shoulder,
      lastShot,
      metrics: settings.metrics ? metrics : "",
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
