import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createActiveClock,
  isMobilePortrait,
  portraitQuery,
  requestLandscape,
} from "../src/game/landscape.js";

test("portrait pauses preserve countdown and animation deadlines across rotations", () => {
  let time = 1000,
    paused = false;
  const now = createActiveClock(
    () => paused,
    () => time,
  );
  const deadline = now() + 30000;
  time = 6000;
  paused = true;
  assert.equal(now(), 6000);
  time = 26000;
  assert.equal(now(), 6000);
  paused = false;
  assert.equal(now(), 6000);
  assert.equal(deadline - now(), 25000);
  time = 28000;
  assert.equal(now(), 8000);
  paused = true;
  assert.equal(now(), 8000);
  time = 38000;
  paused = false;
  assert.equal(now(), 8000);
  time = 39000;
  assert.equal(now(), 9000);
});

async function browser(window, document, check) {
  const previousWindow = globalThis.window,
    previousDocument = globalThis.document;
  globalThis.window = window;
  globalThis.document = document;
  try {
    await check();
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
}

test("touch portrait detection leaves desktop portrait windows available", async () => {
  await browser(
    { matchMedia: (query) => ({ matches: query === portraitQuery }) },
    {},
    () => {
      assert.equal(isMobilePortrait(), true);
    },
  );
  await browser({ matchMedia: () => ({ matches: false }) }, {}, () => {
    assert.equal(isMobilePortrait(), false);
  });
});

test("landscape requests fullscreen before locking on supported touch devices", async () => {
  const calls = [];
  await browser(
    {
      matchMedia: () => ({ matches: true }),
      screen: { orientation: { lock: async (value) => calls.push(value) } },
    },
    {
      fullscreenEnabled: true,
      documentElement: {
        requestFullscreen: async () => calls.push("fullscreen"),
      },
    },
    requestLandscape,
  );
  assert.deepEqual(calls, ["fullscreen", "landscape"]);
});

test("unsupported and rejected orientation/fullscreen APIs keep the fallback usable", async () => {
  await browser(
    { matchMedia: () => ({ matches: true }), screen: {} },
    {},
    requestLandscape,
  );
  const denied = async () => {
    throw new Error("Not allowed");
  };
  await browser(
    {
      matchMedia: () => ({ matches: true }),
      screen: { orientation: { lock: denied } },
    },
    { fullscreenEnabled: true, documentElement: { requestFullscreen: denied } },
    requestLandscape,
  );
});
