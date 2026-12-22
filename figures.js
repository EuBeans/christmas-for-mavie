// The small figures in the snow: a dancer, a partner, and a dog. A simple 3D skeleton, drawn flat, with the
// page's characters laid over it. Only functions here; tree.js decides where and when they appear.
"use strict"
const BEATS = 2.45                                                      // counts per second; a phrase is 16 counts
const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }
const blend = (a, b, v) => a.map((n, i) => n + (b[i] - n) * v)
// the basic step, count by count: 1 forward, 2 replace, 3 close, 4 hold, 5 back, 6 replace, 7 close, 8 hold
const STEP = { left: [13, 13, 0, 0, 0, 0, 0, 0], right: [0, 0, 0, 0, -13, -13, 0, 0], weight: [1, -1, 1, 1, -1, 1, -1, -1], body: [6, 1, 0, 0, -6, -1, 0, 0] }
const LIFT = { left: [1, 0, 1, 0, 0, 0.5, 0, 0], right: [0, 0.5, 0, 0, 1, 0, 1, 0] }
function at(row, b) { const i = Math.floor(b) & 7; return row[(i + 7) & 7] + (row[i] - row[(i + 7) & 7]) * smooth((b % 1) / 0.6) }
const lift = (row, b) => row[Math.floor(b) & 7] * Math.sin(Math.PI * Math.min(1, (b % 1) / 0.6))
const turning = (b) => { const c = ((b % 16) + 16) % 16; return c >= 12 ? (c - 12) / 3.2 : 0 }        // counts 5-6-7 of every second bar

function bend(a, b, len, pole) {                                        // elbow or knee between two points
  const d = b.map((v, i) => v - a[i]), n = Math.hypot(...d) || 1, reach = Math.min(n, len * 1.98), u = d.map((v) => v / n)
  const dot = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], q = pole.map((v, i) => v - u[i] * dot), m = Math.hypot(...q) || 1, h = Math.sqrt(len * len - reach * reach / 4)
  return [u.map((v, i) => a[i] + v * reach / 2 + q[i] / m * h), u.map((v, i) => a[i] + v * reach)]
}
function pose(p) {                                                      // p: x, yaw, b (count), man, spin (0..1)
  const b = ((p.b % 8) + 8) % 8, c = Math.cos(p.yaw), s = Math.sin(p.yaw), w = at(STEP.weight, b), z = at(STEP.body, b), k = p.still ? 0 : 1 - 0.9 * Math.sin(Math.PI * smooth(p.spin || 0))
  const P = (X, Y, Z) => [p.x + X * c + Z * s, Y, Z * c - X * s], tall = p.man ? 1.07 : 1, sway = p.man ? 1.4 : 2.9, dip = Math.abs(Math.sin(Math.PI * (b % 1))) * 1.1
  const hip = [w * sway, (49 - Math.abs(z) * 0.32) * tall - dip, z * k], wide = p.man ? 4.6 : 4, chest = [-w * 0.9, (p.man ? 80 : 79) * tall - dip, z * k * 0.9]
  const feet = [["left", 1], ["right", -1]].map(([n, e]) => P(e * wide, 2.6 + lift(LIFT[n], b) * 4, at(STEP[n], b) * k))
  const hips = [1, -1].map((e) => P(hip[0] + e * wide, hip[1], hip[2])), arms = [1, -1].map((e) => P(chest[0] + e * (p.man ? 9.6 : 7.2), chest[1] - (e * w > 0 ? 0.9 : 0), chest[2]))
  return { P, c, s, w, z: z * k, tall, dip, feet, hips, arms, legs: feet.map((f, i) => bend(hips[i], f, 24.6 * tall, P(0, 6, 40).map((v, j) => v - P(0, 0, 0)[j]))), hip: P(...hip), chest: P(...chest), neck: P(chest[0], chest[1] + 4, chest[2]), head: P(chest[0] * 0.4, chest[1] + 14, chest[2] + 1.2) }
}
const flat = (v) => [v[0], -v[1] + v[2] * 0.2]
function limb(g, color, w, ...pts) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); pts.forEach((v, i) => g[i ? "lineTo" : "moveTo"](...flat(v))); g.stroke() }
function ball(g, color, v, a, b = a) { const [x, y] = flat(v); g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill() }

function person(g, p, hands) {
  const q = pose(p), { P, c, s } = q, SKIN = p.man ? "#d79c70" : "#e2a87e", SHADE = p.man ? "#b97c52" : "#c4855c", HAIR = p.man ? "#4b3226" : "#5a3524", mid = q.chest[2]
  const side = (n, m) => n * Math.abs(c) + m * Math.abs(s)
  const arm = (i) => {
    const [e, h] = bend(q.arms[i], hands(q)[i], 15.4 * q.tall, P(i ? -14 : 14, -16, -8).map((v, j) => v - P(0, 0, 0)[j])), far = q.arms[i][2] < mid
    if (p.man) { limb(g, far ? "#cfc6b4" : "#fff8ea", 5, q.arms[i], e); limb(g, far ? "#cfc6b4" : "#f5ecda", 4.4, e, blend(e, h, 0.55)); limb(g, SKIN, 3.4, blend(e, h, 0.55), h) }
    else { limb(g, far ? SHADE : SKIN, 3.6, q.arms[i], e, h); ball(g, "#e5253f", blend(q.arms[i], e, 0.12), 3, 2.6) }
    ball(g, far ? SHADE : SKIN, h, 2.3)
  }
  const leg = (i) => {
    const [knee, foot] = q.legs[i], far = q.feet[i][2] < q.feet[1 - i][2], toe = blend(foot, foot.map((v, j) => v + P(0, 0, 6)[j] - P(0, 0, 0)[j]), 1)
    if (p.man) { limb(g, far ? "#3d4668" : "#56618c", 7, q.hips[i], knee, blend(knee, foot, 0.9)); limb(g, "#6a4a3a", 4, foot, toe) }
    else { limb(g, far ? SHADE : SKIN, 4.6, q.hips[i], knee); limb(g, far ? SHADE : SKIN, 3.7, knee, foot); limb(g, "#ff3148", 3, blend(foot, toe, -0.25), toe); limb(g, "#ff3148", 1.2, blend(foot, toe, -0.25), blend(foot, toe, -0.25).map((v, j) => j === 1 ? v - 2.6 : v)) }
  }
  g.lineCap = g.lineJoin = "round"
  const order = [0, 1].sort((a, b) => q.arms[a][2] - q.arms[b][2]), legs = [0, 1].sort((a, b) => q.feet[a][2] - q.feet[b][2]), back = P(0, 0, -1)[2] - P(0, 0, 0)[2] > 0.15
  const tail = () => {                                                  // long hair, a little behind the movement
    const late = pose({ ...p, b: p.b - 0.35 }), swing = (p.flare || 0) * 7, root = flat(P(0, q.head[1] + 1, q.z - 5)), [x, y] = flat(late.P(0, q.head[1] - 19 + swing, late.z - 9 - swing)), m = [(root[0] + x) / 2 - s * 4, (root[1] + y) / 2 - 1]
    for (const [col, w] of [[HAIR, 8], ["#7d4c33", 2.2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...root); g.quadraticCurveTo(m[0], m[1], x, y); g.stroke() }
  }
  if (!p.man && !back) tail()
  arm(order[0])
  const [hx, hy] = flat(q.hip), [cx, cy] = flat(q.chest)
  if (p.man) {
    legs.forEach(leg); const a = side(10, 5), b = side(6.6, 4.6)
    const f = g.createLinearGradient(cx - a, 0, cx + a, 0); f.addColorStop(0, "#fffaf0"); f.addColorStop(1, "#cbbfa9"); g.fillStyle = f
    g.beginPath(); g.moveTo(cx - a * 0.55, cy - 3); g.lineTo(cx + a * 0.55, cy - 3); g.quadraticCurveTo(cx + a * 1.1, cy - 1, cx + a, cy + 6); g.quadraticCurveTo(cx + a * 0.95, cy + 16, hx + b, hy + 2); g.lineTo(hx - b, hy + 2); g.quadraticCurveTo(cx - a * 0.95, cy + 16, cx - a, cy + 6); g.quadraticCurveTo(cx - a * 1.1, cy - 1, cx - a * 0.55, cy - 3); g.fill()
    g.strokeStyle = "rgba(120,105,85,.4)"; g.lineWidth = 0.9; g.beginPath(); g.moveTo(cx + s * 4, cy + 6); g.lineTo(hx + s * 2.5, hy); g.stroke()
    g.strokeStyle = "#7a2230"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(hx - b, hy + 1.4); g.lineTo(hx + b, hy + 1.4); g.stroke()
    if (!back) { g.fillStyle = SKIN; g.beginPath(); g.moveTo(cx - 3 + s * 3, cy - 3); g.lineTo(cx + 3 + s * 3, cy - 3); g.lineTo(cx + s * 4, cy + 7); g.fill() }
  } else {
    const fl = p.flare || 0, late = flat(pose({ ...p, b: p.b - 0.4 }).hip), wy = (cy * 0.36 + hy * 0.64) - 3, wx = cx * 0.36 + hx * 0.64, r = 14 + fl * 13, hem = hy + 19 - fl * 8.5, mx = hx + (late[0] - hx) * 1.6, ww = side(5, 4)
    const wave = (a) => [mx + r * Math.cos(a) * (1 + 0.05 * Math.sin(a * 6 + p.yaw * 4)), hem + r * 0.3 * Math.sin(a) + Math.sin(a * 9 + p.yaw * 5 + p.b * 0.8) * (1.1 + fl)]
    g.fillStyle = "#6d0c1f"; g.beginPath(); for (let i = 0; i <= 28; i++) g[i ? "lineTo" : "moveTo"](...wave(i / 28 * 2 * Math.PI)); g.fill()
    legs.forEach(leg)
    const f = g.createLinearGradient(mx - r, 0, mx + r, 0); f.addColorStop(0, "#ff5560"); f.addColorStop(0.45, "#e2203a"); f.addColorStop(1, "#a30f28")
    g.fillStyle = f; g.beginPath(); g.moveTo(wx - ww, wy); g.quadraticCurveTo(hx - 9 - fl * 5, hy - 2 - fl * 3, ...wave(Math.PI)); for (let i = 1; i <= 24; i++) g.lineTo(...wave(Math.PI * (1 - i / 24))); g.quadraticCurveTo(hx + 9 + fl * 5, hy - 2 - fl * 3, wx + ww, wy); g.closePath(); g.fill()
    g.strokeStyle = "rgba(90,4,22,.55)"; g.lineWidth = 1; for (const a of [0.24, 0.42, 0.6, 0.78]) { const e = wave(Math.PI * a); g.beginPath(); g.moveTo(wx + Math.cos(Math.PI * a) * ww * 0.7, wy + 3); g.quadraticCurveTo((hx + e[0]) / 2 + Math.cos(Math.PI * a) * 3, hy + 4, ...e); g.stroke() }
    g.strokeStyle = "#ff9a8c"; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i <= 24; i++) g[i ? "lineTo" : "moveTo"](...wave(Math.PI * i / 24)); g.stroke()
    const a = side(7, 4.2), d = g.createLinearGradient(cx - a, 0, cx + a, 0); d.addColorStop(0, "#ff4d5c"); d.addColorStop(1, "#b81430")
    g.fillStyle = back ? SHADE : SKIN; g.beginPath(); g.moveTo(cx - a, cy); g.quadraticCurveTo(cx, cy - 5, cx + a, cy); g.lineTo(cx + a * 0.8, cy + 8); g.lineTo(cx - a * 0.8, cy + 8); g.fill()
    g.fillStyle = d; g.beginPath(); g.moveTo(cx - a, cy + 1); g.quadraticCurveTo(cx - a * 0.4, cy + 6, cx, cy + (back ? 9 : 7)); g.quadraticCurveTo(cx + a * 0.4, cy + 6, cx + a, cy + 1); g.quadraticCurveTo(cx + a * 0.9, cy + 12, wx + ww, wy + 1); g.lineTo(wx - ww, wy + 1); g.quadraticCurveTo(cx - a * 0.9, cy + 12, cx - a, cy + 1); g.fill()
  }
  limb(g, SHADE, 4.2, P(0, q.chest[1], q.z), q.head)
  ball(g, HAIR, q.head.map((v, j) => v + (P(0, 1.2, -1.4)[j] - P(0, 0, 0)[j])), 7.1, 7.4)
  if (!back) {
    const [x, y] = flat(q.head); g.fillStyle = SKIN; g.beginPath(); g.ellipse(x + s * 1.9, y + 1.2, 4.6 + 0.5 * Math.abs(c), 5.8, 0, 0, 7); g.fill()
    g.fillStyle = "#3a1f18"; for (const e of [-1, 1]) { const ex = x + s * 4 + e * 2.1 * Math.abs(c); g.beginPath(); g.arc(ex, y + 0.8, 0.75, 0, 7); g.fill() }
    g.strokeStyle = p.man ? "#8a4a3a" : "#c8203a"; g.lineWidth = 1; g.beginPath(); g.arc(x + s * 3.8, y + 2.8, 1.8, 0.35, Math.PI - 0.35); g.stroke()
    g.fillStyle = HAIR; g.beginPath(); g.ellipse(x + s * 0.8, y - 4, 5.9, 3, -0.25 * (p.man ? 1 : -1), 0, 7); g.fill()
  }
  if (!p.man) { const f = P(5.6, q.head[1] + 3, q.z + 1.5); if (f[2] > q.head[2] - 3.5) { ball(g, "#ff3b50", f, 2.7); ball(g, "#ffd257", f, 0.9) } if (back) tail() }
  arm(order[1])
}

// The dancer alone, or with a partner once `joined` rises from 0 to 1. Origin is the snow under her feet.
function dance(g, t, joined, still) {
  const near = Math.min(1, joined / 0.7), hold = smooth((joined - 0.7) / 0.3), b = still ? 0.55 : t * BEATS, raw = still ? 0 : turning(b), spin = smooth(raw), up = Math.sin(Math.PI * Math.min(1, raw)) ** 0.6
  const gap = 27, flare = still ? 0.28 : 0.14 + 0.1 * Math.sin(b * Math.PI) ** 2 + 0.95 * Math.sin(Math.PI * smooth(raw / 1.15)), her = { x: -hold * gap / 2, yaw: 0.42 * (1 - hold) + 1.02 * hold + spin * 2 * Math.PI, b, spin: raw ? spin : 0, flare }
  const him = { x: (1 - hold) * 30 + hold * gap / 2 + (1 - smooth(near)) * 95, yaw: -1.02, b: still ? 4.55 : b + 4, man: true, spin: 0 }
  const joint = blend([0, 70, 13], [her.x + 3, 111, 4], up), lead = pose(him), hers = pose(her)
  const alone = (q) => { const { P, w } = q; return [blend(P(14, 60 + 5 * w, 11 - 5 * w), P(9, 61, 11), up), blend(P(-14, 60 - 5 * w, 11 + 5 * w), P(-2, 109, 3), up)] }
  const drawHim = () => person(g, him, (q) => { const rest = [q.P(12, 56 + 4 * q.w, 9), q.P(-12, 56 - 4 * q.w, 9)]; return [blend(rest[0], joint, hold), blend(rest[1], blend([her.x + 3, 66, -5], rest[1], up), hold)] })
  const drawHer = () => person(g, her, (q) => { const own = alone(q); return [blend(own[0], blend([lead.arms[1][0] - 1, lead.arms[1][1], lead.arms[1][2]], own[0], up), hold), blend(own[1], joint, hold)] })
  if (joined > 0) drawHim()
  drawHer(); return hers
}
// one frame on its own small canvas, so the characters stay inside the figures
const stages = new Map()
function drawDance(to, id, x, y, size, ratio, t, joined, still) {
  const k = size / 100, W = 250, H = 134, w = Math.ceil(W * k * ratio), h = Math.ceil(H * k * ratio); let s = stages.get(id)
  if (!s || s.c.width !== w || s.c.height !== h) {
    s = { c: canvas(w, h), tile: canvas(w, h) }; stages.set(id, s); const g = pen(s.tile, k * ratio); g.font = `700 7px ${MONO}`; g.fillStyle = "#fff"; seed = 61
    for (let j = 3; j < H; j += 5) for (let i = 2; i < W; i += 4.2) g.fillText(pick("%&@*:"), i, j)
  }
  const g = s.c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k * ratio, 0, 0, k * ratio, 90 * k * ratio, 122 * k * ratio)
  dance(g, t, joined, still)
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.17; g.drawImage(s.tile, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"
  to.drawImage(s.c, x - 90 * k, y - 122 * k, W * k, H * k)
}

function drawDog(size, ratio) {                                         // head and paws, twice: quiet, and pleased. Board is 100 by 100
  return [false, true].map((glad) => {
    const c = canvas(size * ratio, size * ratio), g = pen(c, size * ratio / 100); g.lineCap = g.lineJoin = "round"
    const shape = (color, d) => { g.fillStyle = color; g.fill(new Path2D(d)) }, dot = (color, x, y, a, b = a, r = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill() }, both = (f) => { f(); g.save(); g.translate(100, 0); g.scale(-1, 1); f(); g.restore() }
    shape("#f4f1ea", "M20 100C18 78 30 66 50 66C70 66 82 78 80 100Z")                                                  // ruff
    shape("#93a0b8", "M50 8C70 8 81 22 80 42C80 60 66 76 50 76C34 76 20 60 20 42C19 22 30 8 50 8Z")
    shape("#444d63", "M58 10C70 11 79 20 80 36C72 40 64 34 60 26C58 20 56 14 58 10Z"); dot("#525c75", 30, 27, 7, 5, 0.6); dot("#444d63", 26, 42, 3.4, 4.6); dot("#525c75", 73, 48, 3, 4)
    both(() => { shape("#c9773f", "M23 50C28 48 36 53 38 62C38 68 35 71 31 68C26 63 23 57 23 50Z"); dot("#c9773f", 35, 30, 4, 2.4, -0.4) })
    shape("#fbf8f1", "M47 8H53C54 22 55 32 58 42C66 50 68 60 62 69C57 75 43 75 38 69C32 60 34 50 42 42C45 32 46 22 47 8Z")
    both(() => { shape("#39415a", "M29 13C20 8 11 12 8 24C6 35 9 44 15 47C20 42 24 32 33 22Z"); shape("#5a6580", "M27 15C20 12 14 16 12 25C11 32 12 38 15 41C18 36 21 28 28 21Z") })
    for (const [x, iris] of [[36, "#9bdcff"], [64, "#8a5228"]]) { dot("#20243a", x, 39, 5.6, 5.4); dot(iris, x, 39, 4.1); dot("#0b0d18", x, 39.3, 2.2); dot("#fff", x + 1.5, 37.4, 1.2) }
    shape("#22253a", "M43 52C43 49 57 49 57 52C57 57 52 60 50 60C48 60 43 57 43 52Z"); dot("#7c84a4", 47.6, 52.6, 1.7, 0.9)
    g.strokeStyle = "#3a3d55"; g.lineWidth = 1.9
    if (glad) { shape("#5a1d2a", "M41 64C45 67 55 67 59 64C59 73 41 73 41 64Z"); shape("#ff8693", "M45 67H55C57 80 53 85 50 85C47 85 43 80 45 67Z") }
    g.stroke(new Path2D("M50 60V63M40 62C43 67 48 66 50 63C52 66 57 67 60 62"))
    both(() => { shape("#fbf8f1", "M20 88C20 82 38 82 38 88V100H20Z"); g.lineWidth = 1.3; g.stroke(new Path2D("M26 90V97M32 90V97")) })
    seed = 77; g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.2; g.fillStyle = "#0d1022"; g.font = `700 9px ${MONO}`
    for (let y = 4; y < 100; y += 7) for (let x = 3; x < 100; x += 6) if (Math.hypot(x - 36, y - 39) > 8 && Math.hypot(x - 64, y - 39) > 8) g.fillText(pick("%&:'"), x, y)
    return c
  })
}

// ---------- small drawings on the cards ----------
// Each takes a pen already scaled to a board of the size in ART, and the time in seconds.
const ART = { medal: [100, 100], glass: [100, 116], balance: [220, 118] }
const DRAW = {
  medal(g, t) {                                                         // a ribbon, a gold disc, a tick
    const sway = Math.sin(t * 1.4) * 0.04; g.translate(50, 8); g.rotate(sway); g.translate(-50, -8)
    for (const [c, d] of [["#a81d2f", "M30 4L50 46L42 58L14 12Z"], ["#e2354a", "M70 4L50 46L58 58L86 12Z"], ["#ff8d8d", "M76 7L52 52L55 55L81 10Z"], ["#d45160", "M24 7L48 52L45 55L19 10Z"]]) { g.fillStyle = c; g.fill(new Path2D(d)) }
    const f = g.createRadialGradient(42, 56, 3, 50, 65, 31); f.addColorStop(0, "#fff0b4"); f.addColorStop(0.5, "#f3b93c"); f.addColorStop(1, "#9a6416"); g.fillStyle = f; g.beginPath(); g.arc(50, 65, 30, 0, 7); g.fill()
    g.fillStyle = "#fff3c4"; g.font = `700 7px ${MONO}`; for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * Math.PI; g.globalAlpha = 0.55 + 0.45 * Math.sin(a * 2 - t * 2); g.fillText(i % 2 ? "*" : "o", 50 + Math.cos(a) * 25.5, 65 + Math.sin(a) * 25.5) } g.globalAlpha = 1
    g.strokeStyle = "#5e3708"; g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D("M38 66L47 75L63 55"))
  },
  glass(g, t) {                                                         // a conical glass, something warm bubbling in it
    const body = new Path2D("M40 20V46L14 98C11 105 15 110 22 110H78C85 110 89 105 86 98L60 46V20Z"), top = 74
    const glowing = g.createRadialGradient(50, 72, 4, 50, 72, 44); glowing.addColorStop(0, "rgba(255,110,130,.42)"); glowing.addColorStop(1, "rgba(255,110,130,0)"); g.fillStyle = glowing; g.fillRect(0, 28, 100, 88)
    g.fillStyle = "rgba(170,196,255,.13)"; g.fill(body); g.save(); g.clip(body)
    const f = g.createLinearGradient(0, top, 0, 110); f.addColorStop(0, "#ff8c98"); f.addColorStop(1, "#c51f45"); g.fillStyle = f; g.beginPath(); g.moveTo(0, 116); for (let x = 0; x <= 100; x += 4) g.lineTo(x, top + Math.sin(x * 0.16 + t * 2.2) * 1.6); g.lineTo(100, 116); g.fill()
    g.font = `700 7px ${MONO}`; g.fillStyle = "#ffd9d6"; g.globalAlpha = 0.3; for (let y = top + 7; y < 110; y += 7) for (let x = 12; x < 92; x += 5.4) g.fillText("%:&*"[(x * 3 + y) & 3], x, y)
    for (let i = 0; i < 9; i++) { const a = (t * (0.22 + i * 0.017) + i * 0.37) % 1, x = 50 + Math.sin(i * 2.4) * 24 * (1 - a * 0.45) + Math.sin(t * 2 + i) * 1.4; g.globalAlpha = Math.min(1, (1 - a) * 4) * 0.95; g.fillStyle = "#fff2ee"; g.font = `700 ${6 + (i % 3) * 2}px ${MONO}`; g.fillText("o", x, 108 - a * 34) }
    g.restore(); g.globalAlpha = 1; g.strokeStyle = "#cfdcff"; g.lineWidth = 2.6; g.lineJoin = "round"; g.stroke(body); g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(37, 20); g.lineTo(63, 20); g.stroke()
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; g.stroke(new Path2D("M45 28V48L27 86")); g.strokeStyle = "rgba(207,220,255,.75)"; g.lineWidth = 1.6; g.stroke(new Path2D("M66 66H60M71 76H63M76 86H68"))
    for (let i = 0; i < 4; i++) { const a = (t * 0.2 + i / 4) % 1; g.globalAlpha = Math.sin(a * Math.PI) * 0.9; g.fillStyle = ["#ffd257", "#ff9aa2"][i % 2]; g.font = `700 ${7 + a * 4}px ${MONO}`; g.fillText(i % 2 ? "*" : "o", 50 + Math.sin(a * 5 + i * 2) * 7, 16 - a * 13) } g.globalAlpha = 1
  },
  balance(g, t) {                                                       // sitting in a V on a mat, slowly opening and closing
    const b = Math.sin(t * 0.9) * 0.055, SKIN = "#e2a87e", FAR = "#c4855c", hip = [104, 97], ray = (o, a, d) => [o[0] + Math.cos(a) * d, o[1] - Math.sin(a) * d], go = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); g.stroke() }
    g.lineCap = g.lineJoin = "round"; g.save(); g.translate(110, 90); g.scale(1, 0.3); const pool = g.createRadialGradient(0, 0, 6, 0, 0, 92); pool.addColorStop(0, "rgba(255,190,90,.22)"); pool.addColorStop(1, "rgba(255,190,90,0)"); g.fillStyle = pool; g.fillRect(-92, -92, 184, 184); g.restore()
    go("#2c7f86", 7, [34, 108], [188, 108]); go("#5cc0c4", 1.6, [34, 105.2], [188, 105.2])
    const back = 2.18 - b, legs = 0.62 + b, chest = ray(hip, back, 45), neck = ray(hip, back - 0.02, 53), head = ray(hip, back - 0.07, 66), knee = ray(hip, legs, 40), foot = ray(hip, legs + 0.015, 77), toe = ray(hip, legs - 0.01, 86), hand = ray(chest, legs - 0.05, 52), elbow = ray(chest, legs - 0.12, 27)
    go(FAR, 5, [chest[0] + 3, chest[1] - 1], [elbow[0] + 2, elbow[1] - 4], [hand[0] + 3, hand[1] - 4]); go("#4a4f9c", 11, hip, [knee[0] + 1, knee[1] - 4], [foot[0], foot[1] - 4]); go(FAR, 4.4, [foot[0], foot[1] - 4], [toe[0], toe[1] - 4])
    go("#7c83d8", 13, hip, knee); go("#7c83d8", 9.5, knee, foot); go(SKIN, 5, foot, toe); go("#a6abf0", 1.6, ray(hip, legs + 0.12, 10), ray(hip, legs + 0.055, 72))
    go("#e2354a", 15, ray(hip, back, 5), ray(hip, back, 24)); go("#e2354a", 16.5, ray(hip, back, 24), ray(hip, back, 41)); go("#ff8a8c", 1.8, ray(hip, back - 0.22, 16), ray(hip, back - 0.13, 42))
    go(FAR, 5.4, chest, head); g.fillStyle = "#5a3524"; const bun = ray(head, back + 0.5, 11); for (const [p, r] of [[bun, 5], [ray(head, back + 0.7, 1.6), 9.4]]) { g.beginPath(); g.arc(...p, r, 0, 7); g.fill() }
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(head[0] + 2.4, head[1] + 1.4, 6.6, 7.8, 0.1, 0, 7); g.fill(); g.fillStyle = "#5a3524"; g.beginPath(); g.ellipse(head[0] - 0.4, head[1] - 6, 7.6, 3.6, 0.3, 0, 7); g.fill()
    g.strokeStyle = "#3a1f18"; g.lineWidth = 1.1; g.beginPath(); g.arc(head[0] + 5.4, head[1] + 0.4, 1.7, 0.2, Math.PI - 0.2); g.stroke(); g.strokeStyle = "#c8203a"; g.beginPath(); g.arc(head[0] + 4.8, head[1] + 4.2, 1.9, 0.3, 2.4); g.stroke()
    go(SKIN, 5.6, chest, elbow, hand)
  }
}
let artLoop = 0
function showArt(c, name) {                                             // returns false when there is nothing to draw
  cancelAnimationFrame(artLoop); const size = ART[name]; c.hidden = !size; if (!size) return false
  const r = Math.min(devicePixelRatio || 1, 3), [w, h] = size, k = c.clientWidth / w || 1, from = performance.now(); c.width = Math.round(w * k * r); c.height = Math.round(h * k * r)
  const tile = canvas(c.width, c.height), q = pen(tile, k * r); q.fillStyle = "#fff"; q.font = `700 7px ${MONO}`; seed = 19; for (let y = 3; y < h; y += 6) for (let x = 2; x < w; x += 4.6) q.fillText(pick("%&@*:"), x, y)
  const step = (now) => {
    if (c.hidden || !c.closest("dialog").open) return
    const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k * r, 0, 0, k * r, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"
    DRAW[name](g, calm ? 1 : (now - from) / 1000)
    if (name === "balance") { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.13; g.drawImage(tile, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over" }
    if (!calm) artLoop = requestAnimationFrame(step)
  }
  step(from); return true
}
