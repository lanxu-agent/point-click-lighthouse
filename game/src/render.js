// Drawing only: the night's state in, pixels out. The 1280x720 playfield is
// scaled to fit the window and centred, the margin filled with the backdrop
// colour. Every scene is painted from code — gradients, shapes and light —
// so the game ships no image files at all.
import { FIELD, PALETTE, FONT, UI_FONT, DIALOGUE_BOX, INVENTORY_BAR, BEST_KEY, LINES, OBJECTIVES } from './config.js';
import { LAYOUT, ITEMS, objectiveFor } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ENDING = 'ending';

/** Deterministic specks of sky: the same index always lands in the same place. */
function starAt(i) {
  return {
    x: (i * 197.31 + 53) % 1280,
    y: (i * 89.77 + 31) % 300,
    r: 0.6 + ((i * 37) % 10) / 10,
    tw: ((i * 13) % 100) / 100,
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * ratio);
    const h = Math.round(window.innerHeight * ratio);
    canvas.width = w;
    canvas.height = h;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align = 'left', font = FONT) {
    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function wrapLines(value, maxWidth, size, font = FONT) {
    ctx.font = `${size}px ${font}`;
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function panel(x, y, w, h, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function skyGradient(top, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }

  function drawStars(t) {
    for (let i = 0; i < 70; i += 1) {
      const s = starAt(i);
      const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw * 6.28));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon() {
    const g = ctx.createRadialGradient(1120, 90, 8, 1120, 90, 90);
    g.addColorStop(0, 'rgba(240, 236, 210, 0.9)');
    g.addColorStop(0.25, 'rgba(240, 236, 210, 0.28)');
    g.addColorStop(1, 'rgba(240, 236, 210, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(1020, 0, 200, 190);
    ctx.fillStyle = '#efe9cf';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#d9d2b2';
    ctx.beginPath();
    ctx.arc(1108, 82, 7, 0, 6.2832);
    ctx.arc(1132, 100, 5, 0, 6.2832);
    ctx.fill();
  }

  function drawSea(t, top, horizonY, bottomY) {
    const g = ctx.createLinearGradient(0, top, 0, bottomY);
    g.addColorStop(0, PALETTE.sea);
    g.addColorStop(1, '#0d1526');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, FIELD.width, bottomY - top);
    ctx.strokeStyle = PALETTE.seaLine;
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      const y = top + 16 + i * ((bottomY - top - 30) / 7);
      ctx.globalAlpha = 0.5 - i * 0.05;
      ctx.beginPath();
      for (let x = 0; x <= 1280; x += 32) {
        const yy = y + Math.sin(x * 0.02 + t * 0.8 + i * 1.7) * 2.5;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(t, rect) {
    const bob = Math.sin(t * 0.9) * 3;
    const x = rect.x;
    const y = rect.y + bob;
    ctx.fillStyle = '#0a0f1e';
    ctx.beginPath();
    ctx.moveTo(x, y + 34);
    ctx.lineTo(x + 22, y + 52);
    ctx.lineTo(x + rect.w - 22, y + 52);
    ctx.lineTo(x + rect.w, y + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + rect.w * 0.42, y - 6, 5, 42);
    ctx.fillRect(x + rect.w * 0.62, y + 2, 4, 34);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(x + rect.w * 0.5, y + 26, 3, 0, 6.2832);
    ctx.arc(x + rect.w * 0.3, y + 30, 2, 0, 6.2832);
    ctx.arc(x + rect.w * 0.72, y + 30, 2, 0, 6.2832);
    ctx.fill();
  }

  function drawRain(game) {
    ctx.strokeStyle = 'rgba(170, 190, 220, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of game.rain) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.len);
    }
    ctx.stroke();
  }

  function drawCottage(game) {
    const t = game.elapsed;
    // walls and roof
    ctx.fillStyle = PALETTE.cottageWall;
    ctx.fillRect(60, 300, 270, 300);
    ctx.fillStyle = PALETTE.cottageRoof;
    ctx.beginPath();
    ctx.moveTo(40, 306);
    ctx.lineTo(195, 210);
    ctx.lineTo(350, 306);
    ctx.closePath();
    ctx.fill();
    // chimney with a wisp of smoke
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(288, 216, 26, 70);
    ctx.strokeStyle = 'rgba(200, 205, 215, 0.25)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(301, 210);
    ctx.quadraticCurveTo(316, 170 + Math.sin(t) * 4, 300, 140);
    ctx.stroke();
    // warm window
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(258, 356, 58, 66);
    ctx.fillStyle = '#ffca55';
    ctx.globalAlpha = 0.85 + 0.1 * Math.sin(t * 2.3);
    ctx.fillRect(264, 362, 46, 54);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 3;
    ctx.strokeRect(258, 356, 58, 66);
    ctx.beginPath();
    ctx.moveTo(287, 362);
    ctx.lineTo(287, 416);
    ctx.moveTo(264, 389);
    ctx.lineTo(310, 389);
    ctx.stroke();
    // door
    const d = LAYOUT.porch.cottageDoor;
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = '#2c1e12';
    ctx.lineWidth = 3;
    ctx.strokeRect(d.x, d.y, d.w, d.h);
    ctx.beginPath();
    ctx.moveTo(d.x + d.w / 2, d.y);
    ctx.lineTo(d.x + d.w / 2, d.y + d.h);
    ctx.stroke();
    ctx.fillStyle = '#e8b34b';
    ctx.beginPath();
    ctx.arc(d.x + d.w - 16, d.y + d.h / 2, 5, 0, 6.2832);
    ctx.fill();
  }

  function drawNoticeBoard() {
    const b = LAYOUT.porch.noticeBoard;
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(b.x + b.w / 2 - 6, b.y + 60, 12, 80);
    ctx.fillStyle = '#6b5233';
    ctx.fillRect(b.x, b.y, b.w, 66);
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, 66);
    ctx.fillStyle = '#efe6c8';
    ctx.fillRect(b.x + 10, b.y + 10, b.w - 20, 46);
    text('NOTICE', b.x + b.w / 2, b.y + 30, 13, '#2c2118', 'center', UI_FONT);
    text('keep clear', b.x + b.w / 2, b.y + 48, 10, '#5a4a34', 'center', UI_FONT);
  }

  function drawCat(game) {
    const c = LAYOUT.porch.cat;
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h - 8;
    const breathe = Math.sin(game.elapsed * 1.4) * 1.5;
    ctx.fillStyle = '#1a1a22';
    // tail
    ctx.strokeStyle = '#1a1a22';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 6);
    ctx.quadraticCurveTo(cx - 62, cy - 26, cx - 44, cy - 48 + breathe);
    ctx.stroke();
    // body
    ctx.beginPath();
    ctx.ellipse(cx, cy - 22, 34, 24 + breathe, 0, 0, 6.2832);
    ctx.fill();
    // head + ears
    ctx.beginPath();
    ctx.arc(cx + 26, cy - 48, 17, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 58);
    ctx.lineTo(cx + 18, cy - 74);
    ctx.lineTo(cx + 26, cy - 60);
    ctx.moveTo(cx + 30, cy - 62);
    ctx.lineTo(cx + 38, cy - 74);
    ctx.lineTo(cx + 40, cy - 58);
    ctx.fill();
    // eyes
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(cx + 30, cy - 50, 2.6, 0, 6.2832);
    ctx.arc(cx + 38, cy - 50, 2.6, 0, 6.2832);
    ctx.fill();
  }

  function drawTower(game) {
    const t = game.elapsed;
    // tower body, tapering upward
    ctx.fillStyle = PALETTE.towerStone;
    ctx.beginPath();
    ctx.moveTo(978, 620);
    ctx.lineTo(1012, 150);
    ctx.lineTo(1148, 150);
    ctx.lineTo(1182, 620);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.moveTo(1080, 150);
    ctx.lineTo(1148, 150);
    ctx.lineTo(1182, 620);
    ctx.lineTo(1110, 620);
    ctx.closePath();
    ctx.fill();
    // stone courses
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let y = 200; y < 620; y += 52) {
      ctx.beginPath();
      ctx.moveTo(986 + (620 - y) * 0.08, y);
      ctx.lineTo(1174 - (620 - y) * 0.08, y);
      ctx.stroke();
    }
    // gallery + lamp room (dark while the lamp is out)
    ctx.fillStyle = PALETTE.towerTrim;
    ctx.fillRect(1000, 128, 160, 26);
    ctx.fillStyle = game.flags.lampLit ? PALETTE.lampGlass : '#232a3d';
    ctx.fillRect(1018, 84, 124, 46);
    ctx.strokeStyle = PALETTE.towerTrim;
    ctx.lineWidth = 4;
    ctx.strokeRect(1018, 84, 124, 46);
    ctx.beginPath();
    ctx.moveTo(1018, 107);
    ctx.lineTo(1142, 107);
    ctx.moveTo(1059, 84);
    ctx.lineTo(1059, 130);
    ctx.moveTo(1101, 84);
    ctx.lineTo(1101, 130);
    ctx.stroke();
    ctx.fillStyle = PALETTE.towerTrim;
    ctx.beginPath();
    ctx.moveTo(1006, 84);
    ctx.lineTo(1080, 52);
    ctx.lineTo(1154, 84);
    ctx.closePath();
    ctx.fill();
    if (game.flags.lampLit) {
      const flick = 0.75 + 0.2 * Math.sin(t * 3.1) + 0.05 * Math.sin(t * 7.7);
      const g = ctx.createRadialGradient(1080, 107, 4, 1080, 107, 120);
      g.addColorStop(0, `rgba(255, 202, 85, ${0.55 * flick})`);
      g.addColorStop(1, 'rgba(255, 202, 85, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(960, 0, 240, 230);
    }
    // door
    const d = LAYOUT.porch.lighthouseDoor;
    ctx.fillStyle = game.flags.doorUnlocked ? '#3d2c1c' : '#33241a';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = '#1c130c';
    ctx.lineWidth = 3;
    ctx.strokeRect(d.x, d.y, d.w, d.h);
    ctx.beginPath();
    ctx.arc(d.x + d.w / 2, d.y + 22, 26, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8b34b';
    ctx.beginPath();
    ctx.arc(d.x + 16, d.y + d.h / 2, 5, 0, 6.2832);
    ctx.fill();
    if (!game.flags.doorUnlocked) {
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(d.x + d.w / 2 - 4, d.y + d.h / 2 - 4, 8, 12);
    }
  }

  function drawGull(game) {
    const x = game.gullX;
    const y = 150 + Math.sin(game.elapsed * 0.8) * 12;
    const flap = Math.sin(game.elapsed * 9) * 6;
    ctx.strokeStyle = '#dfe6ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 14, y - flap);
    ctx.quadraticCurveTo(x, y + 4, x + 14, y - flap);
    ctx.stroke();
  }

  function drawPorch(game) {
    const t = game.elapsed;
    ctx.fillStyle = skyGradient(PALETTE.skyNight, '#1c2440');
    ctx.fillRect(0, 0, FIELD.width, 420);
    drawStars(t);
    drawMoon();
    drawSea(t, 380, 560, 560);
    drawShip(t, LAYOUT.porch.boat);
    // ground
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, 560, FIELD.width, 96);
    ctx.fillStyle = '#232d1f';
    ctx.fillRect(0, 560, FIELD.width, 6);
    // path between cottage and tower
    ctx.fillStyle = '#2e2a22';
    ctx.beginPath();
    ctx.moveTo(300, 656);
    ctx.lineTo(420, 600);
    ctx.lineTo(1000, 600);
    ctx.lineTo(1080, 656);
    ctx.closePath();
    ctx.fill();
    drawCottage(game);
    drawNoticeBoard();
    drawTower(game);
    drawCat(game);
    drawGull(game);
    drawRain(game);
  }

  function drawCottageInterior(game) {
    const t = game.elapsed;
    ctx.fillStyle = '#2b2018';
    ctx.fillRect(0, 0, FIELD.width, 520);
    ctx.fillStyle = '#33261b';
    ctx.fillRect(0, 0, FIELD.width, 520);
    // floor
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(0, 520, FIELD.width, 136);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let y = 548; y < 656; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    // rug
    ctx.fillStyle = '#5d2f2a';
    ctx.beginPath();
    ctx.ellipse(640, 600, 220, 34, 0, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = '#7a4038';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(640, 600, 190, 26, 0, 0, 6.2832);
    ctx.stroke();
    // desk + drawer
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(120, 380, 300, 18);
    ctx.fillRect(132, 398, 14, 122);
    ctx.fillRect(394, 398, 14, 122);
    const dr = LAYOUT.cottage.drawer;
    ctx.fillStyle = '#6b4c2f';
    ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.strokeRect(dr.x, dr.y, dr.w, dr.h);
    ctx.fillStyle = '#e8b34b';
    ctx.beginPath();
    ctx.arc(dr.x + dr.w / 2, dr.y + dr.h / 2, 6, 0, 6.2832);
    ctx.fill();
    // candle on the desk, flickering
    const flick = 0.8 + 0.2 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    ctx.fillStyle = '#efe6c8';
    ctx.fillRect(356, 348, 10, 32);
    const cg = ctx.createRadialGradient(361, 342, 2, 361, 342, 34);
    cg.addColorStop(0, `rgba(255, 190, 80, ${0.5 * flick})`);
    cg.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(327, 308, 68, 68);
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.ellipse(361, 340, 4, 8 + flick * 2, 0, 0, 6.2832);
    ctx.fill();
    // shelf with jars and the oil can
    const sh = LAYOUT.cottage.shelf;
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(sh.x - 8, sh.y + sh.h - 10, sh.w + 16, 10);
    ctx.fillRect(sh.x - 8, sh.y + 22, sh.w + 16, 8);
    ctx.fillStyle = '#7a6a55';
    ctx.fillRect(sh.x + 12, sh.y + 34, 34, 44);
    ctx.fillRect(sh.x + 58, sh.y + 40, 28, 38);
    ctx.fillStyle = '#8a7a62';
    ctx.fillRect(sh.x + 96, sh.y + 30, 40, 48);
    if (!game.flags.hasOil) {
      // the oil can, red with a spout
      ctx.fillStyle = '#a33327';
      ctx.fillRect(sh.x + 160, sh.y + 28, 52, 50);
      ctx.beginPath();
      ctx.moveTo(sh.x + 212, sh.y + 36);
      ctx.lineTo(sh.x + 228, sh.y + 18);
      ctx.lineTo(sh.x + 228, sh.y + 30);
      ctx.lineTo(sh.x + 212, sh.y + 48);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(sh.x + 176, sh.y + 16, 20, 12);
    }
    // mantel + fireplace
    ctx.fillStyle = '#6b5a48';
    ctx.fillRect(560, 300, 200, 20);
    ctx.fillStyle = '#4a3a2c';
    ctx.fillRect(572, 320, 176, 100);
    ctx.fillStyle = '#171008';
    ctx.fillRect(596, 420, 128, 140);
    ctx.fillStyle = '#2c2118';
    ctx.beginPath();
    ctx.ellipse(660, 548, 52, 12, 0, 0, 6.2832);
    ctx.fill();
    if (!game.flags.hasMatches) {
      ctx.fillStyle = '#b03030';
      ctx.fillRect(612, 284, 34, 18);
      ctx.fillStyle = '#efe6c8';
      ctx.fillRect(616, 288, 26, 10);
    }
    // portrait of the old keeper
    const p = LAYOUT.cottage.portrait;
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12);
    ctx.fillStyle = '#2c3444';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#d8cbb2';
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 44, 20, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.moveTo(p.x + 14, p.y + 124);
    ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 66, p.x + p.w - 14, p.y + 124);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8d8578';
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + 40, 21, Math.PI, 0);
    ctx.fill();
    // door out, light leaking through
    const d = LAYOUT.cottage.doorOut;
    ctx.fillStyle = '#3d2c1c';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 3;
    ctx.strokeRect(d.x, d.y, d.w, d.h);
    ctx.fillStyle = 'rgba(255, 202, 85, 0.5)';
    ctx.fillRect(d.x + 4, d.y + 4, 3, d.h - 8);
    ctx.fillStyle = '#e8b34b';
    ctx.beginPath();
    ctx.arc(d.x + 18, d.y + d.h / 2, 5, 0, 6.2832);
    ctx.fill();
  }

  function drawPrism(game, rect, prism) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const aligned = prism.angle === prism.target;
    const lit = game.flags.lampLit;
    if (lit) {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 90);
      g.addColorStop(0, aligned ? 'rgba(255, 210, 110, 0.5)' : 'rgba(255, 210, 110, 0.16)');
      g.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 90, cy - 90, 180, 180);
    }
    // diamond body
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((prism.angle * Math.PI) / 180);
    ctx.fillStyle = aligned && lit ? '#ffe9a8' : '#9fb4d8';
    ctx.strokeStyle = '#5d6a86';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(-26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the bright facet: a line from the centre to the edge it faces
    ctx.strokeStyle = aligned && lit ? '#ffca55' : '#e8eefc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    ctx.restore();
    // small etched mark above the prism showing where "up" is
    ctx.fillStyle = 'rgba(232, 179, 75, 0.8)';
    ctx.beginPath();
    ctx.moveTo(cx, rect.y - 8);
    ctx.lineTo(cx - 5, rect.y - 16);
    ctx.lineTo(cx + 5, rect.y - 16);
    ctx.closePath();
    ctx.fill();
  }

  function drawLampRoom(game) {
    const t = game.elapsed;
    const dawn = game.flags.won;
    ctx.fillStyle = '#241d18';
    ctx.fillRect(0, 0, FIELD.width, 560);
    // floor
    ctx.fillStyle = '#3a2e24';
    ctx.fillRect(0, 560, FIELD.width, 96);
    // the great arched window
    const w = LAYOUT.lamp.window;
    ctx.fillStyle = dawn ? skyGradient(PALETTE.skyDawn, '#7a6a8a') : skyGradient(PALETTE.skyNight, '#1c2440');
    ctx.fillRect(w.x, w.y, w.w, w.h);
    if (dawn) {
      const g = ctx.createRadialGradient(w.x + w.w / 2, w.y + w.h - 40, 10, w.x + w.w / 2, w.y + w.h - 40, 260);
      g.addColorStop(0, 'rgba(255, 214, 140, 0.8)');
      g.addColorStop(1, 'rgba(255, 214, 140, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(w.x, w.y, w.w, w.h);
    } else {
      drawStars(t);
      drawSea(t, w.y + 210, w.y + 250, w.y + w.h);
      drawShip(t, { x: w.x + 90, y: w.y + 210, w: 220, h: 60 });
      // Rain only where the glass is: it falls outside, not in the room.
      ctx.save();
      ctx.beginPath();
      ctx.rect(w.x, w.y, w.w, w.h);
      ctx.clip();
      drawRain(game);
      ctx.restore();
    }
    ctx.strokeStyle = '#171008';
    ctx.lineWidth = 10;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
    ctx.beginPath();
    ctx.moveTo(w.x + w.w / 2, w.y);
    ctx.lineTo(w.x + w.w / 2, w.y + w.h);
    ctx.moveTo(w.x, w.y + w.h / 2);
    ctx.lineTo(w.x + w.w, w.y + w.h / 2);
    ctx.stroke();
    // stairs arch, bottom left
    const s = LAYOUT.lamp.stairs;
    ctx.fillStyle = '#120c08';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + s.h);
    ctx.lineTo(s.x, s.y + 40);
    ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 20, s.x + s.w, s.y + 40);
    ctx.lineTo(s.x + s.w, s.y + s.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3a2c';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = '#241a12';
      ctx.fillRect(s.x + 12, s.y + s.h - 18 - i * 18, s.w - 24, 10);
    }
    // prisms above the lamp
    drawPrism(game, LAYOUT.lamp.prismLeft, game.prisms[0]);
    drawPrism(game, LAYOUT.lamp.prismMid, game.prisms[1]);
    drawPrism(game, LAYOUT.lamp.prismRight, game.prisms[2]);
    // the great lamp: pedestal, housing, glass, flame
    const lamp = LAYOUT.lamp.lamp;
    ctx.fillStyle = '#6b5a34';
    ctx.fillRect(lamp.x + 34, lamp.y + lamp.h - 16, 100, 100);
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(lamp.x + 20, lamp.y + lamp.h - 30, 128, 16);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(lamp.x + 8, lamp.y + 30, 152, 110);
    const glass = ctx.createLinearGradient(lamp.x, lamp.y, lamp.x, lamp.y + 140);
    if (game.flags.lampLit) {
      glass.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
      glass.addColorStop(1, 'rgba(255, 170, 60, 0.9)');
    } else {
      glass.addColorStop(0, 'rgba(120, 140, 170, 0.35)');
      glass.addColorStop(1, 'rgba(70, 90, 120, 0.3)');
    }
    ctx.fillStyle = glass;
    ctx.fillRect(lamp.x + 18, lamp.y + 38, 132, 96);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    ctx.strokeRect(lamp.x + 18, lamp.y + 38, 132, 96);
    if (game.flags.lampLit) {
      const flick = 0.85 + 0.12 * Math.sin(t * 4.2) + 0.05 * Math.sin(t * 9.1);
      const g = ctx.createRadialGradient(640, 380, 6, 640, 380, 200);
      g.addColorStop(0, `rgba(255, 200, 90, ${0.5 * flick})`);
      g.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(440, 180, 400, 400);
      ctx.fillStyle = '#ffb52e';
      ctx.beginPath();
      ctx.ellipse(640, 392, 14, 26 * flick, 0, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.ellipse(640, 398, 7, 14 * flick, 0, 0, 6.2832);
      ctx.fill();
    }
    // reservoir with its oil level
    const r = LAYOUT.lamp.reservoir;
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (game.flags.oilPoured) {
      ctx.fillStyle = '#3a2a12';
      ctx.fillRect(r.x + 4, r.y + 16, r.w - 8, r.h - 20);
      ctx.fillStyle = '#6b4c1f';
      ctx.fillRect(r.x + 4, r.y + 16, r.w - 8, 4);
    } else {
      text('EMPTY', r.x + r.w / 2, r.y + r.h / 2 + 4, 11, '#8b93a3', 'center', UI_FONT);
    }
    // the beam, once the prisms agree
    if (game.flags.won) {
      const sweep = Math.sin(t * 0.5) * 0.9;
      ctx.save();
      ctx.translate(640, 380);
      ctx.rotate(sweep);
      const beam = ctx.createLinearGradient(0, 0, 640, 0);
      beam.addColorStop(0, 'rgba(255, 230, 160, 0.75)');
      beam.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(640, -130);
      ctx.lineTo(640, 130);
      ctx.lineTo(0, 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawInventory(game) {
    const bar = INVENTORY_BAR;
    ctx.fillStyle = '#0d1322';
    ctx.fillRect(0, bar.y, FIELD.width, bar.height);
    ctx.fillStyle = '#1c2740';
    ctx.fillRect(0, bar.y, FIELD.width, 2);
    text('PACK', 24, bar.y + 40, 13, PALETTE.muted, 'left', UI_FONT);
    let x = 96;
    for (const item of game.inventory) {
      const selected = game.selected === item;
      ctx.fillStyle = selected ? '#3a2f16' : '#182238';
      ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, bar.y + 10, 150, 44, 8);
      ctx.fill();
      ctx.stroke();
      drawItemIcon(item, x + 24, bar.y + 32);
      text(ITEMS[item].name, x + 46, bar.y + 37, 15, selected ? '#ffe9a8' : PALETTE.text);
      x += 162;
    }
    if (game.inventory.length === 0) {
      text('Nothing yet — click things to pick them up.', 96, bar.y + 40, 14, PALETTE.muted);
    }
    // scene name, right side
    const names = { porch: 'The Porch · Gull Rock', cottage: 'The Cottage', lamp: 'The Lamp Room' };
    text(names[game.scene], FIELD.width - 24, bar.y + 40, 13, PALETTE.muted, 'right', UI_FONT);
  }

  function drawItemIcon(item, cx, cy) {
    if (item === 'key') {
      ctx.strokeStyle = '#e8b34b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx - 6, cy, 7, 0, 6.2832);
      ctx.moveTo(cx + 1, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.moveTo(cx + 9, cy);
      ctx.lineTo(cx + 9, cy + 6);
      ctx.moveTo(cx + 14, cy);
      ctx.lineTo(cx + 14, cy + 6);
      ctx.stroke();
    } else if (item === 'oil') {
      ctx.fillStyle = '#a33327';
      ctx.fillRect(cx - 10, cy - 8, 20, 16);
      ctx.beginPath();
      ctx.moveTo(cx + 10, cy - 4);
      ctx.lineTo(cx + 17, cy - 10);
      ctx.lineTo(cx + 17, cy - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#d8cbb2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 6);
      ctx.lineTo(cx - 2, cy - 8);
      ctx.moveTo(cx + 2, cy + 6);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.stroke();
      ctx.fillStyle = '#b03030';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 9, 2.5, 0, 6.2832);
      ctx.arc(cx + 8, cy - 9, 2.5, 0, 6.2832);
      ctx.fill();
    }
  }

  function drawDialogue(game) {
    if (!game.dialogue) return;
    const b = DIALOGUE_BOX;
    panel(b.x, b.y, b.width, b.height, 'rgba(13, 19, 34, 0.92)');
    const lines = wrapLines(game.dialogue, b.width - 48, 19);
    lines.slice(0, 3).forEach((line, i) => {
      text(line, b.x + 24, b.y + 34 + i * 26, 19, PALETTE.text);
    });
  }

  function drawObjective(game) {
    const line = objectiveFor(game);
    ctx.font = `13px ${UI_FONT}`;
    const w = Math.min(900, ctx.measureText(line).width + 36);
    panel((FIELD.width - w) / 2, 10, w, 30, 'rgba(13, 19, 34, 0.85)');
    text(line, FIELD.width / 2, 30, 13, PALETTE.text, 'center', UI_FONT);
  }

  function drawHoverLabel(game) {
    if (!game.hover || game.screen !== 'play') return;
    ctx.font = `13px ${UI_FONT}`;
    const w = ctx.measureText(game.hover.label).width + 22;
    const x = Math.min(FIELD.width - w - 12, Math.max(12, game.hover.rect.x + game.hover.rect.w / 2 - w / 2));
    const y = Math.max(48, game.hover.rect.y - 30);
    panel(x, y, w, 24, 'rgba(13, 19, 34, 0.9)', PALETTE.accent);
    text(game.hover.label, x + w / 2, y + 17, 13, '#ffe9a8', 'center', UI_FONT);
    ctx.strokeStyle = 'rgba(232, 179, 75, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(game.hover.rect.x, game.hover.rect.y, game.hover.rect.w, game.hover.rect.h);
  }

  function drawTitle(game) {
    drawPorch(game);
    ctx.fillStyle = 'rgba(5, 8, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(LINES.title, FIELD.width / 2, 250, 92, '#ffe9a8', 'center');
    text(LINES.subtitle, FIELD.width / 2, 296, 22, PALETTE.text, 'center');
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(440, 330);
    ctx.lineTo(840, 330);
    ctx.stroke();
    text(LINES.howTo, FIELD.width / 2, 380, 17, '#cfd6e4', 'center');
    const pulse = 0.65 + 0.35 * Math.sin(game.elapsed * 2.4);
    ctx.globalAlpha = pulse;
    text(LINES.startPrompt, FIELD.width / 2, 470, 20, '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
    let best = 0;
    try {
      best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch { /* no storage; no best to show */ }
    if (best > 0) text(`Fewest clicks to dawn: ${best}`, FIELD.width / 2, 512, 14, PALETTE.muted, 'center', UI_FONT);
  }

  function drawEnding(game) {
    drawLampRoom(game);
    ctx.fillStyle = 'rgba(10, 12, 24, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(240, 150, 800, 290, 'rgba(13, 19, 34, 0.94)');
    text(LINES.endingTitle, FIELD.width / 2, 208, 54, '#ffe9a8', 'center');
    const lines = wrapLines(LINES.endingBody, 720, 20);
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, 258 + i * 30, 20, PALETTE.text, 'center');
    });
    const minutes = Math.floor((game.elapsed - game.startedAt) / 60);
    const seconds = Math.floor((game.elapsed - game.startedAt) % 60);
    const stats = `Solved in ${game.clicks} clicks · ${minutes}:${String(seconds).padStart(2, '0')}`;
    text(stats, FIELD.width / 2, 258 + lines.length * 30 + 24, 15, PALETTE.muted, 'center', UI_FONT);
    const pulse = 0.65 + 0.35 * Math.sin(game.elapsed * 2.4);
    ctx.globalAlpha = pulse;
    text(LINES.endingAgain, FIELD.width / 2, 404, 18, '#ffe9a8', 'center');
    ctx.globalAlpha = 1;
  }

  function draw(game) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (game.screen === 'title') {
      drawTitle(game);
    } else if (game.screen === 'ending') {
      drawEnding(game);
    } else {
      if (game.scene === 'porch') drawPorch(game);
      else if (game.scene === 'cottage') drawCottageInterior(game);
      else drawLampRoom(game);
      drawObjective(game);
      drawInventory(game);
      drawDialogue(game);
      drawHoverLabel(game);
    }
  }

  return { draw, resize, toField(x, y) {
    const rect = canvas.getBoundingClientRect();
    const px = ((x - rect.left) / rect.width) * canvas.width;
    const py = ((y - rect.top) / rect.height) * canvas.height;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  } };
}
