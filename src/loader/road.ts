import { createLandscape, glow, random, smooth } from "./landscape";

type Context = CanvasRenderingContext2D;
const horizon = 584, near = 4.6;
const route = (s: number) => 6 * Math.sin(s * .094 - .8) + 1.5 * Math.sin(s * .166 + .2);

// Paint the evergreen cutouts once. Offset branch tips break up the repeated silhouettes.
function pine(seed: number, far: boolean) {
  const tree = document.createElement("canvas");
  tree.width = 200; tree.height = 420;
  const c = tree.getContext("2d")!, next = random(seed);
  c.fillStyle = far ? "#345456" : "#211e21";
  c.fillRect(94, 97, 12, 323);
  for (let i = 40; i >= 0; i--) {
    const y = 7 + i * 7.9, width = 9 + i * 2.15;
    for (const side of [-1, 1]) {
      const len = width * (.52 + next() * .5);
      const reach = len * (.22 + next() * .36) + 13;
      c.fillStyle = far ? ["#26494c", "#30565a"][i % 2]
        : (side > 0 && next() < .42 ? "#426349" : ["#102d2c", "#163d34", "#204737"][i % 3]);
      c.beginPath(); c.moveTo(100, y - 6);
      for (let j = 1; j <= 8; j++) {
        const t = j / 8;
        c.lineTo(100 + side * t * len, y + t * reach - next() * len * .17);
      }
      for (let j = 8; j > 0; j--) {
        const t = j / 8, x = 100 + side * t * len;
        c.lineTo(x, y + t * reach + 4 + next() * len * .26);
        c.lineTo(x - side * len / 9, y + t * reach + 2);
      }
      c.lineTo(100 - side * 4, y + reach * 1.1);
      c.fill();
      if (side === 1 && !far && next() < .6) {
        c.strokeStyle = "#ecba5373"; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(100 + len * .5, y + reach * .4);
        c.lineTo(100 + len, y + reach); c.stroke();
      }
    }
  }
  return tree;
}

function marker(c: Context, side: number) {
  c.fillStyle = "#27272b";
  c.fillRect(-5, -192, 10, 192);
  c.fillStyle = "#f7b428";
  c.fillRect(-43, -210, 86, 100);
  c.strokeStyle = "#201c1c"; c.lineWidth = 5;
  c.strokeRect(-43, -210, 86, 100);
  c.scale(-side, 1);
  c.fillStyle = "#201c1c";
  c.beginPath();
  c.moveTo(-29, -200); c.lineTo(-1, -200); c.lineTo(31, -160); c.lineTo(-1, -120);
  c.lineTo(-29, -120); c.lineTo(1, -160); c.fill();
}

function milestone(c: Context, label: string) {
  c.beginPath(); c.roundRect(-58, -163, 116, 164, [58, 58, 3, 3]);
  c.fillStyle = "#f5edd6"; c.fill();
  c.clip();
  c.fillStyle = "#ffad21"; c.fillRect(-58, -163, 116, 59);
  c.fillStyle = "#222028"; c.fillRect(-58, -106, 116, 5); c.fillRect(-58, -21, 116, 21);
  c.textAlign = "center"; c.font = "bold 22px sans-serif";
  c.fillText("UK 07", 0, -118);
  c.font = "bold 17px sans-serif"; c.fillText(label, 0, -72, 103);
  c.fillStyle = "#b52f1e"; c.font = "bold 31px sans-serif"; c.fillText("24/7", 0, -34);
  c.fillStyle = "#35251435"; c.fillRect(-58, -160, 10, 164);
}

/** Height is always 1000 scene units. Road positions and scenery are projected from metres
 * ahead of the camera, so the cab, lane paint and roadside objects share the same bends. */
export function roadScene(canvas: HTMLCanvasElement, cab: SVGSVGElement, lite: boolean) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return;
  const c = context;
  const body = cab.querySelector<SVGGElement>("[data-veil-body]")!;
  const lamps = cab.querySelector<SVGGElement>(".veil__lamps")!;
  const landscape = createLandscape();
  const trees = [pine(193, true), pine(267, false), pine(661, false), pine(137, false)];
  let w = 0, scale = 1;
  let budget = lite ? 960000 : 2100000;
  let frames = 0, slowFrames = 0;
  // Measure sustained pressure, not a single slow image decode. Only resize the
  // scenery buffer. The vector cab, typography and meter retain full resolution.
  function regulate(dt: number) {
    if (dt <= 0 || budget <= 600000 || document.hidden) return;
    if (dt > 26) slowFrames++;
    if (++frames < 16) return;
    if (slowFrames >= 9) {
      budget = Math.max(600000, Math.round(canvas.width * canvas.height * .68));
      resize();
    }
    frames = slowFrames = 0;
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!height || !width) return;
    const ratio = Math.min(devicePixelRatio, lite ? 1.25 : 2, Math.sqrt(budget / (width * height)));
    if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
    if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
    scale = height / 1000;
    w = width / scale;
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const depth = (z: number) => near / z;
  const yAt = (k: number) => horizon + (1000 - horizon) * k;
  const next = random(722);
  const forest = Array.from({ length: 63 }, (_, i) => ({ height: 245 + next() * 425, offset: 1.68 + next() * 2.4, type: 1 + i % 3 }));
  const gravel = Array.from({ length: lite ? 94 : 230 }, () => ({ x: next() * 2 - 1, z: next() * 14 }));
  const path = Array.from({ length: 85 }, () => ({ x: 0, y: 0, half: 0 }));

  function draw(p: number, distance: number, dt: number, stone: string) {
    if (!w) return;
    regulate(dt);
    const half = Math.min(767, w * 1.1);
    const cy = 782 + 40 * (1 - smooth(0, .42, p)) - 22 * smooth(.74, 1, p);
    const carDepth = (cy - horizon) / (1000 - horizon), follow = near / carDepth;
    const at = distance + follow, base = route(at);
    const yaw = (route(at + 7) - route(at - 4)) / 11;
    const steering = (route(at + 6) + route(at - 6) - 2 * base) / 2.6;
    const cx = w / 2 - half * (.05 + steering * .112);
    const center = (k: number) => {
      const dz = near / k - follow;
      // Between the camera and the rear axle, ease onto the cab's tangent. Otherwise
      // the outside of a tight bend can sweep through the camera instead of past it.
      const bend = (route(at + dz) - base - yaw * dz) * Math.min(1, (carDepth / k) ** 2);
      return cx + k * half * (.5 + bend / 3.6);
    };
    const pan = -yaw * Math.min(w * .124, 102);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / 1000, 0, 0);
    const day = landscape(c, w, distance, p, pan, dt);

    // The forest on the opposite ridge pans more slowly than the roadside deodars.
    const hill = (x: number) => 579 - 57 * Math.abs(x / w - .5) * 2 + 19 * Math.sin((x - pan * 1.5) * .008);
    c.fillStyle = "#265054";
    c.beginPath(); c.moveTo(0, 670);
    for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, hill(x));
    c.lineTo(w, 670); c.fill();
    for (let i = -10; i < w / 21 + 11; i++) {
      const x = i * 21 + pan * 1.58;
      if (x < -20 || x > w + 20) continue;
      const h = 30 + 46 * Math.sin(i * 177) ** 2;
      c.drawImage(trees[0], x - h * .24, hill(x) - h * .72, h * .48, h);
    }
    const ground = c.createLinearGradient(0, 523, 0, 1000);
    ground.addColorStop(0, "#68825a"); ground.addColorStop(.32, "#406044");
    ground.addColorStop(.74, "#1b392e"); ground.addColorStop(1, "#151f22");
    c.fillStyle = ground;
    c.beginPath(); c.moveTo(0, 1000);
    for (let x = 0; x <= w + 20; x += 20) {
      c.lineTo(x, 576 + 12 * Math.sin((x - pan * 2) * .012) - 20 * Math.abs(x / w - .5));
    }
    c.lineTo(w, 1000); c.fill();
    glow(c, .82 * w + pan, 572, 500, 118, "#ffcd7740");
    for (let i = 0; i < path.length; i++) {
      const k = .038 + (i / (path.length - 1)) ** 1.6;
      path[i].x = center(k); path[i].y = yAt(k); path[i].half = k * half;
    }
    // A single unbroken ribbon per lane edge prevents seams at the apex of a turn.
    function ribbon(a: number, b: number, paint: string | CanvasGradient) {
      c.beginPath();
      for (const pt of path) c.lineTo(pt.x + pt.half * a, pt.y);
      for (let i = path.length - 1; i >= 0; --i) c.lineTo(path[i].x + path[i].half * b, path[i].y);
      c.fillStyle = paint; c.fill();
    }
    ribbon(-1.14, 1.14, "#867054");
    const asphalt = c.createLinearGradient(0, horizon, 0, 1000);
    asphalt.addColorStop(0, "#a29082"); asphalt.addColorStop(.24, "#625856");
    asphalt.addColorStop(.65, "#39373c"); asphalt.addColorStop(1, "#292832");
    ribbon(-1, 1, asphalt);
    for (const s of [-1, 1]) {
      ribbon(s * .923, s * .948, "#ebe0c7");
      ribbon(s * .16, s * .35, "#251d2312");
      ribbon(s * .64, s * .84, "#251d2317");
    }
    c.fillStyle = "#ebd6a526";
    for (const dot of gravel) {
      const k = depth(near + ((dot.z - distance) % 14 + 14) % 14);
      c.fillRect(center(k) + half * k * dot.x, yAt(k), 3.2 * k, 1 + k * 2);
    }
    c.fillStyle = "#ffcd6c";
    for (let z = 108 - distance % 6; z > near; z -= 6) {
      const back = depth(z), front = depth(Math.max(near, z - 2.9));
      c.beginPath();
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 5; j++) {
          const k = back + (front - back) * (side === 1 ? j : 5 - j) / 5;
          c.lineTo(center(k) + side * .017 * k * half, yAt(k));
        }
      }
      c.fill();
    }
    // Far to near, with each tree anchored at a fixed world position.
    for (let i = Math.floor((distance + 92) / 2); i * 2 > distance + 2; i--) {
      const z = i * 2 - distance, k = depth(z), y = yAt(k), x = center(k), unit = k * half;
      for (const side of [-1, 1]) {
        const tree = forest[(i * 2 + side + forest.length) % forest.length];
        const h = tree.height * k * 1.75, tx = x + unit * tree.offset * side;
        if (tx + h * .31 > 0 && tx - h * .88 < w) {
          c.fillStyle = "#0d202770";
          c.beginPath(); c.ellipse(tx - h * .32, y + h * .038, h * .51, .042 * h, -.115, 0, 2 * Math.PI); c.fill();
          c.drawImage(trees[tree.type], tx - h * .3, y - h, h * .6, h);
          if (h > 130) c.drawImage(trees[1], tx + side * h * .1 - h * .11, y - h * .29, h * .22, h * .31);
        }
        if (i % 2) continue;
        const bx = x + unit * 1.085 * side, r = unit * .057;
        if (bx < -4 * r || bx > w + 4 * r) continue;
        const rear = depth(z + 1.44), ex = center(rear) + rear * half * 1.085 * side, ey = yAt(rear);
        // Long concrete parapet blocks, with striped faces and inset reflectors.
        c.fillStyle = "#140f193d";
        c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - r * 3, ey + r * .3);
        c.lineTo(bx - r * 4, y + r * .42); c.lineTo(bx + r, y); c.fill();
        c.fillStyle = "#665e5a";
        c.beginPath();
        c.moveTo(ex - side * r * .77, ey); c.lineTo(ex - side * r * .77, ey - rear * half * .145);
        c.lineTo(bx - side * r, y - r * 2.55); c.lineTo(bx - side * r, y); c.fill();
        c.fillStyle = "#e8d8ba";
        c.beginPath(); c.moveTo(ex - r * .77, ey - rear * half * .145); c.lineTo(ex + r * .77, ey - rear * half * .145);
        c.lineTo(bx + r, y - r * 2.55); c.lineTo(bx - r, y - r * 2.55); c.fill();
        c.fillStyle = "#24262b"; c.fillRect(bx - r, y - r * 2.55, r * 2, r * 2.55);
        c.fillStyle = i % 4 === 0 ? "#efad32" : "#eddec7";
        c.fillRect(bx - r, y - r * 2.1, r * 2, r * 1.04);
        if ((i === 8 && side === -1) || (i % 14 === 2 && side * route(i * 2) > 0)) {
          c.save();
          c.translate(x + unit * 1.31 * side, y);
          c.scale(unit / 514, unit / 514);
          if (i === 8) milestone(c, stone);
          else marker(c, side);
          c.restore();
        }
      }
    }
    const shade = c.createLinearGradient(0, 370, 0, 950);
    shade.addColorStop(0, "rgba(11,24,55,0)");
    shade.addColorStop(.42, `rgba(8,21,52,${(1 - day) * .67})`);
    shade.addColorStop(1, `rgba(4,10,28,${(1 - day) * .84})`);
    c.fillStyle = shade; c.fillRect(0, 370, w, 630);
    c.globalAlpha = 1 - day;
    glow(c, center(.095), 600, half * .86, 96, "#96b9fc42");
    c.globalAlpha = day;
    glow(c, center(.095), 600, half * .98, 96, "#ffdba259");
    c.globalAlpha = 1;

    const carSize = half * carDepth / 412;
    const night = 1 - day * .92;
    if (day < 1) {
      c.globalAlpha = 1 - day;
      for (let i = 0; i < 5; i++) {
        const k = carDepth * (.78 - i * .09);
        glow(c, center(k) - k * half * .5, yAt(k), k * half * .62, 43, "#ffe690a1");
      }
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(cx, cy); c.scale(carSize, carSize);
    glow(c, -10, -4, 176, 26, "#05040aff");
    c.fillStyle = "#0a0a12a8";
    c.beginPath(); c.ellipse(0, -4, 110, 11, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = night;
    for (const side of [-1, 1]) glow(c, side * 94, 35, 45, 115, "#ff3b2385");
    c.restore();
    cab.style.transform = `translate3d(${cx * scale}px,${cy * scale}px,0) scale(${carSize * scale}) translate(-150px,-241px)`;
    cab.style.setProperty("--cab-light", (.84 + day * .2).toFixed(2));
    body.style.transform = `translateY(${Math.sin(distance * 1.62) * 1.25}px) rotate(${-steering * 2}deg)`;
    lamps.style.opacity = String(night);
  }

  return { draw, dispose() { observer.disconnect(); canvas.width = canvas.height = 0; } };
}
