// The cast. Every fruit is drawn from paths in a box of roughly 200x200 units centred on 0,0.
// Bodies are baked once into a die-cut-sticker sprite; faces, arms and legs are drawn live.

export const INK = '#2a1216';
export const PAPER = '#fff6e6';

const TAU = Math.PI * 2;
const P = (d) => new Path2D(d);

export const FRUITS = {
  banana: {
    name: 'Banana', bio: 'Peaks early. Bruises easily.', c: '#ffcf1f', d: '#dd9a0b', l: '#ffe98a',
    face: [6, -14], legY: 78, arm: [46, 10],
    body: P('M-34-96 C-20-104-8-100-6-88 C8-52 44-36 52 6 C60 52 30 92-14 98 C-34 100-42 88-32 80 C-14 66-10 40-22 8 C-34-24-46-60-34-96Z'),
    extra(g) { g.fillStyle = '#6b4312'; g.fill(P('M-36-98 L-10-104 L-6-86 L-32-82Z')); g.fill(P('M-34 82 Q-44 92-30 99 L-14 98 Q-28 92-24 80Z')); },
  },
  peach: {
    name: 'Peach', bio: 'Fuzzy. Knows exactly what you are thinking.', c: '#ff9d6c', d: '#ee5f55', l: '#ffd0a3',
    face: [0, 2], legY: 80, arm: [74, 14],
    body: P('M0-70 C34-96 90-70 88-4 C86 52 40 88 0 86 C-40 88-86 52-88-4 C-90-70-34-96 0-70Z'),
    extra(g) { g.strokeStyle = '#d9493f'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke(P('M0-68 C-12-56-14-46-10-34')); leaf(g, 2, -72, -0.5, 1.1); },
  },
  aubergine: {
    name: 'Aubergine', bio: 'Never just says hello.', c: '#7b3fa8', d: '#4c2075', l: '#b27fd6',
    face: [0, 12], legY: 88, arm: [64, 26],
    body: P('M0-78 C28-78 40-58 46-28 C54 0 74 18 72 48 C70 80 38 94 0 94 C-38 94-70 80-72 48 C-74 18-54 0-46-28 C-40-58-28-78 0-78Z'),
    extra(g) { g.fillStyle = '#4e9d3a'; g.fill(P('M-6-104 L8-104 L8-82 C34-80 46-62 48-44 C34-56 26-56 18-46 C10-58 0-58-8-46 C-18-58-30-56-46-42 C-44-64-32-80-6-82Z')); },
  },
  cherry: {
    name: 'Cherry', bio: 'Only comes in pairs.', c: '#e3203a', d: '#a30b2b', l: '#ff7a83',
    face: [0, 18], legY: 84, arm: [68, 24],
    body: P('M0-46 C40-66 78-34 78 14 C78 62 42 90 0 90 C-42 90-78 62-78 14 C-78-34-40-66 0-46Z'),
    extra(g) { g.strokeStyle = '#4b7a22'; g.lineWidth = 8; g.lineCap = 'round'; g.stroke(P('M0-44 C2-70 14-92 40-102')); leaf(g, 36, -100, 0.7, 1.2); },
  },
  pineapple: {
    name: 'Pineapple', bio: 'Sweet, prickly, open relationship.', c: '#f5a81c', d: '#c86f0d', l: '#ffd66b',
    face: [0, 24], legY: 90, arm: [58, 30],
    body: P('M0-46 C40-46 62-16 62 24 C62 70 36 96 0 96 C-36 96-62 70-62 24 C-62-16-40-46 0-46Z'),
    pre(g) { g.fillStyle = '#3f8f3c'; g.fill(P('M0-34 C-30-44-52-60-58-86 C-40-78-28-72-22-62 C-30-86-26-100-18-112 C-8-100-6-88-4-78 C-2-96 6-108 18-116 C24-100 22-84 18-66 C26-80 40-88 58-90 C54-64 34-44 0-34Z')); },
    pat(g) { g.strokeStyle = '#c86f0d'; g.lineWidth = 4; for (let i = -3; i < 5; i++) { g.stroke(P(`M${-90 + i * 30} -50 L${20 + i * 30} 100`)); g.stroke(P(`M${90 - i * 30} -50 L${-20 - i * 30} 100`)); } },
  },
  avocado: {
    name: 'Avocado', bio: 'Ready for eleven minutes. Then unavailable.', c: '#c6dd72', d: '#8fb63d', l: '#e9f3b0',
    face: [0, -30], legY: 90, arm: [60, 26],
    body: P('M0-94 C28-94 38-66 46-40 C56-12 76 8 74 42 C72 78 38 96 0 96 C-38 96-72 78-74 42 C-76 8-56-12-46-40 C-38-66-28-94 0-94Z'),
    extra(g) {
      g.strokeStyle = '#3c5e1c'; g.lineWidth = 16; g.stroke(this.body);
      g.fillStyle = '#8a4f22'; circ(g, 0, 48, 31); g.fillStyle = '#b06c34'; circ(g, -8, 40, 13);
    },
  },
  lemon: {
    name: 'Lemon', bio: 'Bitter since the divorce.', c: '#ffee3d', d: '#d9b800', l: '#fffab0',
    face: [0, 2], legY: 66, arm: [70, 10],
    body: P('M-100 2 C-92-14-84-14-76-28 C-56-62-26-74 0-74 C30-74 58-60 76-28 C84-14 92-12 102 0 C92 12 86 16 78 30 C58 62 28 74 0 74 C-28 74-58 62-78 30 C-86 16-94 16-100 2Z'),
    extra(g) { g.fillStyle = '#d9b800'; for (const [x, y] of [[-52, -20], [-40, 40], [48, 36], [56, -16], [10, -58], [-20, 58]]) circ(g, x, y, 3.4); },
  },
  strawberry: {
    name: 'Strawberry', bio: 'Looks innocent. Owns handcuffs.', c: '#ff3b4e', d: '#c2143a', l: '#ff8f8f',
    face: [0, -6], legY: 78, arm: [68, 0],
    body: P('M0-66 C44-82 86-58 80-14 C74 38 34 82 0 96 C-34 82-74 38-80-14 C-86-58-44-82 0-66Z'),
    extra(g) {
      g.fillStyle = '#ffd98a'; for (const [x, y] of [[-54, -28], [52, -30], [-58, 8], [58, 6], [-36, 48], [36, 48], [0, 72], [-14, 56], [18, 62], [0, -46]]) { g.beginPath(); g.ellipse(x, y, 3.5, 6, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#46a03c'; g.fill(P('M0-62 C-16-46-34-46-50-54 C-42-64-34-70-26-74 C-40-80-44-90-44-98 C-28-98-14-92-6-82 C-6-92 0-102 8-106 C12-96 12-90 8-82 C20-94 34-98 48-94 C44-84 38-78 28-74 C38-70 46-62 52-52 C34-46 16-46 0-62Z'));
    },
  },
  pear: {
    name: 'Pear', bio: 'All hips. No shame.', c: '#cfdc3a', d: '#96a91d', l: '#eef58f',
    face: [0, 14], legY: 90, arm: [66, 38],
    body: P('M0-84 C26-84 34-62 38-38 C44-10 78 8 78 46 C78 80 42 96 0 96 C-42 96-78 80-78 46 C-78 8-44-10-38-38 C-34-62-26-84 0-84Z'),
    extra(g) { g.strokeStyle = '#6b4312'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke(P('M0-82 C0-94 4-102 10-108')); leaf(g, 6, -94, -0.4, 1); g.fillStyle = '#96a91d'; for (const [x, y] of [[-48, 50], [50, 44], [-30, 78], [36, 74], [56, 62]]) circ(g, x, y, 3); },
  },
  melon: {
    name: 'Watermelon', bio: 'Requires both hands.', c: '#2f9c4b', d: '#17652f', l: '#7fd07b',
    face: [0, 4], legY: 84, arm: [86, 14],
    body: P('M0-88 C56-88 96-48 96 0 C96 52 54 88 0 88 C-54 88-96 52-96 0 C-96-48-56-88 0-88Z'),
    pat(g) { g.strokeStyle = '#17652f'; g.lineWidth = 13; g.lineJoin = 'round'; g.stroke(P('M-62-80 C-86-30-60-10-78 20 C-84 50-64 70-58 84')); g.stroke(P('M62-80 C86-30 60-10 78 20 C84 50 64 70 58 84')); g.lineWidth = 9; g.stroke(P('M0-92 L-6-74 L6-62 L0-50')); g.stroke(P('M-20 92 L-14 72 L-22 60')); g.stroke(P('M22 92 L16 74 L24 62')); },
  },
  blueberry: {
    name: 'Blueberry', bio: 'Small. Compensates.', c: '#4169e0', d: '#2440a4', l: '#8fb0ff',
    face: [0, 12], legY: 76, arm: [70, 14],
    body: P('M0-70 C46-70 78-38 78 6 C78 50 44 80 0 80 C-44 80-78 50-78 6 C-78-38-46-70 0-70Z'),
    extra(g) { g.fillStyle = '#1b2f80'; g.fill(P('M-34-62 L-26-84 L-12-72 L0-90 L12-72 L26-84 L34-62 C20-48-20-48-34-62Z')); },
  },
  kiwi: {
    name: 'Kiwi', bio: 'Refuses to wax.', c: '#a9773f', d: '#73491d', l: '#d2a468',
    face: [0, 0], legY: 74, arm: [82, 10],
    body: P('M0-76 C52-76 90-44 90 0 C90 46 52 76 0 76 C-52 76-90 46-90 0 C-90-44-52-76 0-76Z'),
    extra(g) { g.strokeStyle = '#5a3713'; g.lineWidth = 3.4; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = i * 2.399, r = 88 * Math.sqrt(i / 46), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.82; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 10); g.stroke(); } },
  },
  chilli: {
    name: 'Chilli', bio: 'Burns twice.', c: '#f0402b', d: '#b01a16', l: '#ff8f6b',
    face: [-6, -26], legY: 70, arm: [40, 6],
    body: P('M-44-66 C-24-82 18-82 36-62 C50-34 46 0 38 26 C28 60 46 84 74 92 C36 106-6 92-22 58 C-34 30-56-20-44-66Z'),
    extra(g) { g.fillStyle = '#3f8f3c'; g.fill(P('M-50-58 C-46-80-24-84-10-82 C-14-96-8-106 2-112 L12-106 C4-98 4-92 6-82 C24-82 40-74 42-56 C30-64 22-64 14-54 C4-66-10-66-18-54 C-28-66-38-66-50-58Z')); },
  },
  coconut: {
    name: 'Coconut', bio: 'Hard outside. Bring a hammer.', c: '#8a5a3a', d: '#583320', l: '#b98660',
    face: [0, 8], legY: 80, arm: [80, 16],
    body: P('M0-80 C50-80 86-46 86 2 C86 50 50 84 0 84 C-50 84-86 50-86 2 C-86-46-50-80 0-80Z'),
    extra(g) { g.strokeStyle = '#4a2a18'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 15), x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(x * 70, y * 66 + 2); g.lineTo(x * 98 + (i % 3 - 1) * 6, y * 98 + (i % 2) * 8); g.stroke(); } },
  },
  orange: {
    name: 'Orange', bio: 'Insists on being peeled slowly.', c: '#ff8412', d: '#d85a00', l: '#ffc072',
    face: [0, 6], legY: 80, arm: [76, 14],
    body: P('M0-78 C48-78 82-46 82 2 C82 50 48 84 0 84 C-48 84-82 50-82 2 C-82-46-48-78 0-78Z'),
    extra(g) { g.fillStyle = '#d85a00'; for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 74 * Math.sqrt((i + 4) / 26); circ(g, Math.cos(a) * r, 3 + Math.sin(a) * r, 2.7); } leaf(g, 2, -78, -0.35, 1.25); g.fillStyle = '#4b7a22'; circ(g, 0, -76, 8); },
  },
  dragonfruit: {
    name: 'Dragonfruit', bio: 'All looks. No taste.', c: '#f0389a', d: '#b1156b', l: '#ff96cb',
    face: [0, 10], legY: 84, arm: [66, 18],
    body: P('M0-74 C40-74 70-36 70 12 C70 60 40 90 0 90 C-40 90-70 60-70 12 C-70-36-40-74 0-74Z'),
    pre(g) { g.fillStyle = '#9ccc3c'; g.fill(P('M-10-66 C-30-80-34-96-32-112 C-16-104-8-94-2-80 C2-98 14-110 28-114 C30-96 24-78 10-66Z')); g.fill(P('M-62-20 C-84-30-94-44-98-60 C-78-60-62-52-52-40Z')); g.fill(P('M62-20 C84-30 94-44 98-60 C78-60 62-52 52-40Z')); g.fill(P('M-66 28 C-88 26-100 16-108 2 C-88-4-74 0-62 8Z')); g.fill(P('M66 28 C88 26 100 16 108 2 C88-4 74 0 62 8Z')); },
    extra(g) { g.fillStyle = '#b1156b'; for (const [x, y] of [[-40, -30], [40, -32], [-48, 46], [46, 48], [0, 74], [0, -56]]) { g.beginPath(); g.moveTo(x - 13, y); g.quadraticCurveTo(x, y - 20, x + 13, y); g.quadraticCurveTo(x, y - 4, x - 13, y); g.fill(); } },
  },
};
export const FRUIT_KEYS = Object.keys(FRUITS);
// Staff. Not playable.
FRUITS.durian = {
  name: 'Gary', bio: '', c: '#b9b23a', d: '#7d7a1d', l: '#e3dd78', face: [0, 6], legY: 80, arm: [84, 14],
  body: P(Array.from({ length: 44 }, (_, i) => { const a = i / 44 * TAU, r = i % 2 ? 84 : 103; return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.92).toFixed(1)}`; }).join(' ') + 'Z'),
  pat(g) { g.fillStyle = '#7d7a1d'; for (let i = 0; i < 40; i++) { const a = i * 2.399, r = 84 * Math.sqrt((i + 2) / 42), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.9; g.beginPath(); g.moveTo(x - 8, y + 6); g.lineTo(x, y - 9); g.lineTo(x + 8, y + 6); g.fill(); } },
  extra(g) { g.strokeStyle = '#6b4312'; g.lineWidth = 12; g.lineCap = 'round'; g.stroke(P('M0-94 L4-112')); },
};
FRUITS.broccoli = {
  name: 'Officer Floret', bio: '', c: '#9ccb5a', d: '#6a9a33', l: '#cfeb9b', face: [0, 14], legY: 88, arm: [46, 34],
  body: P('M-34-30 L34-30 C40 10 48 40 52 92 L-52 92 C-48 40-40 10-34-30Z'),
  extra(g) { g.fillStyle = '#2f7d3a'; for (const [x, y, r] of [[-58, -34, 28], [58, -34, 28], [-34, -56, 32], [34, -56, 32], [0, -48, 36], [-22, -26, 20], [24, -26, 20]]) circ(g, x, y, r); g.fillStyle = '#4e9d4a'; for (const [x, y, r] of [[-62, -42, 9], [-38, -70, 10], [30, -70, 10], [54, -42, 9]]) circ(g, x, y, r);
    g.fillStyle = '#1b2f80'; g.fill(P('M-50-74 C-50-104 50-104 50-74 L44-60 L-44-60Z')); g.fillStyle = '#101b4d'; g.fill(P('M-48-62 Q0-44 48-62 L56-50 Q0-32-56-50Z')); g.fillStyle = '#ffc21a'; circ(g, 0, -78, 9); },
};

function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function leaf(g, x, y, rot, s) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = '#46a03c'; g.fill(P('M0 0 C10-26 34-34 58-26 C46-4 24 8 0 0Z'));
  g.strokeStyle = '#2c6f2a'; g.lineWidth = 3; g.stroke(P('M4-3 C20-12 34-18 50-22')); g.restore();
}

// ---------- baked sprites ----------
const S = 2, BOX = 320;
const cache = new Map();
export function sprite(kind) {
  let c = cache.get(kind); if (c) return c;
  const f = FRUITS[kind] || FRUITS.orange;
  const art = document.createElement('canvas'); art.width = art.height = BOX * S;
  const g = art.getContext('2d'); g.scale(S, S); g.translate(BOX / 2, BOX / 2);
  if (f.pre) f.pre(g);
  g.fillStyle = f.c; g.fill(f.body);
  g.save(); g.clip(f.body);
  // two-tone shade the way a crate label is printed: a flat darker crescent and a flat highlight
  g.fillStyle = f.d; g.beginPath(); g.rect(-200, -200, 400, 400); g.ellipse(-22, -20, 104, 112, 0.3, 0, TAU, true); g.fill('evenodd');
  if (f.pat) f.pat(g);
  g.restore();
  if (f.extra) f.extra.call(f, g);
  g.save(); g.clip(f.body); g.fillStyle = f.l; g.globalAlpha = 0.85;
  g.beginPath(); g.ellipse(f.face[0] - 42, f.face[1] - 40, 9, 19, 0.7, 0, TAU); g.fill(); circ(g, f.face[0] - 52, f.face[1] - 14, 5); g.restore();
  // die-cut border: stamp the silhouette around in paper colour
  c = document.createElement('canvas'); c.width = c.height = BOX * S;
  const h = c.getContext('2d'); const sil = tint(art, PAPER);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; h.drawImage(sil, Math.cos(a) * 9 * S, Math.sin(a) * 9 * S); }
  h.drawImage(art, 0, 0);
  cache.set(kind, c); return c;
}
function tint(src, col) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c;
}
const silCache = new Map();
function silhouette(kind, col) { const k = kind + col; if (!silCache.has(k)) silCache.set(k, tint(sprite(kind), col)); return silCache.get(k); }

// ---------- live character ----------
// o: { x, y (feet), s (height in px of 200 units), kind, t, face:'idle|happy|scared|dead|mad|smug|drunk|sleep|ooh',
//      look:[-1..1,-1..1], rot, sx, sy, walk (phase), flip, arms:[lx,ly,rx,ry], hold(g), limbs, tintCol, seed }
export function drawFruit(g, o) {
  const f = FRUITS[o.kind] || FRUITS.orange, k = (o.s || 200) / 200, t = o.t || 0, seed = o.seed || 0;
  const breathe = Math.sin(t * 3 + seed * 1.7) * 0.018;
  const sx = (o.sx ?? 1) * (1 + breathe), sy = (o.sy ?? 1) * (1 - breathe);
  g.save(); g.translate(o.x, o.y); g.scale(k * (o.flip ? -1 : 1), k); if (o.rot) g.rotate(o.rot * (o.flip ? -1 : 1));
  const legs = o.limbs !== false, legLen = legs ? 34 : 0, bodyY = -legLen - f.legY;
  if (legs) {
    const w = o.walk; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const side of [-1, 1]) {
      const ph = w == null ? 0 : Math.sin(w + (side > 0 ? Math.PI : 0)), lift = w == null ? 0 : Math.max(0, Math.cos(w + (side > 0 ? Math.PI : 0)));
      const hx = side * 20 + f.face[0] * 0.3, fx = hx + side * 5 + ph * 24, fy = -5 - lift * 18;
      g.strokeStyle = PAPER; g.lineWidth = 17; seg(g, hx, -legLen - 14, fx, fy);
      g.strokeStyle = INK; g.lineWidth = 8; seg(g, hx, -legLen - 14, fx, fy);
      g.fillStyle = INK; g.beginPath(); g.ellipse(fx + 7, fy + 1, 15, 8, 0, 0, TAU); g.fill();
    }
  }
  g.translate(0, bodyY * sy); g.scale(sx, sy);
  const arms = o.arms || [-f.arm[0] - 26, f.arm[1] + 30 + Math.sin(t * 3 + seed) * 4, f.arm[0] + 26, f.arm[1] + 30 - Math.sin(t * 3 + seed) * 4];
  const drawArm = (side) => {
    const ax = side * f.arm[0] * 0.86, ay = f.arm[1], hx = side < 0 ? arms[0] : arms[2], hy = side < 0 ? arms[1] : arms[3];
    const mx = (ax + hx) / 2 + side * 8, my = (ay + hy) / 2 + 12;
    for (const [col, w] of [[PAPER, 16], [INK, 8]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, hx, hy); g.stroke(); }
    g.fillStyle = INK; circ(g, hx, hy, 13); g.fillStyle = PAPER; circ(g, hx, hy, 9);
  };
  if (legs) drawArm(-1);
  g.drawImage(sprite(o.kind), -BOX / 2, -BOX / 2, BOX, BOX);
  if (o.tintCol) { g.globalAlpha = o.tintA ?? 0.5; g.drawImage(silhouette(o.kind, o.tintCol), -BOX / 2, -BOX / 2, BOX, BOX); g.globalAlpha = 1; }
  drawFace(g, f.face[0], f.face[1], o.face || 'idle', t + seed * 0.9, o.look || [0, 0]);
  if (o.hold) { g.save(); g.translate(arms[2], arms[3]); o.hold(g); g.restore(); }
  if (legs) drawArm(1);
  g.restore();
}
function seg(g, a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }

export function drawFace(g, x, y, mood, t, look) {
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  const blink = (t % 3.7) < 0.12; const ex = 21, ey = -6, er = 17;
  if (mood === 'dead') {
    g.strokeStyle = INK; g.lineWidth = 7; for (const s of [-1, 1]) { seg(g, s * ex - 9, ey - 9, s * ex + 9, ey + 9); seg(g, s * ex + 9, ey - 9, s * ex - 9, ey + 9); }
    g.beginPath(); g.moveTo(-14, 28); g.quadraticCurveTo(0, 16, 14, 28); g.stroke();
    g.fillStyle = '#ff6f86'; g.beginPath(); g.ellipse(10, 34, 7, 11, 0.2, 0, TAU); g.fill(); g.restore(); return;
  }
  const lid = { idle: 0.32, happy: 0, scared: -1, mad: 0.4, smug: 0.52, drunk: 0.58, sleep: 1, ooh: -1 }[mood] ?? 0.3;
  for (const s of [-1, 1]) {
    const cx = s * ex, r = mood === 'scared' || mood === 'ooh' ? er + 4 : er;
    if (lid === 1 || blink) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(cx, ey - 2, 13, 0.25, Math.PI - 0.25); g.stroke(); continue; }
    g.fillStyle = INK; circ(g, cx, ey, r + 4); g.fillStyle = '#fff'; circ(g, cx, ey, r);
    g.save(); g.beginPath(); g.arc(cx, ey, r, 0, TAU); g.clip();
    const pr = mood === 'scared' ? 5.5 : 9; g.fillStyle = INK; circ(g, cx + look[0] * 8, ey + 2 + look[1] * 8, pr); g.fillStyle = '#fff'; circ(g, cx + look[0] * 8 - 3, ey - 1 + look[1] * 8, 2.8);
    if (lid > 0) { // heavy eyelids: this whole cast is three drinks in
      g.fillStyle = INK; const droop = mood === 'drunk' && s > 0 ? 8 : 0, ang = mood === 'mad' ? s * -0.42 : mood === 'smug' ? s * 0.16 : 0;
      g.translate(cx, ey - r + lid * 2 * r + droop); g.rotate(ang); g.fillRect(-40, -60, 80, 60);
    } g.restore();
  }
  if (mood === 'mad' || mood === 'scared') { g.strokeStyle = INK; g.lineWidth = 7; for (const s of [-1, 1]) { const q = mood === 'mad' ? 1 : -1; seg(g, s * (ex + 14), ey - 28 - 4 * q, s * (ex - 11), ey - 26 + 7 * q); } }
  g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = INK; g.beginPath();
  if (mood === 'happy') { g.moveTo(-18, 21); g.quadraticCurveTo(0, 25, 18, 21); g.quadraticCurveTo(14, 45, 0, 45); g.quadraticCurveTo(-14, 45, -18, 21); g.fill(); g.fillStyle = '#ff6f86'; g.beginPath(); g.ellipse(0, 39, 8, 5, 0, 0, TAU); g.fill(); }
  else if (mood === 'scared') { g.moveTo(-15, 32); for (let i = 0; i < 6; i++) g.lineTo(-15 + (i + 1) * 5, 32 + (i % 2 ? 4 : -4)); g.stroke(); }
  else if (mood === 'ooh') { g.ellipse(0, 31, 9, 12, 0, 0, TAU); g.fill(); }
  else if (mood === 'mad') { g.moveTo(-14, 32); g.quadraticCurveTo(0, 22, 14, 32); g.stroke(); }
  else if (mood === 'smug') { g.moveTo(-10, 28); g.quadraticCurveTo(8, 32, 18, 20); g.stroke(); }
  else if (mood === 'drunk') { g.moveTo(-14, 27); g.quadraticCurveTo(-7, 35, 0, 28); g.quadraticCurveTo(7, 21, 14, 29); g.stroke(); }
  else if (mood === 'sleep') { g.ellipse(0, 29, 7, 5 + Math.sin(t * 2) * 2, 0, 0, TAU); g.fill(); }
  else { g.moveTo(-13, 26); g.quadraticCurveTo(0, 36, 13, 26); g.stroke(); }
  g.fillStyle = 'rgba(255,60,90,.34)'; g.beginPath(); g.ellipse(-43, 17, 10, 6.5, 0, 0, TAU); g.ellipse(43, 17, 10, 6.5, 0, 0, TAU); g.fill();
  g.restore();
}
// One half of a sliced fruit. side -1 = top-left half, 1 = bottom-right half.
export function drawHalf(g, kind, side, x, y, s, rot) {
  const f = FRUITS[kind], k = s / 200; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
  g.save(); g.beginPath(); if (side < 0) { g.moveTo(-160, 60); g.lineTo(160, -60); g.lineTo(160, -200); g.lineTo(-160, -200); } else { g.moveTo(-160, 60); g.lineTo(160, -60); g.lineTo(160, 200); g.lineTo(-160, 200); } g.clip();
  g.drawImage(sprite(kind), -BOX / 2, -BOX / 2, BOX, BOX); drawFace(g, f.face[0], f.face[1], 'dead', 0, [0, 0]); g.restore();
  g.save(); g.clip(f.body); g.strokeStyle = f.l; g.lineWidth = 18; seg(g, -160, 60, 160, -60); g.restore(); g.restore();
}
