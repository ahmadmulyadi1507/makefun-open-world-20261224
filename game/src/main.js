// main.js — Kasemen Vale game state and loop. Walking, running,
// riding, talking, collecting, the five-task chain, the sunset
// timer, camera, collisions and the deterministic ?shot= scenes
// used for the entry screenshots.

import {
  WORLD_W, WORLD_H, PEOPLE, SMALL_TALK, MOTORBIKES,
  buildBuildings, buildTrees, buildCollectibles, buildPatches,
  isWater, routePoints, makeRng,
} from "./world.js";
import { questAt, questTarget } from "./quests.js";
import { initInput, endFrame, wasPressed, held, moveVector, pointer } from "./input.js";
import {
  ensureAudio, setMuted, isMuted, sfxStep, sfxCoin, sfxShell, sfxTalk,
  sfxQuest, sfxFanfare, sfxMount, sfxBump, sfxBell, sfxGull,
  engineStart, engineUpdate, engineStop,
} from "./audio.js";
import {
  VIEW_W, VIEW_H, drawWorld, drawHUD, drawMinimap, drawMap, drawDialog,
  drawTitle, drawPause, drawEnd, drawTimeout,
} from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
initInput(canvas);

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

function freshState() {
  const buildings = buildBuildings();
  const { shells, coins } = buildCollectibles();
  const rng = makeRng(1357);
  return {
    mode: "title",
    time: 0,
    elapsed: 0,
    dayT: 0.32,
    stage: 0,
    coins: 0,
    shellsHeld: 0,
    distance: 0,
    timerLeft: null,
    dialog: null,
    prompt: "",
    toast: null,
    target: null,
    route: [],
    routeTimer: 0,
    buildings,
    trees: buildTrees(buildings),
    patches: buildPatches(),
    shells,
    coinsList: coins,
    bikes: MOTORBIKES.map((b) => ({ ...b })),
    npcs: PEOPLE.map((p) => ({
      ...p,
      angle: rng() * Math.PI * 2,
      phase: rng() * 6,
      moving: false,
      tx: p.x,
      ty: p.y,
      wait: rng() * 3,
    })),
    player: {
      x: 980, y: 1040, angle: -0.6, speed: 0,
      riding: false, bike: null, stamina: 1,
      walkPhase: 0, moving: false, stepTimer: 0,
    },
    cam: { x: 340, y: 680 },
    gullTimer: 6,
  };
}

let state = freshState();

function toast(msg, seconds) {
  state.toast = { msg, until: state.time + (seconds || 3.2) };
}

function refreshTarget() {
  state.target = questTarget(state.stage, state);
  if (state.target) {
    state.route = routePoints(state.player.x, state.player.y, state.target.x, state.target.y);
  } else {
    state.route = [];
  }
}

// ---------- collision ----------

function canStand(x, y, r) {
  if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) return false;
  if (isWater(x, y)) return false;
  // lighthouse rock
  if (Math.hypot(x - 590, y - 430) < 52 + r) return false;
  for (const b of state.buildings) {
    if (Math.abs(x - b.x) < b.w / 2 + r - 4 && Math.abs(y - b.y) < b.h / 2 + r - 10) return false;
  }
  for (const t of state.trees) {
    if (Math.abs(x - t.x) > 60 || Math.abs(y - t.y) > 60) continue;
    if (Math.hypot(x - t.x, y - t.y) < 13 + r) return false;
  }
  return true;
}

function moveActor(actor, dx, dy, r) {
  let moved = false;
  if (dx !== 0 && canStand(actor.x + dx, actor.y, r)) {
    actor.x += dx;
    moved = true;
  }
  if (dy !== 0 && canStand(actor.x, actor.y + dy, r)) {
    actor.y += dy;
    moved = true;
  }
  return moved;
}

// ---------- dialog & quests ----------

function startDialog(lines, onDone) {
  state.dialog = { lines, index: 0, onDone: onDone || null };
  sfxTalk();
}

function advanceDialog() {
  const d = state.dialog;
  if (!d) return;
  d.index += 1;
  sfxTalk();
  if (d.index >= d.lines.length) {
    state.dialog = null;
    if (d.onDone) d.onDone();
  }
}

function completeStage() {
  state.stage += 1;
  refreshTarget();
  const q = questAt(state.stage);
  if (state.stage >= 5) {
    state.mode = "end";
    state.timerLeft = null;
    engineStop();
    sfxFanfare();
    return;
  }
  sfxQuest();
  toast(`Task complete! Next: ${q.title.split("· ")[1] || q.title}`, 4);
  if (q.timed) {
    state.timerLeft = q.timed;
    sfxBell();
    toast("Ride to Menara Pesisir before sunset!", 4.5);
  }
}

function talkTo(npc) {
  const q = questAt(state.stage);
  if (q && q.talkTo === npc.id) {
    if (q.collect && state.shellsHeld < q.collect.count) {
      startDialog([
        ["Sari", `The necklace needs five shells, courier. You carry ${state.shellsHeld}.`],
        ["Sari", "Walk the wet sand west of the market. They glint pink."],
      ]);
      return;
    }
    startDialog(q.dialog, completeStage);
    return;
  }
  if (npc.quest) {
    const later = {
      sari: "The market never sleeps, but you should finish your rounds before dark.",
      bimo: "Boats in, boats out. The harbour keeps its own clock.",
      rahma: "The village is well today. Ride safe, child.",
      darto: "The lamp is trimmed and ready. Come back at dusk and watch it turn.",
    };
    startDialog([[npc.name, later[npc.id] || "Safe roads, courier."]]);
    return;
  }
  const lines = SMALL_TALK[npc.id] || ["Safe roads, courier."];
  startDialog(lines.map((l) => [npc.name, l]));
}

function nearestInteractable() {
  const p = state.player;
  let best = null;
  let bd = Infinity;
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < 82 && d < bd) { bd = d; best = { kind: "npc", npc, d }; }
  }
  if (!p.riding) {
    for (const bike of state.bikes) {
      const d = Math.hypot(bike.x - p.x, bike.y - p.y);
      if (d < 76 && d < bd) { bd = d; best = { kind: "bike", bike, d }; }
    }
  }
  return best;
}

function interact() {
  const p = state.player;
  if (p.riding) {
    // step off beside the bike
    const sideX = p.x + Math.cos(p.angle + Math.PI / 2) * 44;
    const sideY = p.y + Math.sin(p.angle + Math.PI / 2) * 44;
    p.bike.x = p.x;
    p.bike.y = p.y;
    p.bike.angle = p.angle;
    if (canStand(sideX, sideY, 16)) { p.x = sideX; p.y = sideY; }
    p.riding = false;
    p.bike = null;
    p.speed = 0;
    engineStop();
    toast("Motorbike parked. E beside it to ride again.", 2.4);
    return;
  }
  const near = nearestInteractable();
  if (!near) return;
  if (near.kind === "npc") {
    near.npc.angle = Math.atan2(p.y - near.npc.y, p.x - near.npc.x);
    talkTo(near.npc);
  } else {
    p.riding = true;
    p.bike = near.bike;
    p.x = near.bike.x;
    p.y = near.bike.y;
    p.angle = near.bike.angle;
    p.speed = 0;
    ensureAudio();
    sfxMount();
    engineStart();
    toast("Riding! W throttle · S brake · A/D steer · E park", 3);
  }
}

// ---------- update ----------

function updatePlayer(dt) {
  const p = state.player;
  if (state.dialog) { p.moving = false; return; }
  if (p.riding) updateRiding(dt);
  else updateWalking(dt);
  if (p.riding && p.bike) {
    p.bike.x = p.x;
    p.bike.y = p.y;
    p.bike.angle = p.angle;
  }
}

function updateWalking(dt) {
  const p = state.player;
  let v = moveVector();
  if (v.x === 0 && v.y === 0 && pointer.down) {
    const wx = state.cam.x + pointer.x;
    const wy = state.cam.y + pointer.y;
    const dx = wx - p.x;
    const dy = wy - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) v = { x: dx / d, y: dy / d };
  }
  const wantRun = held("shift") && p.stamina > 0.02;
  const speed = wantRun ? 335 : 218;
  p.moving = v.x !== 0 || v.y !== 0;
  if (p.moving) {
    p.angle = Math.atan2(v.y, v.x);
    const beforeX = p.x;
    const beforeY = p.y;
    const moved = moveActor(p, v.x * speed * dt, v.y * speed * dt, 16);
    state.distance += Math.hypot(p.x - beforeX, p.y - beforeY);
    p.walkPhase += dt * (wantRun ? 13 : 9.5);
    p.stepTimer -= dt;
    if (moved && p.stepTimer <= 0) {
      sfxStep(wantRun);
      p.stepTimer = wantRun ? 0.27 : 0.38;
    }
    if (wantRun) p.stamina = Math.max(0, p.stamina - dt * 0.24);
  }
  if (!wantRun) p.stamina = Math.min(1, p.stamina + dt * 0.16);
}

function updateRiding(dt) {
  const p = state.player;
  const throttle = held("w", "arrowup") || pointer.down;
  const brake = held("s", "arrowdown");
  let steer = 0;
  if (held("a", "arrowleft")) steer -= 1;
  if (held("d", "arrowright")) steer += 1;
  if (pointer.down && steer === 0) {
    const wx = state.cam.x + pointer.x;
    const wy = state.cam.y + pointer.y;
    let diff = Math.atan2(wy - p.y, wx - p.x) - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = Math.max(-1, Math.min(1, diff * 2.2));
  }
  if (throttle) p.speed += 430 * dt;
  else if (brake) p.speed -= (p.speed > 0 ? 620 : 240) * dt;
  else p.speed -= p.speed * 0.55 * dt;
  p.speed = Math.max(-150, Math.min(565, p.speed));
  const turnRate = 2.5 * Math.min(1, Math.abs(p.speed) / 190 + 0.12);
  p.angle += steer * turnRate * dt * (p.speed < 0 ? -1 : 1);
  p.moving = Math.abs(p.speed) > 8;
  if (p.moving) {
    const beforeX = p.x;
    const beforeY = p.y;
    const moved = moveActor(
      p, Math.cos(p.angle) * p.speed * dt, Math.sin(p.angle) * p.speed * dt, 20);
    state.distance += Math.hypot(p.x - beforeX, p.y - beforeY);
    if (!moved && Math.abs(p.speed) > 120) {
      sfxBump();
      p.speed *= 0.25;
    }
  }
  engineUpdate(p.speed / 565);
}

function updateNpcs(dt) {
  const rngStep = Math.random;
  for (const npc of state.npcs) {
    npc.phase += dt * (npc.moving ? 8.5 : 1.6);
    if (npc.quest) {
      npc.moving = false;
      const d = Math.hypot(state.player.x - npc.x, state.player.y - npc.y);
      if (d < 190) npc.angle = Math.atan2(state.player.y - npc.y, state.player.x - npc.x);
      continue;
    }
    if (npc.wait > 0) {
      npc.wait -= dt;
      npc.moving = false;
      continue;
    }
    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d < 12) {
      npc.wait = 1.5 + rngStep() * 3.5;
      npc.tx = npc.home[0] + (rngStep() - 0.5) * 340;
      npc.ty = npc.home[1] + (rngStep() - 0.5) * 260;
      npc.moving = false;
      continue;
    }
    npc.angle = Math.atan2(dy, dx);
    npc.moving = moveActor(npc, (dx / d) * 62 * dt, (dy / d) * 62 * dt, 14);
    if (!npc.moving) npc.wait = 0.8;
  }
}

function updatePickups() {
  const p = state.player;
  const reach = p.riding ? 44 : 38;
  for (const c of state.coinsList) {
    if (!c.taken && Math.hypot(c.x - p.x, c.y - p.y) < reach) {
      c.taken = true;
      state.coins += 1;
      sfxCoin();
      if (state.coins % 10 === 0) toast(`${state.coins} coins! The road provides.`, 2.4);
    }
  }
  for (const s of state.shells) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < reach) {
      s.taken = true;
      state.shellsHeld += 1;
      sfxShell();
      const q = questAt(state.stage);
      if (q && q.collect) {
        toast(state.shellsHeld >= q.collect.count
          ? "Five shells! Return them to Sari at Pasar Ikan."
          : `Shell ${state.shellsHeld} / ${q.collect.count}`, 2.6);
        refreshTarget();
      } else {
        toast(`A pink shell. You carry ${state.shellsHeld}.`, 2);
      }
    }
  }
}

function updateCamera(dt, snap) {
  const p = state.player;
  const lookX = p.riding ? Math.cos(p.angle) * Math.abs(p.speed) * 0.34 : 0;
  const lookY = p.riding ? Math.sin(p.angle) * Math.abs(p.speed) * 0.34 : 0;
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2 + lookX));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2 + lookY));
  if (snap) {
    state.cam.x = tx;
    state.cam.y = ty;
    return;
  }
  const k = Math.min(1, dt * 4.2);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

function updatePrompt() {
  if (state.mode !== "play" || state.dialog) {
    state.prompt = "";
    return;
  }
  const p = state.player;
  if (p.riding) {
    state.prompt = "W throttle · S brake / reverse · A/D steer · E park · M map";
    return;
  }
  const near = nearestInteractable();
  if (near && near.kind === "npc") {
    const q = questAt(state.stage);
    state.prompt = q && q.talkTo === near.npc.id
      ? `E — talk to ${near.npc.name} (task)`
      : `E — talk to ${near.npc.name}, ${near.npc.role}`;
  } else if (near && near.kind === "bike") {
    state.prompt = "E — ride the motorbike (much faster than walking)";
  } else {
    state.prompt = "";
  }
}

function restart(toPlay) {
  const keepMode = toPlay ? "play" : "title";
  engineStop();
  state = freshState();
  state.mode = keepMode;
  refreshTarget();
  updateCamera(0, true);
}

function handleKeys() {
  if (wasPressed("n")) {
    ensureAudio();
    toast(setMuted(!isMuted()) ? "Sound off (N)" : "Sound on (N)", 1.8);
  }
  if (state.mode === "title") {
    if (wasPressed("enter", " ") || pointer.clicked) {
      ensureAudio();
      state.mode = "play";
      toast("Task 1: talk to Sari at Pasar Ikan.", 3.4);
    }
    return;
  }
  if (state.mode === "end" || state.mode === "timeout") {
    if (wasPressed("enter", "r") || pointer.clicked) {
      ensureAudio();
      restart(true);
    }
    return;
  }
  if (wasPressed("r")) {
    restart(true);
    toast("A new morning in Kasemen Vale.", 2.4);
    return;
  }
  if (state.mode === "map") {
    if (wasPressed("m", "escape", "p")) state.mode = "play";
    return;
  }
  if (state.mode === "pause") {
    if (wasPressed("p", "escape", "enter")) state.mode = "play";
    else if (wasPressed("m")) state.mode = "map";
    return;
  }
  // play mode
  if (state.dialog) {
    if (wasPressed("e", "enter", " ") || pointer.clicked) {
      ensureAudio();
      advanceDialog();
    }
    return;
  }
  if (wasPressed("m")) { state.mode = "map"; return; }
  if (wasPressed("p", "escape")) { state.mode = "pause"; return; }
  if (wasPressed("e")) {
    ensureAudio();
    interact();
  }
}

function update(dt) {
  state.time += dt;
  handleKeys();
  if (state.mode === "play") {
    state.elapsed += dt;
    state.dayT = Math.min(0.94, state.dayT + dt / 780);
    updatePlayer(dt);
    updatePickups();
    if (state.timerLeft != null && !state.dialog) {
      state.timerLeft -= dt;
      if (state.timerLeft <= 0) {
        state.timerLeft = 0;
        state.mode = "timeout";
        engineStop();
        sfxBell();
      }
    }
    state.routeTimer -= dt;
    if (state.routeTimer <= 0) {
      refreshTarget();
      state.routeTimer = 0.6;
    }
    if (state.player.x < 700) {
      state.gullTimer -= dt;
      if (state.gullTimer <= 0) {
        sfxGull();
        state.gullTimer = 7 + Math.random() * 8;
      }
    }
  }
  if (state.mode === "play" || state.mode === "title") updateNpcs(dt);
  updateCamera(dt, false);
  updatePrompt();
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state);
  if (state.mode === "title") {
    drawMinimap(ctx, state);
    drawTitle(ctx, state);
    return;
  }
  if (state.mode !== "map") drawHUD(ctx, state);
  if (state.dialog) drawDialog(ctx, state);
  if (state.mode === "map") drawMap(ctx, state);
  if (state.mode === "pause") drawPause(ctx, state);
  if (state.mode === "end") drawEnd(ctx, state);
  if (state.mode === "timeout") drawTimeout(ctx, state);
}

// ---------- deterministic screenshot scenes ----------

function setupShot(name) {
  const p = state.player;
  if (name === "title") {
    state.mode = "title";
    p.x = 712; p.y = 548; p.angle = -2.2;
    state.dayT = 0.58;
    state.coins = 6;
  } else if (name === "quest") {
    state.mode = "play";
    p.x = 952; p.y = 922; p.angle = -0.25;
    state.dayT = 0.46;
    state.coins = 9;
    state.dialog = { lines: questAt(0).dialog, index: 1, onDone: null };
  } else if (name === "ride") {
    state.mode = "play";
    state.stage = 4;
    state.timerLeft = 138;
    state.coins = 21;
    state.shellsHeld = 5;
    state.dayT = 0.72;
    p.riding = true;
    p.bike = state.bikes[1];
    p.x = 712; p.y = 1195; p.angle = -Math.PI / 2 + 0.08;
    p.speed = 470;
    p.bike.x = p.x; p.bike.y = p.y; p.bike.angle = p.angle;
  } else if (name === "map") {
    state.mode = "map";
    state.stage = 3;
    state.coins = 16;
    state.shellsHeld = 5;
    state.dayT = 0.6;
    p.x = 1120; p.y = 960; p.angle = 0.4;
  }
  refreshTarget();
  updateCamera(0, true);
  updatePrompt();
}

refreshTarget();
if (SHOT) setupShot(SHOT);
else updateCamera(0, true);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (SHOT) {
    state.time += dt; // animate water, lamps and markers; hold the pose
    updatePrompt();
  } else {
    update(dt);
  }
  render();
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__vale = state;
