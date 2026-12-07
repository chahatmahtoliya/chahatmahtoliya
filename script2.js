const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PX = 4; // size of one art pixel on screen

// repeatable randomness, so the hills look the same on every visit
function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// height of a ridge line at x, from a list of [x, y] points between 0 and 1
function along(points, x) {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < x) i++;
  const [ax, ay] = points[i - 1];
  const [bx, by] = points[i];
  return ay + ((by - ay) * (x - ax)) / (bx - ax);
}

function box(g, colour, x, y, w, h) {
  g.fillStyle = colour;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

// a deodar: stacked, widening tiers
function deodar(g, x, ground, size, colour) {
  box(g, '#3a2a28', x, ground - 2, 1, 3);
  for (let i = 0; i < size; i++) {
    const half = Math.floor(i / 2) + (i % 3 === 2 ? 1 : 0);
    box(g, colour, x - half, ground - size - 1 + i, half * 2 + 1, 1);
  }
}

// a pahadi house with a slate roof
function house(g, x, ground, lit) {
  box(g, lit ? '#4a4468' : '#f3e6cf', x, ground - 7, 14, 7);
  for (let i = 0; i < 4; i++) box(g, lit ? '#262a4d' : '#8fa0b8', x - 2 + i * 2, ground - 8 - i, 18 - i * 4, 1);
  for (const wx of [2, 9]) box(g, lit ? '#ffc65c' : '#2f7f9e', x + wx, ground - 5, 3, 3);
}

// ---------- the view of the peaks ----------
const scene = document.getElementById('scene');
const ctx = scene.getContext('2d');
const layer = document.createElement('canvas'); // sky and snow, painted once
const front = []; // nearer hills, each rises into place on load
let w = 0;
let h = 0;

function paintSky(g) {
  const bands = ['#2b2f6b', '#3a3a7c', '#51468a', '#715392', '#965f92', '#bd6c8c', '#de8088', '#f29a8b', '#ffb792', '#ffd0a1'];
  const step = h / bands.length;
  bands.forEach((colour, i) => {
    box(g, colour, 0, Math.floor(i * step), w, Math.ceil(step) + 1);
    // dithered join between two bands
    if (i) for (let x = 0; x < w; x += 2) box(g, bands[i - 1], x, Math.floor(i * step), 1, 1);
  });
}

function paintSnow(g, narrow) {
  // Trishul's three points on the left, Nanda Devi's two on the right
  const peaks = [[0, .66], [.07, .52], [.12, .36], [.145, .45], [.18, .33], [.215, .47], [.25, .41], [.33, .64], [.42, .73], [.5, .67], [.58, .74], [.68, .62], [.74, .46], [.805, .28], [.84, .43], [.875, .39], [.93, .56], [1, .5]];
  const rand = seeded(11);
  let jag = 0;
  for (let x = 0; x < w; x++) {
    jag = Math.max(-3, Math.min(3, jag + Math.floor(rand() * 3) - 1));
    let y = along(peaks, x / w);
    if (narrow) y = 1 - (60 / h) + (y - .5) * (50 / h); // phones: summits sit under the snapshots
    const top = Math.round(y * h) + jag;
    const lit = along(peaks, (x + 3) / w) < along(peaks, x / w); // slopes facing the morning sun
    box(g, lit ? '#8d80b4' : '#5f629d', x, top, 1, h - top);
    const snow = Math.round(h * .07 + rand() * 3 + (x % 7 < 3 ? h * .035 : 0));
    box(g, lit ? '#ffe0d2' : '#c3c4ea', x, top, 1, snow);
    if (lit) box(g, '#ffb9a6', x, top + snow - 2, 1, 2);
  }
}

function hill(points, colour, seed, decorate) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const rand = seeded(seed);
  const ground = (x) => Math.round(along(points, x / w) * h);
  for (let x = 0; x < w; x++) box(g, colour, x, ground(x) + (rand() < .3 ? 1 : 0), 1, h);
  decorate(g, ground, rand);
  front.push(c);
}

function build() {
  w = Math.ceil(scene.clientWidth / PX);
  h = Math.ceil(scene.clientHeight / PX);
  scene.width = layer.width = w;
  scene.height = layer.height = h;
  const narrow = scene.clientWidth < 700;
  const g = layer.getContext('2d');
  paintSky(g);
  box(g, '#ffe9b0', w * .9, h * .1, 12, 12);
  box(g, '#ffe9b0', w * .9 - 2, h * .1 + 2, 16, 8);
  paintSnow(g, narrow);

  // nearer hills start below the text
  const clear = 1 - (narrow ? 34 : 44) / h; // front hills stay near the bottom edge
  const low = (y) => clear + y * (1 - clear);
  front.length = 0;
  hill([[0, low(0)], [.2, low(.25)], [.38, low(.08)], [.62, low(.3)], [.8, low(.05)], [1, low(.22)]], '#4a5c8f', 5, (c, ground, rand) => {
    for (let x = 3; x < w; x += 3 + Math.floor(rand() * 6)) deodar(c, x, ground(x) + 2, 5, '#3f507f');
  });
  hill([[0, low(.2)], [.15, low(.35)], [.35, low(.55)], [.55, low(.42)], [.75, low(.58)], [1, low(.3)]], '#256657', 9, (c, ground, rand) => {
    for (let x = 2; x < w; x += 2 + Math.floor(rand() * 7)) deodar(c, x, ground(x) + 3, 9 + Math.floor(rand() * 5), rand() < .5 ? '#174c42' : '#1d594b');
    house(c, Math.round(w * .1), ground(w * .1) + 4, false);
    house(c, Math.round(w * .82), ground(w * .82) + 4, false);
  });
  hill([[0, low(.62)], [.25, low(.72)], [.5, low(.66)], [.75, low(.74)], [1, low(.6)]], '#143f37', 21, (c, ground, rand) => {
    // terraced fields
    for (let x = 0; x < w; x++) {
      for (let i = 0; i < 6; i++) {
        const y = ground(x) + 4 + i * 6 + Math.round(Math.sin(x / 22 + i) * 2);
        box(c, i % 2 ? '#d7a93f' : '#7fa63f', x, y, 1, 3);
        box(c, '#6d4a33', x, y + 3, 1, 1);
      }
    }
    // buransh in bloom
    for (let n = 0; n < w / 5; n++) {
      const x = Math.floor(rand() * w);
      box(c, '#c92a47', x, ground(x) + Math.floor(rand() * 5) - 1, 2, 2);
    }
    for (const x of [3, 9, w - 12, w - 5]) deodar(c, x, ground(x) + 8, 17, '#0f332d');
  });
}

const clouds = [[.05, .5, 34, 3], [.45, .62, 46, 2], [.75, .2, 26, 1.4]]; // x, y, width, speed
let began = performance.now();
let visible = true;

function draw(now) {
  const age = still ? 10000 : now - began;
  const t = still ? 0 : now / 1000;
  ctx.drawImage(layer, 0, 0);
  for (const [x, y, cw, speed] of clouds) {
    const cx = ((x * w + t * speed + cw) % (w + cw * 2)) - cw;
    ctx.globalAlpha = .6;
    box(ctx, '#fff4ee', cx, y * h, cw, 3);
    box(ctx, '#fff4ee', cx + cw * .2, y * h - 3, Math.round(cw * .5), 3);
    box(ctx, '#fff4ee', cx + cw * .4, y * h + 3, Math.round(cw * .7), 2);
    ctx.globalAlpha = 1;
  }
  // a pair of hill birds
  for (const [dx, dy] of [[0, 0], [9, 4]]) {
    const bx = (t * 7 + dx + w * .3) % (w + 20);
    const by = h * .12 + dy + Math.round(Math.sin(t + dx));
    const up = Math.floor(t * 3 + dx) % 2;
    box(ctx, '#1b1d4a', bx, by, 1, 1);
    box(ctx, '#1b1d4a', bx - 2, by - up, 2, 1);
    box(ctx, '#1b1d4a', bx + 1, by - up, 2, 1);
  }
  front.forEach((c, i) => {
    const p = Math.min(1, Math.max(0, (age - i * 180) / 700));
    ctx.drawImage(c, 0, Math.round((1 - p) ** 3 * h * .5));
  });
}

let last = 0;
function loop(now) {
  // pixel art only needs a few frames a second once the hills have risen
  if (visible && (now - began < 1500 || now - last > 90)) {
    last = now;
    draw(now);
  }
  requestAnimationFrame(loop);
}

// ---------- ridges between sections ----------
function ridge(colour, trees, seed) {
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 18;
  const g = c.getContext('2d');
  const rand = seeded(seed);
  const points = [[0, .75], [.2, .4], [.35, .7], [.55, .3], [.75, .65], [.9, .5], [1, .75]];
  const ground = (x) => Math.round(along(points, x / 120) * 18);
  for (let x = 0; x < 120; x++) box(g, colour, x, ground(x), 1, 18);
  if (trees) for (let x = 5; x < 115; x += 4 + Math.floor(rand() * 6)) deodar(g, x, ground(x) + 2, 7 + Math.floor(rand() * 4), colour);
  return `url(${c.toDataURL()})`;
}
document.querySelector('.forest').style.setProperty('--edge', ridge('#143f37', true, 4));
document.querySelector('.valley').style.setProperty('--edge', ridge('#dce8e4', false, 8));
document.querySelector('.night').style.setProperty('--edge', ridge('#131838', true, 15));

// ---------- night over the lake ----------
const lake = document.createElement('canvas');
lake.id = 'lake';
lake.setAttribute('aria-hidden', 'true');
document.querySelector('.night').append(lake);

function paintLake() {
  const lw = (lake.width = Math.ceil(lake.clientWidth / PX));
  lake.height = 55;
  const g = lake.getContext('2d');
  const rand = seeded(33);
  for (let n = 0; n < lw / 3; n++) box(g, '#fff4ee', rand() * lw, rand() * 12, 1, 1);
  const shore = [[0, 4], [.2, 20], [.4, 12], [.6, 24], [.8, 8], [1, 18]];
  for (let x = 0; x < lw; x++) box(g, '#232a55', x, along(shore, x / lw), 1, 34);
  for (let x = 6; x < lw; x += 18 + Math.floor(rand() * 26)) {
    house(g, x, 33, true);
    deodar(g, x - 4, 33, 10, '#101532');
  }
  box(g, '#1c3566', 0, 33, lw, 22);
  // window light on the water
  for (let n = 0; n < lw; n++) box(g, rand() < .35 ? '#ffc65c' : '#4a6bab', rand() * lw, 35 + rand() * 19, 2 + Math.floor(rand() * 3), 1);
}

let width = innerWidth;
addEventListener('resize', () => {
  // phones fire resize when the address bar moves, so only rebuild on a width change
  if (innerWidth === width) return;
  width = innerWidth;
  began = -10000;
  build();
  draw(performance.now());
  paintLake();
});

// wait for the pixel font, because it changes the height of the opening spread
document.fonts.ready.then(() => {
  build();
  paintLake();
  began = performance.now();
  if (still) draw(began);
  else {
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(scene);
    requestAnimationFrame(loop);
  }
});

// ---------- services ----------
const icons = {
  target: ['..rrrr..', '.rwwwwr.', 'rwrrrrwr', 'rwrwwrwr', 'rwrwwrwr', 'rwrrrrwr', '.rwwwwr.', '..rrrr..'],
  funnel: ['yyyyyyyy', 'oyyyyyyo', '.oyyyyo.', '..oyyo..', '...yy...', '...yy...', '...oo...', '........'],
  screen: ['kkkkkkkk', 'kbbbbbbk', 'kbwbbbbk', 'kbbwbbbk', 'kbbbbbbk', 'kkkkkkkk', '...kk...', '.kkkkkk.'],
  chart: ['k.......', 'k.....gg', 'k.....gg', 'k..bb.gg', 'k..bb.gg', 'krrbb.gg', 'krrbb.gg', 'kkkkkkkk'],
  link: ['....yyy.', '...y...y', '...y...y', '..ky..y.', '.k.yyy..', 'k...k...', 'k...k...', '.kkk....'],
};
const paint = { r: '#d63b30', w: '#ffffff', y: '#ffd23f', o: '#c98a12', k: '#26242a', b: '#3f7fe0', g: '#3f9b25' };

const slots = [...document.querySelectorAll('.slot')];
for (const slot of slots) {
  const rects = icons[slot.dataset.icon].flatMap((line, y) =>
    [...line].map((c, x) => (paint[c] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${paint[c]}"/>` : '')));
  slot.innerHTML = `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
  slot.addEventListener('click', () => {
    slots.forEach((s) => s.setAttribute('aria-pressed', String(s === slot)));
    document.getElementById('item-name').textContent = slot.dataset.name;
    document.getElementById('item-text').textContent = slot.dataset.text;
  });
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  slots[Number(event.key) - 1]?.click();
});

// ---------- project covers resolve from big pixels ----------
function pixelate(img) {
  const shot = img.parentElement;
  const view = document.createElement('canvas');
  const small = document.createElement('canvas');
  view.width = 560;
  view.height = 350;
  shot.append(view);
  const g = view.getContext('2d');
  const s = small.getContext('2d');
  const sizes = [40, 28, 20, 14, 10, 6, 4, 2];
  let step = 0;

  function paintStep() {
    if (step === sizes.length) {
      view.remove();
      return;
    }
    small.width = Math.ceil(view.width / sizes[step]);
    small.height = Math.ceil(view.height / sizes[step]);
    s.drawImage(img, 0, 0, small.width, small.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(small, 0, 0, view.width, view.height);
    step++;
    setTimeout(paintStep, 110);
  }
  paintStep();
}

if (!still) {
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target.querySelector('img');
      watcher.unobserve(entry.target);
      img.decode().then(() => pixelate(img)).catch(() => {});
    }
  }, { threshold: 0.35 });
  document.querySelectorAll('.project, .snap').forEach((p) => {
    watcher.observe(p);
    // replay when the pointer comes back over a card
    p.addEventListener('pointerenter', () => {
      const img = p.querySelector('img');
      if (!p.querySelector('canvas') && img.complete) pixelate(img);
    });
  });
}
