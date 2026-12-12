import { clamp, ease, sampler } from "./routeMotion";

// A side-on cab with a sprung body. The two axles stay on the same road as the ink trail.
const taxi = `
  <ellipse cy="2" rx="35" ry="5" fill="#120e0b" opacity=".38"/>
  <g data-coach stroke="#16120e" stroke-linejoin="round" stroke-width="2.6">
    <path d="M29 -11l38 -8v18L29 -6Z" fill="#ffdc85" opacity=".64" stroke="none"/>
    <rect x="-23" y="-39" width="23" height="11" rx="4" fill="#ffa824"/>
    <rect x="0" y="-37" width="14" height="9" rx="3" fill="#de5436"/>
    <path d="M-16 -39v10M-25 -29h42" />
    <path d="M-33 -5v-16l5-7h41l13 12 9 3 2 8-5 3h-61Z" fill="#fff9ec"/>
    <path d="M-28 -16l3-8h35l9 8Z" fill="#9ed8ee"/>
    <path d="M-13 -24v8M1 -24v8"/>
    <path d="M-31 -11h63" stroke="#ee761e" stroke-width="4"/>
    <path d="M-33 -13h4v5h-4" fill="#d64028" stroke-width="1"/>
    <rect x="29" y="-13" width="6" height="5" rx="2" fill="#ffd878" stroke-width="1.4"/>
  </g>
  ${[-21, 22].map(x => `<g transform="translate(${x} -2)">
    <circle r="7.5" fill="#181823"/><g data-wheel><circle r="4.3" fill="#fbf4df"/>
    <path d="M-4 0h8M0 -4v8" stroke="#514b47" stroke-width="1.6"/></g></g>`).join("")}`;

// Keep the road independent of the decorative scenery's crop and camera zoom.
// The vertical tangents at the ends of each leg make continuous hairpins.
export function buildClimb(hero: HTMLElement, reduced: boolean) {
  const view = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  view.classList.add("hero__drive");
  view.setAttribute("aria-hidden", "true");
  hero.querySelector("[data-stage]")!.after(view);
  const stops = [0, .225, .54, .79, 1];
  let progress = reduced ? 1 : 0;
  let paint: (p: number) => void;
  let viewWidth = 0, viewHeight = 0;
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h || (w === viewWidth && h === viewHeight)) return;
    viewWidth = w; viewHeight = h;
    view.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const size = Math.min(1.24, Math.max(.68, w / 1080), h / 650);
    const left = w * .17, right = w * .81, end = w * .68;
    const points = [[w * .51, h * .932], [left, h * .87], [right, h * .798], [w * .295, h * .74], [end, h * .69]];
    const start = `M${w * .78} ${h + 28} Q${w * .735} ${h * .947} ${points[0].join(" ")}`;
    const legs = points.slice(1).map(([x, y], i) => {
      const [a, b] = points[i], mid = (b + y) / 2;
      const d = `M${a} ${b} C${i === 0 ? a - w * .13 : a} ${mid} ${x} ${mid} ${x} ${y}`;
      return { d, sample: sampler(d) };
    });
    const road = [start, ...legs.map(l => l.d)];
    const widths = [34, 29, 23, 17, 12].map(n => n * size);
    const strokes = (color: string, extra: number) => road.map((d, i) =>
      `<path d="${d}" stroke="${color}" stroke-width="${widths[i] + extra}"/>`).join("");
    const trees = [[.025, .87, 1.1], [.085, .86, .7], [.12, .84, .42], [.07, .79, .54],
      [.96, .88, 1.3], [.90, .875, .62], [.955, .77, .48], [.89, .78, .68], [.28, .96, .61],
      [.33, .97, .36], [.40, .71, .33], [.436, .707, .48], [.8, .94, .48]];
    const flag = Math.min(1.24, w / 440, h / 680);
    view.innerHTML = `<defs>
      <g id="hill-pine">
        <ellipse cx="-4" cy="1" rx="18" ry="3" fill="#10281e" opacity=".5"/>
        <path d="M0 -72l-12 28h6l-11 19h8L-22 0h44L9 -25h8L6 -44h6Z" fill="#112f26"/>
        <path d="M0 -72L-12 -44h6l-11 19h8L-22 0H0Z" fill="#326448"/>
      </g>
    </defs>
    ${trees.map(([x, y, k]) => `<use href="#hill-pine" transform="translate(${x * w} ${y * h}) scale(${k * size})"/>`).join("")}
    <g stroke-linecap="round" fill="none">
      <g transform="translate(0 ${size * 5})" opacity=".32">${strokes("#081c18", 6)}</g>
      ${strokes("#152c24", 5)}${strokes("#cab58c", 3)}${strokes("#393337", 0)}
      ${road.map((d, i) => `<path d="${d}" stroke="#fff0c2" stroke-width="${widths[i] / 10}" stroke-dasharray="${widths[i] * .62} ${widths[i] * .68}"/>`).join("")}
      ${legs.map(({ d }) => `<path data-trace pathLength="1" stroke-dasharray="1" d="${d}" stroke="#ffb21a" stroke-width="${3.4 * size}"/>`).join("")}
    </g>
    ${points.slice(1, -1).map(([x, y], i) => {
      const side = i % 2 ? 1 : -1, k = size * (1 - i * .14);
      return `<g transform="translate(${x + side * 37 * k} ${y}) scale(${-side * k} ${k})" stroke="#141817" stroke-width="3">
        <path d="M0 0v-26" /><rect x="-10" y="-35" width="20" height="23" rx="3" fill="#ffc04a"/>
        <path d="M-3 -30l6 6-6 6" fill="none" stroke-width="4" />
      </g>`;
    }).join("")}
    <g transform="translate(${end} ${h * .69}) scale(${flag})">
      <g data-goal>
        <path d="M4 0V-45" stroke="#1d1915" stroke-width="3"/>
        <path d="M4 -46l22 6-22 9Z" fill="#dc482e" stroke="#16120e" stroke-width="2"/>
        <image href="/img/gen/st-kedarnath.webp" x="19" y="-60" width="67" height="64"/>
        <rect x="-65" y="-76" width="128" height="29" rx="8" fill="#ffbc32" stroke="#16120e" stroke-width="2.5"/>
        <text text-anchor="middle" y="-55" class="hero-goal__t">Kedarnath</text>
      </g>
    </g>
    <g data-hcar>${taxi}</g>`;
    const car = view.querySelector("[data-hcar]")!, body = view.querySelector("[data-coach]")!;
    const wheels = view.querySelectorAll("[data-wheel]"), goal = view.querySelector("[data-goal]")!;
    const traces = view.querySelectorAll("[data-trace]");
    paint = p => {
      const i = stops.findIndex((_, k) => k === legs.length - 1 || stops[k + 1] > p);
      const t = clamp((p - stops[i]) / (stops[i + 1] - stops[i]));
      const u = .58 * t + .42 * ease(t);
      const { x, y, angle } = legs[i].sample(u);
      const direction = i % 2 ? 1 : -1;
      const pitch = Math.max(-12, Math.min(12, angle < -90 ? -180 - angle : angle));
      const scale = size * (1.26 - .44 * p);
      const turn = Math.min(1, (i ? t : 1) * 9, (i < 3 ? 1 - t : 1) * 9);
      const width = direction * scale * (.56 + .44 * ease(turn));
      car.setAttribute("transform", `translate(${x} ${y}) scale(${width} ${scale}) rotate(${pitch})`);
      body.setAttribute("transform", `translate(0 ${Math.sin(p * 120) * .9 * Math.sin(p * Math.PI)})`);
      wheels.forEach(wheel => wheel.setAttribute("transform", `rotate(${p * 3240})`));
      traces.forEach((line, k) => line.setAttribute("stroke-dashoffset", String(k < i ? 0 : k === i ? 1 - u : 1)));
      const arrival = ease((p - .66) / .18);
      goal.setAttribute("opacity", String(arrival));
      goal.setAttribute("transform", `translate(0 ${(1 - arrival) * 16})`);
    };
    paint(progress);
  }
  layout();
  new ResizeObserver(layout).observe(hero);
  return (p: number) => { progress = clamp(p); paint?.(progress); };
}
