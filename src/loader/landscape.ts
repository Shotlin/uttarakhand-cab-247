type Context = CanvasRenderingContext2D;

export function smooth(from: number, to: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export function random(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

export function glow(c: Context, x: number, y: number, rx: number, ry: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = light;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

const next = random(247);
const stars = Array.from({ length: 118 }, () =>
  ({ x: next(), y: next() * 428, radius: .55 + next() ** 4 * 2, phase: next() * 6.28 }));

function sky(c: Context, w: number, d: number, day: number, rose: number, pan: number) {
  const sky = c.createLinearGradient(0, 0, 0, 515);
  // The horizon warms first. Keep the zenith dark enough for the cream lettering.
  const color = (r: number, g: number, b: number) => `rgb(${r} ${g} ${b})`;
  sky.addColorStop(0, color(8 + day * 23 + rose * 30, 15 + day * 82, 40 + day * 89));
  sky.addColorStop(.32, color(19 + day * 67 + rose * 86, 36 + day * 92 + rose * 20, 72 + day * 83 + rose * 45));
  sky.addColorStop(.65, color(55 + day * 198 + rose * 119, 83 + day * 121 + rose * 24, 127 + day * 22 + rose * 5));
  sky.addColorStop(1, color(163 + day * 91 + rose * 78, 125 + day * 100 + rose * 28, 149 + day * 37 - rose * 40));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, 620);

  if (day < 1) {
    for (const s of stars) {
      c.globalAlpha = (1 - day) * (.72 + .26 * Math.sin(s.phase + d * .24));
      const x = s.x * (w + 100) - 50 + pan * .28;
      c.fillStyle = "#fff9d9";
      c.beginPath();
      c.arc(x, s.y, s.radius, 0, 2 * Math.PI);
      c.fill();
      if (s.radius > 2.1) {
        c.fillRect(x - 6, s.y - .55, 12, 1.1);
        c.fillRect(x - .55, s.y - 6, 1.1, 12);
      }
    }
    const mx = w * .166 + pan * .4, my = 263 + day * 220, radius = Math.min(w * .052, 35);
    c.globalAlpha = 1 - smooth(.01, .42, day);
    glow(c, mx, my, 106, 106, "#ffe3aa4a");
    c.fillStyle = "#fff3d1";
    c.beginPath();
    c.arc(mx, my, radius, -.36, -1.86);
    c.bezierCurveTo(mx - radius * .55, my + radius * .03, mx + radius * .43, my + radius * .34, mx + radius * .93, my - radius * .35);
    c.fill();
    c.globalAlpha = 1;
  }
}

function flock(c: Context, w: number, d: number, day: number) {
  c.save();
  c.globalAlpha = smooth(.35, .8, day) * .85;
  c.strokeStyle = "#272333";
  c.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const x = w * (.0048 * d) + (i - 2) * Math.min(34, w * .049);
    const y = 321 - d * .85 + Math.abs(i - 3) * 10 + Math.sin(i * 7 + d * .16) * 6;
    const flap = Math.sin(d * .68 + i * 2) * 6 - 2, size = 6 + (i % 3) * 2;
    c.lineWidth = size * .24;
    c.beginPath();
    c.moveTo(x - size, y + flap);
    c.quadraticCurveTo(x - size * .4, y - 4, x, y);
    c.quadraticCurveTo(x + size * .35, y - 5, x + size, y + flap - 1);
    c.stroke();
  }
  c.restore();
}

const cloth = ["#dc5535", "#f3ba37", "#32847b", "#ede7ca", "#3f75b2"];
function flags(c: Context, w: number, d: number, day: number, side: number) {
  const span = Math.min(w * .28, 510), size = Math.min(1, w / 920);
  const n = Math.floor(span / (45 * size));
  c.save();
  if (side === 1) { c.translate(w, 0); c.scale(-1, 1); }
  const y = (t: number) => size * (95 - 124 * t * t + 6 * Math.sin(d * .22 + 3 * t + side));
  c.strokeStyle = "#181b28";
  c.lineWidth = 2 * size;
  c.beginPath();
  for (let i = 0; i <= 24; i++) c.lineTo(i * span / 24, y(i / 24));
  c.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + .12) / n, x = span * t;
    const swing = Math.sin(d * .42 + 8 * t + side);
    c.save();
    c.translate(x, y(t));
    c.rotate(Math.atan2(y(t + 1 / n) - y(t), span / n));
    c.transform(size, 0, (.28 * swing - .14) * size, (.94 + .08 * swing) * size, 0, 0);
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(36, 0); c.lineTo(35, 44 + swing * 5);
    c.quadraticCurveTo(23, 40 - swing * 6, 12, 47);
    c.lineTo(3, 45); c.closePath();
    c.fillStyle = cloth[(i + (side === 1 ? 2 : 0)) % cloth.length];
    c.fill();
    c.fillStyle = `rgba(5, 16, 54, ${.48 - day * .4})`;
    c.fill();
    c.fillStyle = "#14172736";
    c.fillRect(0, 0, 36, 4);
    c.fillStyle = "#fff3c163";
    for (let j = 0; j < 5; j++) c.fillRect(7, 9 + j * 5, j === 4 ? 13 : 21, 1.2);
    c.restore();
  }
  c.restore();
}

// Skyline of the site's paper-himalaya.webp in its native 1536 × 1024 coordinates.
// Clipping only the ridgeline keeps the original folds, temple and valley mist intact.
const ridge = new Path2D(`M126 260L191 218 230 225 248 214 287 196 327 219 341 222 352 231 383 224 409 212
  435 195 450 199 479 181 502 193 525 202 547 194 570 205 597 214 615 212 643 199
  666 180 686 179 719 160 744 176 766 187 786 176 800 174 823 160 838 154 850 146
  866 148 884 137 900 135 932 117 958 135 982 147 1005 172 1042 175 1063 197
  1082 208 1104 203 1139 224 1160 222 1175 211 1209 229 1231 237 1255 228
  1277 218 1309 236 1338 249 1350 246 1387 255 1416 239 1451 227 1472 237 1493 240
  1536 261V640H126Z`);

export function createLandscape() {
  const peaks = new Image();
  peaks.decoding = "async";
  peaks.src = "/img/gen/paper-himalaya.webp";
  let ready = false;
  peaks.decode().then(() => { ready = true; }).catch(() => { /* use the same skyline in silhouette */ });
  let opacity = 0;
  return (c: Context, w: number, d: number, p: number, pan: number, dt: number) => {
    const day = smooth(.14, .86, p), rose = Math.sin(day * Math.PI);
    sky(c, w, d, day, rose, pan);
    const sx = w * .804 + pan * .39, sy = 465 - smooth(.14, .96, p) * (w < 1450 ? 167 : 185);
    const r = Math.min(69, w * .076);
    if (p > .14) {
      c.globalAlpha = smooth(.14, .47, p);
      glow(c, sx, sy + 40, 460, 330, "#ff9049a3");
      glow(c, sx, sy, 220, 195, "#ffd66df0");
      c.fillStyle = "#fffddc";
      c.beginPath(); c.arc(sx, sy, r, 0, 2 * Math.PI); c.fill();
      c.globalAlpha = 1;
    }
    c.save();
    const scale = Math.max(1.04, w / 1210) * (1 + .052 * p);
    c.translate(w / 2 + pan, 310 - 9 * p);
    c.scale(scale, Math.min(1.37, scale));
    c.translate(-827, -116);
    c.clip(ridge);
    if (ready) opacity = Math.min(1, opacity + dt / 180);
    if (opacity < 1) {
      c.fillStyle = "#708ca4"; c.fillRect(115, 108, 1421, 542);
    }
    if (opacity) {
      c.globalAlpha = opacity;
      c.drawImage(peaks, 0, 0);
      c.globalAlpha = 1;
    }
    c.fillStyle = `rgba(12,27,70,${.72 * (1 - day)})`;
    c.fillRect(114, 108, 1422, 542);
    if (rose > 0) {
      c.fillStyle = `rgba(255,118,76,${rose * .21})`;
      c.fillRect(114, 108, 1422, 542);
    }
    c.restore();
    if (day) {
      c.globalAlpha = day;
      glow(c, sx, sy + 62, 340, 206, "#ffbc535a");
      flock(c, w, d, day);
    }
    c.globalAlpha = 1;
    flags(c, w, d, day, -1);
    flags(c, w, d, day, 1);
    return day;
  };
}
