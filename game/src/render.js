// render.js — all drawing for Kasemen Vale. The world is painted
// procedurally on canvas: sea, beach, river, roads, roofs, trees,
// people, the courier and the motorbike, then HUD, minimap, the full
// map, dialogs and title/end screens. No image files at all.

import {
  WORLD_W, WORLD_H, LANDMARKS, ROADS, PIERS, BRIDGE,
  shoreX, riverCenterY,
} from "./world.js";
import { questAt, objectiveText } from "./quests.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;

const FONT = "Georgia, 'Times New Roman', serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(24, 32, 38, ${alpha ?? 0.82})`;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(246, 220, 170, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = `${weight || ""} ${size}px ${FONT}`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
  ctx.restore();
}

function shadowText(ctx, str, x, y, size, color, align, weight) {
  text(ctx, str, x + 2, y + 2, size, "rgba(20,26,30,0.55)", align, weight);
  text(ctx, str, x, y, size, color, align, weight);
}

// ---------- terrain ----------

function drawGround(ctx, state, cam) {
  ctx.fillStyle = "#7fae63";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // soft meadow patches
  for (const p of state.patches) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -320 || y < -220 || x > VIEW_W + 320 || y > VIEW_H + 220) continue;
    ctx.fillStyle = p.tone > 0.66 ? "rgba(196,178,96,0.35)"
      : p.tone > 0.33 ? "rgba(92,140,74,0.4)" : "rgba(140,180,96,0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y, p.rx, p.ry, p.tone * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFields(ctx, cam);
  drawSaltPonds(ctx, cam, state.time);
  drawHill(ctx, cam);
  drawBeachAndSea(ctx, cam, state.time);
  drawRiver(ctx, cam, state.time);
}

function drawFields(ctx, cam) {
  const fields = [
    [1950, 700, 420, 240, "#a8b95e"], [2350, 1450, 460, 260, "#c2b06a"],
    [1350, 2250, 480, 240, "#93ad5c"], [2050, 300, 400, 200, "#b5bd6b"],
    [2900, 1050, 340, 300, "#a3b25f"],
  ];
  for (const [fx, fy, fw, fh, col] of fields) {
    const x = fx - cam.x;
    const y = fy - cam.y;
    if (x + fw < 0 || y + fh < 0 || x > VIEW_W || y > VIEW_H) continue;
    ctx.fillStyle = col;
    rr(ctx, x, y, fw, fh, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,110,50,0.35)";
    ctx.lineWidth = 3;
    for (let i = 1; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (fh / 7) * i);
      ctx.lineTo(x + fw - 8, y + (fh / 7) * i);
      ctx.stroke();
    }
  }
}

function drawSaltPonds(ctx, cam, time) {
  const x0 = 2450 - cam.x;
  const y0 = 2050 - cam.y;
  if (x0 > VIEW_W || y0 > VIEW_H || x0 + 700 < 0 || y0 + 430 < 0) return;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const x = x0 + col * 138;
      const y = y0 + row * 104;
      const shimmer = 0.5 + 0.5 * Math.sin(time * 1.4 + row * 1.7 + col);
      ctx.fillStyle = row % 2 ? "#e9f0ea" : "#d7e8e2";
      rr(ctx, x, y, 124, 90, 8);
      ctx.fill();
      ctx.fillStyle = `rgba(255,214,150,${0.1 + shimmer * 0.16})`;
      rr(ctx, x + 8, y + 8, 108, 34, 6);
      ctx.fill();
      ctx.strokeStyle = "#9db3a4";
      ctx.lineWidth = 3;
      rr(ctx, x, y, 124, 90, 8);
      ctx.stroke();
    }
  }
}

function drawHill(ctx, cam) {
  const cx = 3020 - cam.x;
  const cy = 520 - cam.y;
  if (cx < -620 || cy < -520 || cx > VIEW_W + 620 || cy > VIEW_H + 520) return;
  const rings = [
    [560, 400, "#8aa860"], [440, 310, "#97b468"], [325, 228, "#a6be72"],
    [215, 152, "#b7c87e"], [118, 86, "#c9d48e"],
  ];
  for (const [rx, ry, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(96,116,58,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // a lone flag on the summit
  ctx.strokeStyle = "#6b4a2f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 6);
  ctx.lineTo(cx, cy - 58);
  ctx.stroke();
  ctx.fillStyle = "#c2512f";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 58);
  ctx.lineTo(cx + 34, cy - 48);
  ctx.lineTo(cx, cy - 38);
  ctx.closePath();
  ctx.fill();
}

function drawBeachAndSea(ctx, cam, time) {
  // sand band first
  ctx.beginPath();
  for (let sy = 0; sy <= VIEW_H; sy += 24) {
    const wy = cam.y + sy;
    const sx = shoreX(wy) + 150 - cam.x;
    if (sy === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.lineTo(-40, VIEW_H);
  ctx.lineTo(-40, 0);
  ctx.closePath();
  ctx.fillStyle = "#ecd9a8";
  ctx.fill();
  // sea with a sunset gradient
  const grad = ctx.createLinearGradient(0, 0, 560, 0);
  grad.addColorStop(0, "#2e6f8e");
  grad.addColorStop(0.75, "#4b96b4");
  grad.addColorStop(1, "#7fc0c9");
  ctx.beginPath();
  for (let sy = 0; sy <= VIEW_H; sy += 24) {
    const wy = cam.y + sy;
    const sx = shoreX(wy) - cam.x;
    if (sy === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.lineTo(-40, VIEW_H);
  ctx.lineTo(-40, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  // foam edge + drifting wave strokes
  ctx.strokeStyle = "rgba(255,252,240,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let sy = 0; sy <= VIEW_H; sy += 24) {
    const wy = cam.y + sy;
    const sx = shoreX(wy) - cam.x + Math.sin(time * 1.6 + wy * 0.02) * 5;
    if (sy === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wy = cam.y + ((i * 173 + Math.floor(time * 14)) % (VIEW_H + 80)) - 40;
    const wx = shoreX(wy) - 60 - ((i * 211) % 300);
    const x = wx - cam.x;
    const y = wy - cam.y;
    if (x < -60 || x > VIEW_W) continue;
    ctx.beginPath();
    ctx.arc(x, y, 16 + (i % 4) * 6, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  }
  drawBoats(ctx, cam, time);
}

function drawBoats(ctx, cam, time) {
  const boats = [[250, 820, "#c2512f"], [190, 1250, "#2f6f8f"], [300, 2050, "#3e7d4e"], [160, 520, "#d9a441"]];
  for (const [bx, by, col] of boats) {
    const x = bx - cam.x;
    const y = by - cam.y + Math.sin(time * 1.3 + bx) * 4;
    if (x < -90 || y < -70 || x > VIEW_W + 90 || y > VIEW_H + 70) continue;
    ctx.fillStyle = "rgba(30,60,80,0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - 46, y);
    ctx.lineTo(x + 46, y);
    ctx.lineTo(x + 30, y + 20);
    ctx.lineTo(x - 30, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6b4a2f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 52);
    ctx.stroke();
    ctx.fillStyle = "#f6ecd6";
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 50);
    ctx.lineTo(x + 3, y - 6);
    ctx.lineTo(x + 34, y - 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRiver(ctx, cam, time) {
  ctx.beginPath();
  for (let sx = -40; sx <= VIEW_W + 40; sx += 40) {
    const wx = cam.x + sx;
    const y = riverCenterY(wx) - 62 - cam.y;
    if (sx === -40) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
  }
  for (let sx = VIEW_W + 40; sx >= -40; sx -= 40) {
    const wx = cam.x + sx;
    const y = riverCenterY(wx) + 62 - cam.y;
    ctx.lineTo(sx, y);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "#5da3b8");
  grad.addColorStop(1, "#3f84a3");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const wx = cam.x + ((i * 197 + Math.floor(time * 22)) % (VIEW_W + 120)) - 60;
    const y = riverCenterY(wx) - cam.y + ((i * 37) % 70) - 35;
    if (y < -30 || y > VIEW_H + 30) continue;
    ctx.beginPath();
    ctx.moveTo(wx - cam.x - 22, y);
    ctx.lineTo(wx - cam.x + 22, y);
    ctx.stroke();
  }
}

function drawRoads(ctx, cam) {
  for (const pass of [0, 1, 2]) {
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([rx, ry], i) => {
        const x = rx - cam.x;
        const y = ry - cam.y;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (pass === 0) { ctx.strokeStyle = "#a98d5f"; ctx.lineWidth = 46; ctx.setLineDash([]); }
      if (pass === 1) { ctx.strokeStyle = "#cbb27e"; ctx.lineWidth = 38; ctx.setLineDash([]); }
      if (pass === 2) { ctx.strokeStyle = "rgba(250,240,210,0.75)"; ctx.lineWidth = 3; ctx.setLineDash([16, 20]); }
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

function drawPiersAndBridge(ctx, cam) {
  for (const p of PIERS) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x + p.w < 0 || y + p.h < 0 || x > VIEW_W || y > VIEW_H) continue;
    ctx.fillStyle = "#9a7648";
    ctx.fillRect(x, y, p.w, p.h);
    ctx.strokeStyle = "rgba(90,64,36,0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < p.w; i += 26) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i, y + p.h);
      ctx.stroke();
    }
    ctx.fillStyle = "#7c5c36";
    for (let i = 8; i < p.w; i += 52) {
      ctx.beginPath();
      ctx.arc(x + i, y + 5, 4, 0, Math.PI * 2);
      ctx.arc(x + i, y + p.h - 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // the river bridge: deck, rails, posts
  const bx = BRIDGE.x0 - cam.x;
  const by = BRIDGE.y0 - cam.y;
  const bw = BRIDGE.x1 - BRIDGE.x0;
  const bh = BRIDGE.y1 - BRIDGE.y0;
  if (bx + bw > 0 && by + bh > 0 && bx < VIEW_W && by < VIEW_H) {
    ctx.fillStyle = "#a87f4f";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "rgba(96,68,38,0.7)";
    ctx.lineWidth = 2;
    for (let i = 0; i < bh; i += 24) {
      ctx.beginPath();
      ctx.moveTo(bx, by + i);
      ctx.lineTo(bx + bw, by + i);
      ctx.stroke();
    }
    ctx.fillStyle = "#7c5c36";
    ctx.fillRect(bx - 6, by, 10, bh);
    ctx.fillRect(bx + bw - 4, by, 10, bh);
    for (let i = 10; i < bh; i += 44) {
      ctx.beginPath();
      ctx.arc(bx - 1, by + i, 6, 0, Math.PI * 2);
      ctx.arc(bx + bw + 1, by + i, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------- structures & nature ----------

function drawBuilding(ctx, b, cam, dayT) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  if (x < -180 || y < -160 || x > VIEW_W + 180 || y > VIEW_H + 160) return;
  const w = b.w;
  const h = b.h;
  ctx.fillStyle = "rgba(40,50,34,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 8, y + h / 2 + 8, w * 0.56, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // walls
  ctx.fillStyle = b.wall;
  rr(ctx, x - w / 2, y - h / 2 + 16, w, h - 8, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(110,84,54,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // roof: two slopes with a ridge
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 10, y - h / 2 + 22);
  ctx.lineTo(x, y - h / 2 - 22);
  ctx.lineTo(x + w / 2 + 10, y - h / 2 + 22);
  ctx.lineTo(x + w / 2 - 6, y - h / 2 + 34);
  ctx.lineTo(x - w / 2 + 6, y - h / 2 + 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,40,26,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,235,200,0.35)";
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, y - h / 2 + 22);
  ctx.lineTo(x, y - h / 2 - 18);
  ctx.stroke();
  // door + windows (they glow as dusk falls)
  ctx.fillStyle = "#6b4a2f";
  rr(ctx, x - 11, y + h / 2 - 40, 22, 34, 4);
  ctx.fill();
  const glow = Math.max(0, (dayT - 0.55) / 0.45);
  for (const side of [-1, 1]) {
    const wx = x + side * w * 0.3 - 10;
    const wy = y + 2;
    ctx.fillStyle = glow > 0.15 ? `rgba(255,${190 + glow * 40},110,1)` : "#7fa8b8";
    rr(ctx, wx, wy, 20, 18, 3);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,64,36,0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (glow > 0.15) {
      const g = ctx.createRadialGradient(wx + 10, wy + 9, 2, wx + 10, wy + 9, 42);
      g.addColorStop(0, `rgba(255,190,100,${0.35 * glow})`);
      g.addColorStop(1, "rgba(255,190,100,0)");
      ctx.fillStyle = g;
      ctx.fillRect(wx - 34, wy - 34, 88, 88);
    }
  }
  if (b.label) {
    ctx.fillStyle = "rgba(250,240,214,0.92)";
    ctx.font = `bold 15px ${FONT}`;
    const tw = ctx.measureText(b.label).width;
    rr(ctx, x - tw / 2 - 34, y - h / 2 - 48, tw + 68, 22, 6);
    ctx.fill();
    text(ctx, b.label, x, y - h / 2 - 32, 15, "#5a3d24", "center", "bold");
  }
}

function drawMarketStalls(ctx, cam) {
  const stalls = [
    [960, 980, "#c2512f"], [1080, 1000, "#2f6f8f"], [1200, 980, "#e8a13c"],
    [1000, 800, "#3e7d4e"], [1180, 810, "#a34a6b"], [1300, 900, "#7d6a4f"],
  ];
  for (const [sx, sy, col] of stalls) {
    const x = sx - cam.x;
    const y = sy - cam.y;
    if (x < -90 || y < -90 || x > VIEW_W + 90 || y > VIEW_H + 90) continue;
    ctx.fillStyle = "rgba(40,50,34,0.25)";
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 26, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8a6a44";
    ctx.fillRect(x - 36, y + 2, 72, 24);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#f6ecd6" : col;
      ctx.beginPath();
      ctx.moveTo(x - 44 + i * 17.6, y + 4);
      ctx.lineTo(x - 35 + i * 17.6, y - 30);
      ctx.lineTo(x - 18 + i * 17.6, y - 30);
      ctx.lineTo(x - 27 + i * 17.6, y + 4);
      ctx.closePath();
      ctx.fill();
    }
    // crates of fish / fruit
    const goods = ["#e8a13c", "#c2512f", "#7fb3c8", "#93ad5c"];
    goods.forEach((g, i) => {
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x - 24 + i * 16, y + 14, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function drawLighthouse(ctx, cam, time, dayT) {
  const x = 590 - cam.x;
  const y = 430 - cam.y;
  if (x < -260 || y < -320 || x > VIEW_W + 260 || y > VIEW_H + 260) return;
  // rocky point
  ctx.fillStyle = "#8d9291";
  ctx.beginPath();
  ctx.ellipse(x, y + 56, 92, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a807e";
  ctx.beginPath();
  ctx.ellipse(x - 30, y + 44, 46, 22, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // rotating beam, stronger at dusk
  const beamA = time * 0.45;
  const strength = 0.1 + Math.max(0, dayT - 0.4) * 0.5;
  for (const flip of [0, Math.PI]) {
    const a = beamA + flip;
    const grad = ctx.createLinearGradient(x, y - 128, x + Math.cos(a) * 380, y - 128 + Math.sin(a) * 380);
    grad.addColorStop(0, `rgba(255,236,170,${strength})`);
    grad.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 128);
    ctx.lineTo(x + Math.cos(a - 0.09) * 380, y - 128 + Math.sin(a - 0.09) * 380);
    ctx.lineTo(x + Math.cos(a + 0.09) * 380, y - 128 + Math.sin(a + 0.09) * 380);
    ctx.closePath();
    ctx.fill();
  }
  // striped tower
  for (let i = 0; i < 5; i++) {
    const ty = y + 48 - i * 34;
    const tw = 58 - i * 5;
    ctx.fillStyle = i % 2 ? "#c2512f" : "#f4efe2";
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x - (tw - 5) / 2, ty - 34);
    ctx.lineTo(x + (tw - 5) / 2, ty - 34);
    ctx.lineTo(x + tw / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#37424a";
  rr(ctx, x - 24, y - 148, 48, 30, 5);
  ctx.fill();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(x, y - 133, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c2512f";
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 148);
  ctx.lineTo(x, y - 178);
  ctx.lineTo(x + 30, y - 148);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5a3d24";
  rr(ctx, x - 10, y + 14, 20, 34, 8);
  ctx.fill();
}

function drawTree(ctx, t, cam, time) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  if (x < -80 || y < -90 || x > VIEW_W + 80 || y > VIEW_H + 80) return;
  const sway = Math.sin(time * 1.1 + t.seed * 9) * 2;
  ctx.fillStyle = "rgba(40,60,34,0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 10, y + t.r * 0.72, t.r * 0.9, t.r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#6b4a2f";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + t.r * 0.7);
  ctx.quadraticCurveTo(x + sway * 0.4, y, x + sway, y - t.r * 0.5);
  ctx.stroke();
  if (t.kind === "palm") {
    ctx.strokeStyle = "#4e8c4a";
    ctx.lineWidth = 5;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + t.seed;
      ctx.beginPath();
      ctx.moveTo(x + sway, y - t.r * 0.5);
      ctx.quadraticCurveTo(
        x + sway + Math.cos(a) * t.r * 0.9,
        y - t.r * 0.5 + Math.sin(a) * t.r * 0.5 - 12,
        x + sway + Math.cos(a) * t.r * 1.35,
        y - t.r * 0.5 + Math.sin(a) * t.r * 0.75 + 8);
      ctx.stroke();
    }
    ctx.fillStyle = "#8a6a44";
    ctx.beginPath();
    ctx.arc(x + sway - 5, y - t.r * 0.42, 5, 0, Math.PI * 2);
    ctx.arc(x + sway + 6, y - t.r * 0.4, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const greens = t.kind === "mangrove"
    ? ["#2f6b3e", "#3e7d4e", "#4c8c58"]
    : ["#4e8c4a", "#5da356", "#6fb364"];
  greens.forEach((g, i) => {
    ctx.fillStyle = g;
    ctx.beginPath();
    const off = (i - 1) * t.r * 0.42;
    ctx.arc(x + sway + off, y - t.r * (0.55 + (i === 1 ? 0.28 : 0)), t.r * (i === 1 ? 0.78 : 0.62), 0, Math.PI * 2);
    ctx.fill();
  });
  if (t.seed > 0.72) {
    ctx.fillStyle = "#e8a13c";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(t.seed * 40 + i * 2.4) * t.r * 0.6,
        y - t.r * 0.6 + Math.cos(t.seed * 31 + i * 1.9) * t.r * 0.35, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---------- people & vehicles ----------

export function drawPerson(ctx, x, y, opts) {
  const { shirt, skin, angle, phase, moving, hat, pack } = opts;
  const bob = moving ? Math.abs(Math.sin(phase)) * 3 : Math.sin(phase * 0.4) * 0.8;
  const swing = moving ? Math.sin(phase) * 9 : 0;
  const facing = Math.cos(angle) >= 0 ? 1 : -1;
  ctx.fillStyle = "rgba(35,45,35,0.3)";
  ctx.beginPath();
  ctx.ellipse(x, y + 17, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs
  ctx.strokeStyle = "#4a4238";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 2 - bob);
  ctx.lineTo(x + swing * facing, y + 16);
  ctx.moveTo(x, y + 2 - bob);
  ctx.lineTo(x - swing * facing, y + 16);
  ctx.stroke();
  // body
  ctx.fillStyle = shirt;
  rr(ctx, x - 10, y - 20 - bob, 20, 25, 7);
  ctx.fill();
  if (pack) {
    ctx.fillStyle = "#c2512f";
    rr(ctx, x - facing * 16 - 6, y - 18 - bob, 12, 19, 4);
    ctx.fill();
    ctx.fillStyle = "#f2e4c8";
    rr(ctx, x - facing * 16 - 4, y - 15 - bob, 8, 6, 2);
    ctx.fill();
  }
  // arms
  ctx.strokeStyle = skin;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + facing * 8, y - 14 - bob);
  ctx.lineTo(x + facing * 13, y - 2 - bob - swing * 0.7);
  ctx.moveTo(x - facing * 8, y - 14 - bob);
  ctx.lineTo(x - facing * 13, y - 2 - bob + swing * 0.7);
  ctx.stroke();
  // head + hat
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, y - 29 - bob, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat || "#e8c87a";
  ctx.beginPath();
  ctx.ellipse(x, y - 34 - bob, 14, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 35 - bob, 8, Math.PI, 0);
  ctx.fill();
}

export function drawMotorbike(ctx, x, y, angle, color, speedRatio, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(35,45,35,0.3)";
  ctx.beginPath();
  ctx.ellipse(2, 10, 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // wheels
  for (const wx of [-30, 32]) {
    ctx.fillStyle = "#2c2c30";
    ctx.beginPath();
    ctx.arc(wx, 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#cfd4d6";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const a = time * (4 + Math.abs(speedRatio) * 22) + i * 2.1;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 9, 6 - Math.sin(a) * 9);
      ctx.lineTo(wx + Math.cos(a) * 9, 6 + Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = "#8d9291";
    ctx.beginPath();
    ctx.arc(wx, 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // frame + tank + seat
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-30, 6);
  ctx.lineTo(-6, -8);
  ctx.lineTo(20, -6);
  ctx.lineTo(32, 6);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(10, -11, 17, 8, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(13, -14, 9, 3, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a332c";
  rr(ctx, -26, -15, 26, 7, 3);
  ctx.fill();
  // delivery box
  ctx.fillStyle = "#e8a13c";
  rr(ctx, -44, -26, 20, 19, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(110,70,20,0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // fork + handlebar + headlamp
  ctx.strokeStyle = "#5a6066";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(24, -18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -22);
  ctx.lineTo(30, -20);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(31, -14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRider(ctx, state, cam) {
  const p = state.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  drawMotorbike(ctx, x, y, p.angle, p.bike.color, p.speed / 560, state.time);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle);
  const lean = 0;
  // seated courier: legs bent, torso upright, hands to the bars
  ctx.strokeStyle = "#4a4238";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8, -18);
  ctx.lineTo(4, -6);
  ctx.lineTo(2, 4);
  ctx.stroke();
  ctx.fillStyle = "#2f7d6b";
  rr(ctx, -17, -46 + lean * 0.2, 21, 30, 8);
  ctx.fill();
  ctx.fillStyle = "#c2512f";
  rr(ctx, -26, -44, 11, 20, 4);
  ctx.fill();
  ctx.strokeStyle = "#b97a52";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(20, -24);
  ctx.stroke();
  ctx.fillStyle = "#b97a52";
  ctx.beginPath();
  ctx.arc(-6, -56, 10, 0, Math.PI * 2);
  ctx.fill();
  // helmet
  ctx.fillStyle = "#c2512f";
  ctx.beginPath();
  ctx.arc(-6, -58, 11.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(-18, -60, 24, 4);
  ctx.restore();
  if (Math.abs(p.speed) > 240) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * 13;
      const len = 34 + (i % 3) * 16;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(p.angle) * 52 - Math.sin(p.angle) * off,
        y - Math.sin(p.angle) * 52 + Math.cos(p.angle) * off);
      ctx.lineTo(x - Math.cos(p.angle) * (52 + len) - Math.sin(p.angle) * off,
        y - Math.sin(p.angle) * (52 + len) + Math.cos(p.angle) * off);
      ctx.stroke();
    }
  }
}

// ---------- collectibles & markers ----------

function drawCollectibles(ctx, state, cam) {
  for (const c of state.coinsList) {
    if (c.taken) continue;
    const x = c.x - cam.x;
    const y = c.y - cam.y;
    if (x < -30 || y < -30 || x > VIEW_W + 30 || y > VIEW_H + 30) continue;
    const bob = Math.sin(state.time * 3 + c.seed * 8) * 2.4;
    ctx.fillStyle = "rgba(60,50,20,0.25)";
    ctx.beginPath();
    ctx.ellipse(x, y + 9, 9, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f2c94c";
    ctx.beginPath();
    ctx.arc(x, y + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c79a26";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text(ctx, "k", x, y + bob + 5, 13, "#8a6a14", "center", "bold");
  }
  for (const s of state.shells) {
    if (s.taken) continue;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < -30 || y < -30 || x > VIEW_W + 30 || y > VIEW_H + 30) continue;
    const glint = 0.5 + 0.5 * Math.sin(state.time * 2.6 + s.seed * 10);
    ctx.fillStyle = `rgba(255,240,200,${0.18 + glint * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4c8c0";
    ctx.beginPath();
    ctx.moveTo(x, y + 9);
    ctx.quadraticCurveTo(x - 13, y - 2, x - 8, y - 11);
    ctx.quadraticCurveTo(x, y - 17, x + 8, y - 11);
    ctx.quadraticCurveTo(x + 13, y - 2, x, y + 9);
    ctx.fill();
    ctx.strokeStyle = "#d89a90";
    ctx.lineWidth = 1.8;
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.lineTo(x + Math.sin(a) * 11, y - 11);
      ctx.stroke();
    }
  }
}

function drawTargetMarker(ctx, state, cam) {
  const t = state.target;
  if (!t) return;
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  const pulse = 1 + Math.sin(state.time * 4) * 0.14;
  if (x > -60 && y > -80 && x < VIEW_W + 60 && y < VIEW_H + 60) {
    ctx.strokeStyle = "rgba(242,201,76,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 34 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    const bobY = y - 74 + Math.sin(state.time * 3.2) * 6;
    ctx.fillStyle = "#f2c94c";
    ctx.beginPath();
    ctx.moveTo(x, bobY + 22);
    ctx.lineTo(x - 13, bobY);
    ctx.lineTo(x + 13, bobY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, bobY - 8, 14, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, "!", x, bobY - 1, 19, "#6b4a10", "center", "bold");
  } else {
    // edge arrow toward the objective
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const a = Math.atan2(y - cy, x - cx);
    const ex = Math.max(56, Math.min(VIEW_W - 56, cx + Math.cos(a) * (VIEW_W / 2 - 70)));
    const ey = Math.max(110, Math.min(VIEW_H - 70, cy + Math.sin(a) * (VIEW_H / 2 - 80)));
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a);
    ctx.fillStyle = "rgba(242,201,76,0.95)";
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const dist = Math.round(Math.hypot(t.x - state.player.x, t.y - state.player.y) / 10);
    shadowText(ctx, `${dist} m`, ex, ey + 32, 16, "#ffe9a8", "center", "bold");
  }
}

function drawLandmarkLabels(ctx, cam) {
  for (const l of LANDMARKS) {
    const x = l.x - cam.x;
    const y = l.y - cam.y;
    if (x < -160 || y < -120 || x > VIEW_W + 160 || y > VIEW_H + 120) continue;
    const labelY = l.id === "lighthouse" ? y - 206 : y - 96;
    ctx.font = `bold 19px ${FONT}`;
    const w = ctx.measureText(l.name).width + 30;
    ctx.fillStyle = "rgba(250,242,220,0.9)";
    rr(ctx, x - w / 2, labelY - 22, w, 30, 9);
    ctx.fill();
    ctx.strokeStyle = "rgba(122,92,54,0.6)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, l.name, x, labelY, 19, "#4c3520", "center", "bold");
  }
}

// ---------- the world frame ----------

export function drawWorld(ctx, state) {
  const cam = state.cam;
  drawGround(ctx, state, cam);
  drawRoads(ctx, cam);
  drawPiersAndBridge(ctx, cam);
  drawMarketStalls(ctx, cam);
  drawCollectibles(ctx, state, cam);

  // depth-sorted actors and structures
  const drawables = [];
  for (const b of state.buildings) {
    drawables.push({ y: b.y + b.h / 2, fn: () => drawBuilding(ctx, b, cam, state.dayT) });
  }
  for (const t of state.trees) {
    drawables.push({ y: t.y + t.r * 0.7, fn: () => drawTree(ctx, t, cam, state.time) });
  }
  drawables.push({ y: 430 + 60, fn: () => drawLighthouse(ctx, cam, state.time, state.dayT) });
  for (const bike of state.bikes) {
    if (state.player.riding && state.player.bike === bike) continue;
    drawables.push({
      y: bike.y + 8,
      fn: () => drawMotorbike(ctx, bike.x - cam.x, bike.y - cam.y, bike.angle, bike.color, 0, state.time),
    });
  }
  for (const npc of state.npcs) {
    drawables.push({
      y: npc.y + 16,
      fn: () => {
        drawPerson(ctx, npc.x - cam.x, npc.y - cam.y, {
          shirt: npc.shirt, skin: npc.skin, angle: npc.angle,
          phase: npc.phase, moving: npc.moving, hat: npc.quest ? "#f2e4c8" : undefined,
        });
        if (npc.quest) {
          const bob = Math.sin(state.time * 3 + npc.x) * 3;
          shadowText(ctx, npc.name, npc.x - cam.x, npc.y - cam.y - 52 + bob, 16, "#fff6dd", "center", "bold");
        }
      },
    });
  }
  drawables.push({
    y: state.player.y + 16,
    fn: () => {
      if (state.player.riding) {
        drawRider(ctx, state, cam);
      } else {
        drawPerson(ctx, state.player.x - cam.x, state.player.y - cam.y, {
          shirt: "#2f7d6b", skin: "#b97a52", angle: state.player.angle,
          phase: state.player.walkPhase, moving: state.player.moving,
          hat: "#c2512f", pack: true,
        });
      }
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  drawLandmarkLabels(ctx, cam);
  drawTargetMarker(ctx, state, cam);
  drawDaylight(ctx, state);
}

function drawDaylight(ctx, state) {
  const t = state.dayT;
  // late-afternoon gold deepening toward sunset
  const warm = Math.max(0, (t - 0.35) / 0.65);
  if (warm > 0) {
    const grad = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
    grad.addColorStop(0, `rgba(255,150,70,${warm * 0.16})`);
    grad.addColorStop(1, `rgba(120,60,90,${warm * 0.2})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.55, VIEW_W / 2, VIEW_H / 2, VIEW_H);
  vig.addColorStop(0, "rgba(20,26,34,0)");
  vig.addColorStop(1, "rgba(20,26,34,0.28)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------- HUD ----------

export function drawMinimap(ctx, state) {
  const mw = 252;
  const mh = 182;
  const mx = VIEW_W - mw - 18;
  const my = 16;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 30, 0.78);
  const sx = (x) => mx + (x / WORLD_W) * mw;
  const sy = (y) => my + (y / WORLD_H) * mh;
  ctx.save();
  rr(ctx, mx, my, mw, mh, 8);
  ctx.clip();
  ctx.fillStyle = "#8ab06e";
  ctx.fillRect(mx, my, mw, mh);
  // sea + beach
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 120) {
    const x = sx(shoreX(wy) + 150);
    if (wy === 0) ctx.moveTo(x, sy(wy)); else ctx.lineTo(x, sy(wy));
  }
  ctx.lineTo(mx, my + mh);
  ctx.lineTo(mx, my);
  ctx.closePath();
  ctx.fillStyle = "#ecd9a8";
  ctx.fill();
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 120) {
    const x = sx(shoreX(wy));
    if (wy === 0) ctx.moveTo(x, sy(wy)); else ctx.lineTo(x, sy(wy));
  }
  ctx.lineTo(mx, my + mh);
  ctx.lineTo(mx, my);
  ctx.closePath();
  ctx.fillStyle = "#4b96b4";
  ctx.fill();
  // river
  ctx.strokeStyle = "#4b96b4";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let wx = 300; wx <= WORLD_W; wx += 160) {
    const x = sx(wx);
    const y = sy(riverCenterY(wx));
    if (wx === 300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // roads
  ctx.strokeStyle = "rgba(240,226,188,0.9)";
  ctx.lineWidth = 2.4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
  }
  // route
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = "#f2c94c";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    state.route.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // landmarks
  for (const l of LANDMARKS) {
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.arc(sx(l.x), sy(l.y), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(60,45,25,0.8)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // target + player
  if (state.target) {
    const pulse = 6 + Math.sin(state.time * 5) * 2;
    ctx.strokeStyle = "#f2c94c";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(sx(state.target.x), sy(state.target.y), pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  const px = sx(state.player.x);
  const py = sy(state.player.y);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(px, py, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c2512f";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(state.player.angle) * 12, py + Math.sin(state.player.angle) * 12);
  ctx.stroke();
  ctx.restore();
  text(ctx, "KASEMEN VALE · M = map", mx + mw / 2, my + mh + 20, 14, "#f6dcb2", "center", "bold");
}

export function drawHUD(ctx, state) {
  const q = questAt(state.stage);
  // quest card: title, wrapped objective, route line, sunset bar
  const timed = q && q.timed && state.timerLeft != null;
  const cardH = timed ? 158 : 130;
  panel(ctx, 16, 16, 452, cardH, 0.8);
  text(ctx, q ? q.title : "Kasemen Vale · Free Wander", 34, 47, 20, "#ffe9a8", "left", "bold");
  // task pips, top-right of the card
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < state.stage ? "#8fd07a"
      : i === state.stage ? "#f2c94c" : "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(384 + i * 17, 40, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const objEnd = wrapText(ctx, objectiveText(state.stage, state), 34, 76, 416, 18, 23, "#f4ecd8");
  if (state.target) {
    const dist = Math.round(Math.hypot(state.target.x - state.player.x, state.target.y - state.player.y) / 10);
    text(ctx, `Route: ${state.target.label} · ${dist} m`, 34, objEnd + 27, 16, "#bcd8c8", "left", "italic");
  }
  if (timed) {
    const left = Math.max(0, state.timerLeft);
    const mm = Math.floor(left / 60);
    const ss = String(Math.floor(left % 60)).padStart(2, "0");
    const urgent = left < 45;
    text(ctx, `Sunset in ${mm}:${ss}`, 450, objEnd + 27, 18,
      urgent ? "#ff9a7a" : "#ffd98a", "right", "bold");
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    rr(ctx, 34, 16 + cardH - 24, 416, 9, 4);
    ctx.fill();
    ctx.fillStyle = urgent ? "#e86a4a" : "#f2c94c";
    rr(ctx, 34, 16 + cardH - 24, 416 * Math.max(0, left / q.timed), 9, 4);
    ctx.fill();
  }
  drawMinimap(ctx, state);

  // bottom-left: controls / prompt
  panel(ctx, 16, VIEW_H - 66, 560, 50, 0.72);
  const prompt = state.prompt || "WASD walk · Shift run · E talk / ride · M map · P pause · N mute";
  text(ctx, prompt, 32, VIEW_H - 35, 17, state.prompt ? "#ffe9a8" : "#e8e0cc", "left", state.prompt ? "bold" : "");

  // bottom-right: purse, shells, stamina or speed, clock
  panel(ctx, VIEW_W - 316, VIEW_H - 66, 300, 50, 0.72);
  ctx.fillStyle = "#f2c94c";
  ctx.beginPath();
  ctx.arc(VIEW_W - 292, VIEW_H - 41, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${state.coins}`, VIEW_W - 276, VIEW_H - 34, 20, "#fff3d0", "left", "bold");
  ctx.fillStyle = "#f4c8c0";
  ctx.beginPath();
  ctx.arc(VIEW_W - 222, VIEW_H - 41, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${state.shellsHeld}`, VIEW_W - 207, VIEW_H - 34, 20, "#fff3d0", "left", "bold");
  if (state.player.riding) {
    const kmh = Math.round(Math.abs(state.player.speed) / 6);
    text(ctx, `${kmh} km/h`, VIEW_W - 150, VIEW_H - 34, 20, "#bcd8ff", "left", "bold");
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    rr(ctx, VIEW_W - 158, VIEW_H - 50, 74, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.player.stamina > 0.25 ? "#8fd07a" : "#e86a4a";
    rr(ctx, VIEW_W - 158, VIEW_H - 50, 74 * state.player.stamina, 10, 5);
    ctx.fill();
    text(ctx, "run", VIEW_W - 158, VIEW_H - 26, 12, "#cfe0cc");
  }
  // sun clock
  const sunX = VIEW_W - 52;
  const sunY = VIEW_H - 41;
  ctx.strokeStyle = "rgba(246,220,170,0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sunX, sunY + 8, 17, Math.PI, 0);
  ctx.stroke();
  const sa = Math.PI + state.dayT * Math.PI;
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(sunX + Math.cos(sa) * 17, sunY + 8 + Math.sin(sa) * 17, 5.4, 0, Math.PI * 2);
  ctx.fill();

  if (state.toast && state.toast.until > state.time) {
    const w = 520;
    panel(ctx, VIEW_W / 2 - w / 2, 128, w, 46, 0.85);
    text(ctx, state.toast.msg, VIEW_W / 2, 158, 20, "#ffe9a8", "center", "bold");
  }
}

function wrapText(ctx, str, x, y, maxW, size, lineH, color) {
  ctx.save();
  ctx.font = `${size}px ${FONT}`;
  const words = str.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, cy, size, color);
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, cy, size, color);
  ctx.restore();
  return cy;
}

// ---------- full map ----------

export function drawMap(ctx, state) {
  ctx.fillStyle = "rgba(18,26,32,0.72)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const mx = 90;
  const my = 46;
  const mw = VIEW_W - 180;
  const mh = VIEW_H - 92;
  // parchment
  ctx.fillStyle = "#f0e2c0";
  rr(ctx, mx, my, mw, mh, 16);
  ctx.fill();
  ctx.strokeStyle = "#8a6a44";
  ctx.lineWidth = 3;
  ctx.stroke();
  const sx = (x) => mx + 26 + (x / WORLD_W) * (mw - 52);
  const sy = (y) => my + 52 + (y / WORLD_H) * (mh - 92);
  ctx.save();
  rr(ctx, mx + 14, my + 40, mw - 28, mh - 80, 10);
  ctx.clip();
  ctx.fillStyle = "#9dbb78";
  ctx.fillRect(mx, my, mw, mh);
  // sea
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 90) {
    const x = sx(shoreX(wy) + 150);
    if (wy === 0) ctx.moveTo(x, sy(wy)); else ctx.lineTo(x, sy(wy));
  }
  ctx.lineTo(mx, my + mh);
  ctx.lineTo(mx, my);
  ctx.closePath();
  ctx.fillStyle = "#ecd9a8";
  ctx.fill();
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 90) {
    const x = sx(shoreX(wy));
    if (wy === 0) ctx.moveTo(x, sy(wy)); else ctx.lineTo(x, sy(wy));
  }
  ctx.lineTo(mx, my + mh);
  ctx.lineTo(mx, my);
  ctx.closePath();
  ctx.fillStyle = "#5da3b8";
  ctx.fill();
  // hill + salt + mangrove blobs
  ctx.fillStyle = "#b7c87e";
  ctx.beginPath();
  ctx.ellipse(sx(3020), sy(520), 120, 78, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9f0ea";
  rr(ctx, sx(2450), sy(2050), sx(3150) - sx(2450), sy(2480) - sy(2050), 8);
  ctx.fill();
  ctx.fillStyle = "rgba(62,125,78,0.65)";
  ctx.beginPath();
  ctx.ellipse(sx(620), sy(2320), 78, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  // river
  ctx.strokeStyle = "#5da3b8";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let wx = 300; wx <= WORLD_W; wx += 120) {
    if (wx === 300) ctx.moveTo(sx(wx), sy(riverCenterY(wx)));
    else ctx.lineTo(sx(wx), sy(riverCenterY(wx)));
  }
  ctx.stroke();
  // roads
  ctx.strokeStyle = "#e4d2a2";
  ctx.lineWidth = 7;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(150,118,70,0.55)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 6]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // planned route
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = "#c2512f";
    ctx.lineWidth = 4.4;
    ctx.setLineDash([11, 8]);
    ctx.beginPath();
    state.route.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // motorbikes
  for (const bike of state.bikes) {
    ctx.fillStyle = bike.color;
    ctx.beginPath();
    ctx.arc(sx(bike.x), sy(bike.y), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff8e8";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // landmarks with names
  for (const l of LANDMARKS) {
    const x = sx(l.x);
    const y = sy(l.y);
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5a3d24";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.font = `bold 17px ${FONT}`;
    const w = ctx.measureText(l.name).width + 18;
    const lx = Math.max(mx + 24, Math.min(mx + mw - w - 24, x - w / 2));
    ctx.fillStyle = "rgba(250,242,220,0.94)";
    rr(ctx, lx, y - 36, w, 25, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(122,92,54,0.6)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, l.name, lx + w / 2, y - 18, 17, "#4c3520", "center", "bold");
  }
  // target + player
  if (state.target) {
    const pulse = 15 + Math.sin(state.time * 5) * 4;
    ctx.strokeStyle = "#c2512f";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(sx(state.target.x), sy(state.target.y), pulse, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, "TASK", sx(state.target.x), sy(state.target.y) + 34, 15, "#c2512f", "center", "bold");
  }
  const px = sx(state.player.x);
  const py = sy(state.player.y);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(px, py, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c2512f";
  ctx.lineWidth = 3.4;
  ctx.stroke();
  text(ctx, "YOU", px, py - 16, 15, "#c2512f", "center", "bold");

  text(ctx, "Map of Kasemen Vale", mx + 30, my + 34, 27, "#4c3520", "left", "bold");
  const q = questAt(state.stage);
  text(ctx, q ? `${q.title} — ${objectiveText(state.stage, state)}` : "All tasks complete",
    mx + mw - 30, my + 34, 17, "#6b4a2f", "right", "italic");
  text(ctx, "Dashed red line = your route · coloured dots = motorbikes · M or Esc closes",
    mx + mw / 2, my + mh - 14, 16, "#6b4a2f", "center");
}

// ---------- dialog / title / pause / end ----------

export function drawDialog(ctx, state) {
  const d = state.dialog;
  if (!d) return;
  const line = d.lines[d.index];
  if (!line) return;
  const [speaker, words] = line;
  const x = 150;
  const y = VIEW_H - 196;
  const w = VIEW_W - 300;
  const h = 128;
  panel(ctx, x, y, w, h, 0.9);
  ctx.fillStyle = "#f2c94c";
  ctx.font = `bold 21px ${FONT}`;
  rr(ctx, x + 22, y - 17, ctx.measureText(speaker).width + 44, 34, 9);
  ctx.fill();
  text(ctx, speaker, x + 40, y + 6, 21, "#4c3520", "left", "bold");
  wrapText(ctx, words, x + 36, y + 52, w - 72, 23, 30, "#f8f1de");
  const blink = Math.sin(state.time * 5) > -0.2;
  if (blink) {
    text(ctx, d.index + 1 < d.lines.length ? "E / click ▸" : "E / click ✓",
      x + w - 36, y + h - 18, 17, "#ffe9a8", "right", "bold");
  }
}

export function drawTitle(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "rgba(24,36,48,0.42)");
  grad.addColorStop(0.62, "rgba(24,36,48,0.1)");
  grad.addColorStop(1, "rgba(24,36,48,0.5)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 48, 54, 548, 392, 0.78);
  text(ctx, "KASEMEN VALE", 84, 138, 52, "#ffe9a8", "left", "bold");
  text(ctx, "Kurir Senja Pesisir — the Sunset Courier", 86, 176, 21, "#f4d9a8", "left", "italic");
  const lines = [
    "An open coastal vale to cross on foot or by motorbike:",
    "lighthouse, harbour, fish market, fishing village,",
    "mangrove forest, river bridge, sunset hill, salt ponds.",
    "",
    "Finish five delivery tasks before the sun touches the sea.",
    "Follow the dashed route on your map — or wander first.",
  ];
  lines.forEach((l, i) => text(ctx, l, 86, 222 + i * 28, 19, "#f8f1de"));
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(194,81,47,${pulse})`;
  rr(ctx, 84, 512, 330, 54, 12);
  ctx.fill();
  text(ctx, "▶  Press ENTER or click to start", 100, 547, 21, "#fff6dd", "left", "bold");
  panel(ctx, 48, 592, 760, 92, 0.72);
  text(ctx, "WASD / arrows — walk      Shift — run      E — talk · ride motorbike", 84, 628, 19, "#e8e0cc");
  text(ctx, "M — full map      P — pause      N — mute      R — restart      Hold mouse — walk to pointer", 84, 658, 19, "#e8e0cc");
}

export function drawPause(ctx, state) {
  ctx.fillStyle = "rgba(18,26,32,0.6)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 270, VIEW_H / 2 - 150, 540, 300, 0.9);
  text(ctx, "Paused", VIEW_W / 2, VIEW_H / 2 - 84, 42, "#ffe9a8", "center", "bold");
  const q = questAt(state.stage);
  text(ctx, q ? q.title : "All tasks complete", VIEW_W / 2, VIEW_H / 2 - 40, 21, "#f4d9a8", "center", "bold");
  wrapText(ctx, objectiveText(state.stage, state), VIEW_W / 2 - 220, VIEW_H / 2 - 6, 440, 19, 25, "#f8f1de");
  text(ctx, `Coins ${state.coins} · Shells ${state.shellsHeld} · Tasks ${Math.min(state.stage, 5)} / 5`,
    VIEW_W / 2, VIEW_H / 2 + 58, 20, "#bcd8c8", "center");
  text(ctx, "P / Esc resume · R restart · M map", VIEW_W / 2, VIEW_H / 2 + 104, 18, "#e8e0cc", "center");
}

export function drawEnd(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, "rgba(64,36,52,0.45)");
  grad.addColorStop(1, "rgba(24,26,40,0.72)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 108, 660, 470, 0.88);
  text(ctx, "☀  Delivered Before Sunset  ☀", VIEW_W / 2, 188, 40, "#ffe9a8", "center", "bold");
  text(ctx, "The lighthouse lamp turns over Kasemen Vale,", VIEW_W / 2, 232, 21, "#f8f1de", "center");
  text(ctx, "and every parcel is home.", VIEW_W / 2, 262, 21, "#f8f1de", "center");
  const mm = Math.floor(state.elapsed / 60);
  const ss = String(Math.floor(state.elapsed % 60)).padStart(2, "0");
  const rows = [
    ["Delivery tasks", "5 / 5"],
    ["Time on the road", `${mm}:${ss}`],
    ["Coins gathered", `${state.coins}`],
    ["Shells carried", `${state.shellsHeld}`],
    ["Distance travelled", `${(state.distance / 1000).toFixed(1)} km`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 322 + i * 42;
    text(ctx, k, VIEW_W / 2 - 210, y, 21, "#e8e0cc");
    text(ctx, v, VIEW_W / 2 + 210, y, 21, "#ffe9a8", "right", "bold");
  });
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(194,81,47,${pulse})`;
  rr(ctx, VIEW_W / 2 - 190, 496, 380, 54, 12);
  ctx.fill();
  text(ctx, "▶  ENTER / click — ride again", VIEW_W / 2, 531, 21, "#fff6dd", "center", "bold");
}

export function drawTimeout(ctx, state) {
  ctx.fillStyle = "rgba(24,26,40,0.62)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 320, 170, 640, 340, 0.9);
  text(ctx, "The Sun Touched the Sea", VIEW_W / 2, 252, 38, "#ffb98a", "center", "bold");
  wrapText(ctx, "Darto lights the lamp anyway, and Rahma's letter will keep until morning. A courier learns the roads by riding them twice.",
    VIEW_W / 2 - 250, 300, 500, 21, 30, "#f8f1de");
  text(ctx, `Tasks finished: ${Math.min(state.stage, 5)} / 5 · Coins ${state.coins}`,
    VIEW_W / 2, 420, 20, "#bcd8c8", "center");
  ctx.fillStyle = "rgba(194,81,47,0.92)";
  rr(ctx, VIEW_W / 2 - 190, 446, 380, 52, 12);
  ctx.fill();
  text(ctx, "▶  ENTER / click — try the day again", VIEW_W / 2, 480, 20, "#fff6dd", "center", "bold");
}
