// An ASCII Christmas tree for Mavie. Everything is a character: needles, frost, a draped garland, baubles,
// presents, snow. Her name hangs on the garland as five ornaments; each opens a memory, then the star opens.
"use strict"
const $ = (id) => document.getElementById(id)
const CX = 30, TOP = 3, BOTTOM = 28, GROUND = 32
const NAME = "MAVIE", HANG = [0.02, -0.44, 0.44, -0.46, 0.42]           // where each letter hangs, share of the half-width
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
const MONO = 'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace'
let content = null                                     // null until the secret word opens it
const RAMP = {                                                          // unlit -> lit -> brightest
  pine: ["#1f8a48", "#3cc266", "#d6f08c"], dark: ["#125232", "#25854a", "#a3cf6a"], frost: ["#a9b8e2", "#f1f4ff", "#fffbe6"],
  wire: ["#6e5220", "#c79a3c", "#ffe9a6"], gold: ["#7d5c1c", "#ffcb45", "#fff4c4"], red: ["#7c1d28", "#ff4b48", "#ffc3a6"], blue: ["#23497f", "#5fb0ff", "#dcf0ff"],
  trunk: ["#6d4526", "#a9713c", "#e0a665"], wrap: ["#b02a36", "#e2454a", "#ff8d78"], ribbon: ["#a87f2c", "#f0c04c", "#fff0b8"], paper: ["#7488cc", "#b4c3f5", "#f1f4ff"]
}
const LEVELS = 14
const half = (y) => (y - TOP) * 1.05
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => 1 - (1 - clamp(v)) ** 3

const CANES = [[0.5, 14.4], [-0.5, 18.3], [0.52, 23.3], [-0.52, 26.9]].map(([s, y]) => [CX + s * half(y), y])

let seed = 25                                                           // same tree every visit
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (s) => s[Math.floor(rnd() * s.length)]

// ---------- the tree, in grid cells ----------
const BUILD = 3, LIT = 3.3, NAMED = 4.9, WORDS = 6.6                    // seconds: needles, lights, her name, greeting
const cells = new Map(), key = (x, y) => x + "," + y
const set = (x, y, g, k, extra) => cells.set(key(x, y), { x, y, g, k, born: 0, ...extra })
for (let y = TOP; y <= BOTTOM; y++) {
  const h = Math.floor(half(y))
  for (let x = CX - h; x <= CX + h; x++) {
    const edge = Math.abs(x - CX) / Math.max(h, 1)
    const g = edge < 0.45 ? pick("@@%&") : edge < 0.8 ? pick("*+o%") : pick(".,'*")
    if (rnd() < 0.03 + 0.2 * edge * edge) set(x, y, pick("*'"), "frost")
    else set(x, y, g, rnd() > 0.3 + 0.25 * ((y - TOP) % 5 === 4) ? "pine" : "dark")
  }
}
// the garland: the front half of a sine wave wound round the tree, sagging a little between its ends
const strand = (n, a) => { const y = 5.4 + n * 4.45 + (a / Math.PI) * 2 + Math.sin(a) * 1.3; return [CX - Math.cos(a) * half(y) * 0.98, y] }
const spots = HANG.map((s, n) => { const [x, y] = strand(n, Math.acos(-s)); return [x, y + 1.95] })
for (let n = 0; n < 5; n++) {
  const seen = new Set()
  for (let i = 0; i <= 400; i++) {
    const [fx, fy] = strand(n, (i / 400) * Math.PI), x = Math.round(fx), y = Math.round(fy)
    if (seen.has(x)) continue
    seen.add(x); const bulb = seen.size % 3 === 2, at = LIT + n * 0.26 + (i / 400) * 0.5
    set(x, y, bulb ? "o" : "~", bulb ? ["gold", "red", "gold", "blue"][((seen.size - 2) / 3 + n) % 4] : "wire", bulb ? { dy: fy - y, bulb: true, at, wave: n * 2.2 + i / 90 } : { dy: fy - y })
  }
}
for (let tries = 0, n = 0; tries < 900 && n < 30; tries++) {            // baubles, kept apart from everything else that shines
  const y = TOP + 3 + Math.floor(Math.sqrt(rnd()) * (BOTTOM - TOP - 2)), h = Math.floor(half(y)), x = CX - h + Math.floor(rnd() * (2 * h + 1))
  let ok = y <= BOTTOM && spots.every(([a, b]) => Math.hypot(x - a, (y - b) * 1.9) > 5) && CANES.every(([a, b]) => Math.hypot(x - a, (y - b) * 1.9) > 3.6)
  for (const c of cells.values()) if (c.bulb && Math.hypot(c.x - x, (c.y - y) * 1.9) < (c.g === "O" ? 4.6 : 2)) { ok = false; break }
  if (ok) { set(x, y, "O", ["red", "gold", "red", "blue"][n++ % 4], { bulb: true, at: LIT + 0.3 + rnd() * 1.4 }) }
}
for (let y = BOTTOM + 1; y <= GROUND; y++) for (let x = CX - 2; x <= CX + 2; x++) set(x, y, "#", "trunk")
const present = (x0, y0, rows) => rows.forEach((r, j) => [...r].forEach((g, i) => {
  if (g === " ") return
  const k = "\\/o+".includes(g) ? "ribbon" : g === "#" ? "wrap" : "paper"; set(x0 + i, y0 + j, g, k, { gift: true, dy: 0.5 }) }))
present(CX - 18, 30, [" \\o/ ", "##+##", "##+##"])
for (const c of cells.values()) {
  c.y += c.dy || 0                                                      // the garland hangs in a smooth curve, off the grid
  c.born = c.gift ? BUILD + 0.15 + rnd() * 0.4 : (Math.max(0, c.y - TOP) / 29) * (BUILD - 0.5) + rnd() * 0.45
  c.speed = 1.1 + rnd() * 1.7; c.phase = rnd() * 6.3; c.shine = 0
}
const bulbs = [...cells.values()].filter((c) => c.bulb)

// ---------- layout: everything that does not move is drawn once ----------
const cv = $("scene"), ctx = cv.getContext("2d", { alpha: false })
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c }
let vw = 0, vh = 0, dpr, cw, ch, ox, oy, R, SR, back, atlas, slot, live = [], dancer, dogArt, stars = [], flakes = [], orbs = [], starArt, moon, den, denArt, caneArt, sleighs, chimneys = []
const px = (x) => ox + (x + 0.5) * cw, py = (y) => oy + (y + 0.5) * ch
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, v) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((c, i) => Math.round(c + (q[i] - c) * v))})` }
const shade = (k, v) => v < 0.5 ? mix(RAMP[k][0], RAMP[k][1], v * 2) : mix(RAMP[k][1], RAMP[k][2], v * 2 - 1)
function halo(color) {                                                  // smooth falloff, so no visible rim
  const c = canvas(128, 128), g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64), [a, b, d] = rgb(color)
  for (let i = 0; i <= 10; i++) r.addColorStop(i / 10, `rgba(${a},${b},${d},${(1 - i / 10) ** 2.6})`)
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c
}
const halos = { gold: halo("#ffb52e"), red: halo("#ff3b3b"), blue: halo("#3b8dff"), star: halo("#ffd98a") }
function pen(c, scale = dpr) { const g = c.getContext("2d"); g.setTransform(scale, 0, 0, scale, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; return g }

const edges = () => { const s = getComputedStyle(document.documentElement); return ["top", "right", "bottom", "left"].map((e) => parseFloat(s.getPropertyValue("--" + e)) || 0) }
let inset = [0, 0, 0, 0], insetWas = ""
function layout() {
  inset = edges(); if (innerWidth === vw && innerHeight === vh && insetWas === inset.join()) return place()
  insetWas = inset.join()
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr
  const flat = vh <= 520, words = (flat ? 14 : vw >= 700 ? 184 : 176) + inset[2], top = (flat ? 10 : 22) + inset[0], rows = 36.4
  const room = (vh - words - top) / rows, wide = flat ? vw * 0.52 : vw
  cw = Math.min((wide - 12) / 53.5, room / 1.55); ch = Math.min(room, cw * 2.15)
  ox = (flat ? Math.max(vw * 0.27, inset[3] + cw * 29) : vw / 2) - (CX + 0.5) * cw
  oy = top + (vh - words - top - ch * rows) * 0.6 + ch * 2.4
  R = Math.max(14.5, cw * 2.55); SR = Math.max(27, cw * 4.1)
  drawAtlas(); drawBack(flat); drawOrbs(); drawStar(); drawDen(); drawCane(); dogArt = drawDog(cw * 6.4, dpr); sleighs = ["#d8c3a4", "#1a1c3a"].map(drawSleigh)
  live = [...cells.values()].filter((c) => c.gift ? !(content?.dog && c.y < 31.2) : CANES.every(([a, b]) => Math.hypot((px(c.x) - px(a)) * 1.5, py(c.y) - py(b)) > ch * 0.95) && !(c.k === "trunk" && c.y > 30) && spots.every(([a, b]) => Math.hypot(px(c.x) - px(a), py(c.y) - py(b)) > R + cw * 0.55))
  const lit = live.filter((c) => c.bulb)
  for (const c of live) {                                               // which bulbs light this cell, and how strongly
    c.near = []
    if (!c.bulb) for (const b of lit) { const d = Math.hypot(px(c.x) - px(b.x), py(c.y) - py(b.y)) / cw; if (d < 5.2) c.near.push([b, (1 - d / 5.2) ** 1.6 * 0.62]) }
    c.orb = spots.map(([a, b], i) => [i, Math.hypot(px(c.x) - px(a), py(c.y) - py(b)) / R]).filter(([, d]) => d < 2.9).map(([i, d]) => [i, (1 - d / 2.9) * 0.75])
  }
  seed = 11
  flakes = Array.from({ length: Math.round(Math.min(230, 70 + vw * vh / 4600) * thin) }, (_, i) => {   // many small ones far away, a few large and soft up close
    const z = i % 14 === 0 ? 0.86 + rnd() * 0.14 : rnd() ** 1.7 * 0.8; return { x: rnd() * vw, y: rnd() * vh, z, p: rnd() * 6.3, q: 0.4 + rnd() * 0.5, turn: rnd() * 6.3, star: z > 0.42 && z < 0.8 && rnd() < 0.75 } }).sort((a, b) => a.z - b.z)
  place(); if (calm) requestAnimationFrame(frame)
}
function place() {
  document.querySelectorAll(".light").forEach((b) => { const [x, y] = placeOf(+b.dataset.i); b.style.left = x + "px"; b.style.top = Math.min(y, vh - inset[2] - 25) + "px" })
}
const orbAt = (i) => [px(spots[i][0]), py(spots[i][1])], starAt = () => [px(CX), py(TOP) - ch * 0.35 - SR * 0.78]
const placeOf = (i) => i < 5 ? orbAt(i) : i === 5 ? starAt() : i === 7 ? [dogAt()[0], dogAt()[1] - cw * 2] : [den.x + den.u * 2, den.y + den.u * 74]

function drawAtlas() {                                                  // each character in each brightness, once
  slot = { w: Math.ceil(cw * 1.7 * dpr), h: Math.ceil(cw * 2.5 * dpr), at: new Map() }
  const kinds = [...new Set([...cells.values()].map((c) => c.g + c.k))]
  atlas = canvas(slot.w * LEVELS, slot.h * kinds.length); const g = pen(atlas); g.font = `600 ${cw / 0.6}px ${MONO}`
  kinds.forEach((id, row) => { slot.at.set(id, row * slot.h)
    for (let l = 0; l < LEVELS; l++) { g.fillStyle = shade(id.slice(1), l / (LEVELS - 1)); g.fillText(id[0], (l + 0.5) * slot.w / dpr, (row + 0.5) * slot.h / dpr) } })
}
function drawBack(flat) {
  seed = 7; back = canvas(vw * dpr, vh * dpr); const g = pen(back), base = py(GROUND + 0.75)
  const hill = (x) => base + Math.sin(x / 97 + 1.3) * ch * 0.35 + Math.sin(x / 41) * ch * 0.18
  const sky = g.createLinearGradient(0, 0, 0, base); sky.addColorStop(0, "#080a1a"); sky.addColorStop(0.7, "#0b0f26"); sky.addColorStop(1, "#141b40")
  g.fillStyle = sky; g.fillRect(0, 0, vw, vh)
  stars = []
  for (let i = 0, n = Math.round(vw * base / 4300); i < n; i++) {
    const s = { x: rnd() * vw, y: rnd() * (base - ch * 5), c: pick("...·*"), p: rnd() * 6.3, z: 10 + rnd() * 5 }
    if (i % 5 === 0) { stars.push(s); continue }
    g.globalAlpha = 0.2 + rnd() * 0.4; g.fillStyle = "#b9c2ee"; g.font = `${s.z}px ${MONO}`; g.fillText(s.c, s.x, s.y)
  }
  const mr = flat ? 24 : Math.max(23, Math.min(46, vw * 0.034)); moon = { x: vw * (flat ? 0.6 : vw >= 700 ? 0.2 : 0.17), y: Math.max(mr + 20, vh * (flat ? 0.17 : 0.13)) + inset[0], r: mr }
  drawMoon(g)
  // far pines, two depths
  const f = Math.max(6.5, Math.min(cw, 9)), step = f * 1.55
  for (const [col, tall, gap] of [["#17284d", 9, 9], ["#1b3a52", 6, 13]]) {
    g.fillStyle = col; g.globalAlpha = 0.85; g.font = `600 ${f / 0.6}px ${MONO}`
    for (let x = -f * 4; x < vw + f * 4; x += f * (gap + rnd() * gap)) {
      const n = tall - Math.floor(rnd() * 4), foot = hill(x) + step * 0.3
      for (let r = 0; r < n; r++) for (let i = -Math.floor(r * 0.62); i <= Math.floor(r * 0.62); i++) g.fillText(r ? pick("^^*'") : ".", x + i * f, foot - (n - r) * step)
    }
  }
  const foot = base + ch * 0.95, tall = foot - py(BOTTOM) - ch * 0.62; dancer = { x: px(CX) + tall + Math.max(tall * 0.62, cw * 6), y: foot + tall * 0.07, size: tall * 1.04 }
  drawVillage(g, hill)
  // snow: a soft bank, dense at the lip and thinning out under the words
  g.globalAlpha = 1; g.beginPath(); g.moveTo(0, vh); for (let x = 0; x <= vw + 8; x += 8) g.lineTo(x, hill(x)); g.lineTo(vw + 8, vh); g.closePath()
  const bank = g.createLinearGradient(0, base, 0, Math.max(vh, base + 60)); bank.addColorStop(0, "#26315f"); bank.addColorStop(0.35, "#18204a"); bank.addColorStop(1, "#0d1230")
  g.fillStyle = bank; g.fill()
  const s = Math.max(7, Math.min(cw, 10)), line = s * 1.5, deep = Math.max(1, vh - base); g.font = `600 ${s / 0.6}px ${MONO}`
  for (let r = 0; r * line < deep; r++) for (let x = s / 2; x < vw; x += s) {
    const d = r * line / deep; if (d > 0.42 && !flat) break
    if (rnd() > (r === 0 ? 1 : 0.7 * (1 - d) ** 4.5)) continue
    g.globalAlpha = r === 0 ? 0.95 : 0.12 + 0.62 * (1 - d) ** 3; g.fillStyle = r < 2 ? "#e9eeff" : "#aebbe9"
    g.fillText(r === 0 ? pick("*o**.") : pick(".:*'."), x, hill(x) + r * line)
  }
  den = { foot: base + ch * 0.95 }
  back.pool = [px(CX), base + ch * 0.6]; back.ground = flat ? vh : base
}
function drawMoon(g) {
  const { x, y, r } = moon; g.globalAlpha = 0.34; g.drawImage(halo("#b9c8ff"), x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); g.globalAlpha = 1
  const f = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); f.addColorStop(0, "#f4f1e2"); f.addColorStop(1, "#b4b9d6")
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2)
  const s = r / 6; g.font = `600 ${s / 0.6}px ${MONO}`; g.fillStyle = "#8088b4"
  for (let j = -r; j <= r; j += s * 1.4) for (let i = -r; i <= r; i += s) { const sea = Math.hypot(i - r * 0.25, j + r * 0.2) < r * 0.42 || Math.hypot(i + r * 0.4, j - r * 0.4) < r * 0.3; g.globalAlpha = sea ? 0.6 : 0.2; g.fillText(sea ? pick("%o") : pick(".:"), x + i, y + j) }
  g.restore(); g.globalAlpha = 1
}
function drawVillage(g, hill) {                                         // small and dim: a place in the distance, with somebody home
  chimneys = []; const k = Math.max(1, Math.min(1.5, cw / 7.4)), left = cw * 19.5, right = dancer.x - px(CX) + dancer.size * 0.36, mid = px(CX)
  const block = (x, foot, w, h, church) => {
    const top = foot - h, peak = top - w * 0.42; g.globalAlpha = 1
    if (church) {
      g.fillStyle = "#2c2a55"; g.fillRect(x - w * 0.17, peak - h * 0.5, w * 0.34, h); g.beginPath(); g.moveTo(x - w * 0.24, peak - h * 0.48); g.lineTo(x, peak - h * 1.15); g.lineTo(x + w * 0.24, peak - h * 0.48); g.fillStyle = "#56386a"; g.fill()
      g.strokeStyle = "#ffd98a"; g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(x, peak - h * 1.15); g.lineTo(x, peak - h * 1.5); g.moveTo(x - 2 * k, peak - h * 1.38); g.lineTo(x + 2 * k, peak - h * 1.38); g.stroke()
    } else { g.fillStyle = "#4a3558"; g.fillRect(x + w * 0.18, peak - 1, w * 0.15, w * 0.34); chimneys.push({ x: x + w * 0.255, y: peak - 4 * k, k, p: rnd() * 6 }) }
    g.fillStyle = "#332c58"; g.fillRect(x - w / 2, top, w, h + 6)
    g.fillStyle = "#56386a"; g.beginPath(); g.moveTo(x - w * 0.62, top + 1); g.lineTo(x, peak); g.lineTo(x + w * 0.62, top + 1); g.fill()
    g.fillStyle = "#dfe6ff"; g.font = `700 ${6.4 * k}px ${MONO}`                  // snow along the roof
    const n = Math.round(w / (3.4 * k)); for (let i = 0; i <= n; i++) { const q = i / n * 2 - 1; g.fillText("*", x + q * w * 0.62, top + 1 - (1 - Math.abs(q)) * w * 0.42) }
    for (const q of church ? [0] : [-0.24, 0.24]) {
      const a = x + q * w, b = foot - h * 0.5, z = 3.1 * k; g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.5; g.drawImage(halos.gold, a - z * 3, b - z * 3, z * 6, z * 6); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1
      g.fillStyle = "#ffd46b"; g.fillRect(a - z, b - z * 1.2, z * 2, z * 2.4); g.fillStyle = "#7a4a1c"; g.fillRect(a - 0.4 * k, b - z * 1.2, 0.8 * k, z * 2.4); g.fillRect(a - z, b - 0.4 * k, z * 2, 0.8 * k)
    }
  }
  for (const side of [-1, 1]) for (let i = 0, d = (side < 0 ? left : right) + 15 * k; d < (side < 0 ? mid : vw - mid) + 6 && i < 9; i++) {
    const w = (22 + rnd() * 7) * k, x = mid + side * d; if (d + w * 0.62 > (side < 0 ? mid : vw - mid)) break
    block(x, hill(x) + 3, w, (13 + rnd() * 4) * k, side < 0 ? i === (vw < 700 ? 0 : 1) : i === 4); d += w * 1.45 + rnd() * 10 * k + (i > 1 ? rnd() * 34 * k : 0)
  }
}
const texture = (g, w, h, f, set, color, a) => {                       // characters laid over whatever is already painted
  g.globalCompositeOperation = "source-atop"; g.globalAlpha = a; g.fillStyle = color; g.font = `700 ${f / 0.6}px ${MONO}`
  for (let y = f / 2; y < h; y += f * 1.25) for (let x = f / 2; x < w; x += f) g.fillText(pick(set), x, y)
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1
}
function drawDen() {                                                    // the stable, drawn on a board 200 wide and 100 high
  const top = py(BOTTOM) + ch * 0.62, u = (den.foot - top) / 100; den = { ...den, u, x: px(CX) - 100 * u, y: top }
  const layer = (paint, f, set, color, a) => { const c = canvas(200 * u * dpr, 104 * u * dpr), g = pen(c, dpr * u); g.lineCap = g.lineJoin = "round"; paint(g); if (set) texture(g, 200, 104, f, set, color, a); return c }
  const line = (g, color, w, ...p) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
  const dot = (g, color, x, y, a, b = a, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill() }
  const shape = (g, color, d) => { g.fillStyle = color; g.fill(new Path2D(d)) }
  const nimbus = (g, x, y, r) => { dot(g, "rgba(255,214,110,.35)", x, y, r); g.strokeStyle = "#ffdc82"; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() }
  seed = 31
  const wall = layer((g) => { const w = g.createRadialGradient(102, 74, 4, 102, 74, 88); w.addColorStop(0, "#b5742c"); w.addColorStop(0.45, "#633617"); w.addColorStop(1, "#23130f"); g.fillStyle = w; g.fill(new Path2D("M20 101V46L100 10L180 46V101Z")) }, 6, "|:|.", "#ffcf87", 0.16)
  const wood = layer((g) => { for (const x of [21, 179]) line(g, "#8a5a30", 7, x, 45, x, 100); line(g, "#a06a38", 9, 6, 52, 100, 9, 194, 52) }, 5, "#=", "#e9b877", 0.55)
  const robes = layer((g) => {
    shape(g, "#3565c4", "M38 101C42 84 46 74 52 65C55 58 62 54 69 58C75 62 76 70 78 78L86 101Z")                 // Mary, kneeling
    shape(g, "#5b8be6", "M50 74C48 60 53 46 64 45C73 45 76 52 74 58C70 64 66 72 62 84C57 84 52 80 50 74Z")
    shape(g, "#85512a", "M124 101C126 82 127 66 133 56C138 50 149 50 153 57C159 70 160 86 161 101Z")               // Joseph
    shape(g, "#b98549", "M131 58C128 44 134 33 143 33C153 33 157 44 154 60C150 66 148 76 147 86C142 82 136 70 131 58Z")
  }, 4.4, "%&:", "#ffffff", 0.17)
  const still = canvas(200 * u * dpr, 104 * u * dpr), g = pen(still, dpr * u); g.lineCap = g.lineJoin = "round"
  const lay = (c) => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.setTransform(dpr * u, 0, 0, dpr * u, 0, 0) }
  lay(wall); nimbus(g, 66, 54, 12); nimbus(g, 141, 43, 12); lay(robes)
  dot(g, "#eebf94", 69, 56, 5.2, 6, 0.3); line(g, "#5b8be6", 5, 66, 74, 79, 75); dot(g, "#eebf94", 81, 74.5, 2.6)
  dot(g, "#5a3518", 136.5, 50, 5.2, 6, -0.2); dot(g, "#e3ad7e", 136.5, 45, 5, 5.2); line(g, "#b98549", 5, 138, 70, 124, 73); dot(g, "#e3ad7e", 122.5, 73, 2.6)
  line(g, "#c08a4c", 2.4, 166, 36, 166, 100)
  line(g, "#8a5a30", 3.4, 90, 100, 113, 84); line(g, "#8a5a30", 3.4, 114, 100, 91, 84)                                // manger, straw, child
  for (let i = 0; i < 30; i++) { const x = 84 + rnd() * 36, y = 81 + rnd() * 4; line(g, pick(["#ffd970", "#e0a93c", "#fff0ae"]), 1.2, x, y, x + (rnd() - 0.5) * 10, y - 3 - rnd() * 5) }
  shape(g, "#a06a38", "M82 82H122L116 93H88Z"); line(g, "#c98f50", 1.2, 85, 87, 119, 87)
  nimbus(g, 93, 74, 8.5); dot(g, "#fffaf0", 106, 78, 13, 5.6, 0.06); line(g, "#d9cdb8", 1, 102, 73.5, 105, 83); line(g, "#d9cdb8", 1, 109, 74, 112, 82.5); dot(g, "#f0b98c", 93.5, 75, 5.2); line(g, "#7a4a2c", 0.9, 91, 75.4, 92.4, 75.8); line(g, "#7a4a2c", 0.9, 95, 75.8, 96.4, 75.4)
  lay(wood); g.fillStyle = "#f3f6ff"; g.font = `700 9px ${MONO}`
  for (let i = 0; i <= 34; i++) { const x = 4 + i * 192 / 34; g.fillText(i % 5 ? "*" : "o", x, 5 + Math.abs(x - 100) * 0.457) }
  denArt = still
}
function drawCane() {
  const h = ch * 1.75, w = h * 0.62, t = h * 0.17; caneArt = canvas(w * dpr, h * dpr); caneArt.w = w; caneArt.h = h; const g = pen(caneArt), m = w * 0.62, r = w * 0.27, x = m + r - t * 0.1
  const path = () => { g.beginPath(); g.moveTo(x - t * 0.2, h - t * 0.6); g.lineTo(x - t * 0.2, r + t * 0.7); g.arc(x - t * 0.2 - r, r + t * 0.7, r, 0, Math.PI, true); g.stroke() }
  g.lineCap = "round"; g.strokeStyle = "#fff4ee"; g.lineWidth = t; path(); g.lineCap = "butt"; g.strokeStyle = "#ef2f3c"; g.setLineDash([t * 0.75, t * 0.75]); path()
}
function drawSleigh(color) {
  const k = moon.r / 26, w = 120, h = 34, c = canvas(w * k * dpr, h * k * dpr), g = pen(c, dpr * k); c.w = w * k; c.h = h * k
  g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = "round"; const l = (t, d) => { g.lineWidth = t; g.stroke(new Path2D(d)) }
  g.fill(new Path2D("M4 12C3 20 6 25 12 25H25C30 25 32 21 31 16C27 19 22 18 18 17C12 17 8 16 4 12Z")); l(1.2, "M4 30H29C34 30 36 27 34 24M10 25V30M24 25V30")
  g.fill(new Path2D("M4 14C3 7 7 3 11 6C14 8 14 13 13 17Z")); g.beginPath(); g.arc(20, 8, 3, 0, 7); g.fill(); g.fill(new Path2D("M15 18C15 11 25 10 25 18Z")); l(1.6, "M20 5L16 3")
  l(0.7, "M24 14C40 12 60 14 104 12")
  for (const [i, x] of [48, 73, 98].entries()) {
    const y = 15 - i * 1.4; g.beginPath(); g.ellipse(x, y, 7, 3.3, -0.1, 0, 7); g.fill(); l(2.6, `M${x + 5} ${y - 1}L${x + 9} ${y - 6}`); l(2.4, `M${x + 9} ${y - 6.4}L${x + 12.5} ${y - 5.2}`)
    l(0.9, `M${x + 8} ${y - 8}L${x + 5} ${y - 13}M${x + 6.6} ${y - 10.6}L${x + 9} ${y - 13}M${x - 7} ${y - 1}L${x - 9} ${y - 3}`); l(1.3, `M${x + 5} ${y + 2}L${x + 10} ${y + 5}L${x + 8} ${y + 9}M${x + 3} ${y + 2}L${x + 6} ${y + 9}M${x - 4} ${y + 2}L${x - 9} ${y + 6}L${x - 12} ${y + 5}M${x - 5} ${y + 2}L${x - 6} ${y + 8}`)
  }
  g.fillStyle = "#ff4b48"; g.beginPath(); g.arc(111.3, 7.4, 1.5, 0, 7); g.fill(); return c
}
function drawOrbs() {                                                   // one ornament per letter: red, and gold once opened
  const size = R * 2.6, f = R / 4.2
  orbs = [...NAME].map((letter, i) => ["red", "gold"].map((k) => {
    seed = 90 + i; const c = canvas(size * dpr, size * dpr), g = pen(c), m = size / 2, gold = k === "gold"
    const body = g.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.1, m, m, R)
    ;(gold ? ["#c98a1c", "#8a5310", "#4a2907"] : ["#b3222e", "#7a1220", "#3f0812"]).forEach((s, j) => body.addColorStop(j / 2, s))
    g.fillStyle = body; g.beginPath(); g.arc(m, m, R * 0.97, 0, 7); g.fill()
    g.font = `700 ${f / 0.6}px ${MONO}`
    for (let j = 0; j < 18; j++) {                                      // the rim, a ring of characters lit from the upper left
      const a = (j / 18) * 2 * Math.PI, x = Math.sin(a) * R * 0.9, y = -Math.cos(a) * R * 0.9, lum = clamp(0.5 - (x + y) / (R * 2.3))
      g.fillStyle = gold ? mix("#b87a1e", "#fff3bf", lum) : mix("#a81d2b", "#ffb39c", lum * 0.9); g.fillText("@%&"[j % 3], m + x, m + y)
    }
    g.globalAlpha = 1; g.fillStyle = "#ffd257"; g.font = `700 ${R * 0.7}px ${MONO}`; g.fillText('"', m, m - R * 0.98)
    g.font = `700 ${R * 1.42}px ${MONO}`; g.shadowColor = gold ? "#3a1c00" : "#30030a"; g.shadowBlur = R * 0.35 * dpr; g.fillStyle = gold ? "#fffbe6" : "#fff0d2"
    g.fillText(letter, m, m + R * 0.08); g.fillText(letter, m, m + R * 0.08); return c
  }))
}
function drawStar() {                                                   // five points, each split into a bright and a shaded facet
  const size = SR * 2.5, m = size / 2, f = SR / 7, c = canvas(size * dpr, size * dpr), g = pen(c); seed = 5
  g.font = `700 ${f / 0.6}px ${MONO}`; const seg = Math.PI / 5
  const edge = (a) => { const u = Math.abs(((a % (2 * seg)) + 3 * seg) % (2 * seg) - seg), r = 0.42; return r * Math.sin(seg) / (Math.sin(u) * (1 - r * Math.cos(seg)) + r * Math.sin(seg) * Math.cos(u)) }
  for (let i = 0; i < 10; i++) {                                        // facets under the characters keep the outline crisp
    const p = (j) => { const q = SR * (j % 2 ? 0.42 : 1); return [m + Math.sin(j * seg) * q, m - Math.cos(j * seg) * q] }
    g.fillStyle = i % 2 ? "#e9b13d" : "#a8650f"; g.beginPath(); g.moveTo(m, m); g.lineTo(...p(i)); g.lineTo(...p(i + 1)); g.closePath(); g.fill()
  }
  for (let y = -SR; y <= SR; y += f * 1.15) for (let x = -SR; x <= SR; x += f) {
    const a = Math.atan2(x, -y), d = Math.hypot(x, y) / SR, e = edge(a); if (d > e * 0.97) continue
    const side = (((a % (2 * seg)) + 3 * seg) % (2 * seg) - seg) < 0
    g.fillStyle = mix(side ? "#fff0b0" : "#eda92e", "#fffbe6", clamp(0.75 - d * 1.5)); g.fillText(d < 0.3 ? "@" : d > e * 0.8 ? "*" : pick("%&@"), m + x, m + y)
  }
  starArt = c
}

// ---------- every frame ----------
const orbGlow = [0, 0, 0, 0, 0], ripples = []
let t0 = null, last = 0, clock = 0
function glow(kind, x, y, r, a) { if (a > 0.01) { ctx.globalAlpha = Math.min(1, a); ctx.drawImage(halos[kind], x - r, y - r, r * 2, r * 2) } }
const ripple = (x, y) => { if (!calm) { ripples.push({ x, y, t: clock }); if (ripples.length > 4) ripples.shift() } }
const puff = (() => { const c = canvas(64, 64), g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [a, b] of [[0, 1], [0.25, 0.85], [0.55, 0.34], [0.8, 0.08], [1, 0]]) r.addColorStop(a, `rgba(236,241,255,${b})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c })()
const flake = (() => { const c = canvas(72, 72), g = pen(c, 1); g.globalAlpha = 0.5; g.drawImage(puff, 4, 4, 64, 64); g.globalAlpha = 1; g.fillStyle = "#f4f7ff"; g.font = `600 58px ${MONO}`; g.fillText("*", 36, 42); return c })()
function snow(from, to, t, dt) {
  const wind = Math.sin(t * 0.13) * 7 + Math.sin(t * 0.31 + 2) * 4                                       // one slow breeze for everything
  for (const f of flakes) {
    if (f.z < from || f.z >= to) continue
    if (!calm) { f.y += dt * (9 + 30 * f.z); f.x += dt * (wind * (0.3 + f.z) + Math.sin(t * f.q + f.p) * (4 + 11 * f.z)); if (f.y > vh + 24) { f.y = -24; f.x = Math.random() * vw } if (f.x > vw + 24) f.x = -24; else if (f.x < -24) f.x = vw + 24 }
    const near = f.z > 0.85, r = near ? 9 + (f.z - 0.85) * 60 : f.star ? 4 + f.z * 6 : 1.4 + f.z * 4.4
    ctx.globalAlpha = (near ? 0.17 : 0.34 + 0.5 * f.z) * (f.y < back.ground ? 1 : Math.max(0.22, 1 - (f.y - back.ground) / 80)) * clamp((vh + 20 - f.y) / 40)
    if (f.star) { const a = f.turn + (calm ? 0 : t * (f.q - 0.65)), c = Math.cos(a), n = Math.sin(a); ctx.setTransform(dpr * c, dpr * n, -dpr * n, dpr * c, f.x * dpr, f.y * dpr); ctx.drawImage(flake, -r, -r, r * 2, r * 2); ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    else ctx.drawImage(puff, f.x - r, f.y - r, r * 2, r * 2)
  }
}
// figures in the snow
let petAt = -99, thin = 1, slow = 0, counted = 0
const dogAt = () => [px(CX - 16), py(31.5) - ch * 0.42]
function drawPet(t) {                                                   // behind the present, under the branches
  if (!content?.dog) return
  const [x, y] = dogAt(), z = cw * 6.4, a = t - petAt, glad = a < 3, hop = !calm && a < 1.3 ? Math.abs(Math.sin(a * Math.PI * 1.55)) * (1 - a / 1.3) * z * 0.34 : 0, cycle = t % 11, duck = calm || glad ? 0 : smooth((cycle - 9) / 0.5) * (1 - smooth((cycle - 10.3) / 0.5))
  const tilt = calm ? 0 : glad ? Math.sin(a * 7) * 0.13 * Math.max(0, 1 - a / 3) + 0.1 : Math.sin(t * 0.55) * 0.07
  ctx.save(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.rect(x - z, y - z * 2, z * 2, z * 2 + 1); ctx.clip(); ctx.translate(x, y + duck * z * 0.62 - hop); ctx.rotate(tilt); ctx.fillStyle = "#e9e5dc"; ctx.fillRect(-z * 0.29, 0, z * 0.58, z * 0.5); ctx.drawImage(dogArt[+glad], -z / 2, -z * 0.94, z, z); ctx.restore()
}
function drawGift(a) {
  if (after && content.more) { ctx.globalCompositeOperation = "lighter"; glow("gold", px(CX - 16), py(31.6), cw * 7, 0.5 + (calm ? 0 : 0.18 * Math.sin(clock * 1.8))); ctx.globalCompositeOperation = "source-over" }
  const l = px(CX - 18) - cw * 0.5, w = cw * 5, y = py(31.5) - ch * 0.42, h = ch * 1.9; ctx.globalAlpha = a; ctx.fillStyle = "#6e1626"; ctx.fillRect(l, y, w, h); ctx.fillStyle = "#96702a"; ctx.fillRect(l + cw * 2, y, cw, h) }
function drawDancer(t) {
  const on = ease((t - BUILD - 0.4) / 1.2); if (on <= 0) return
  const { x, y, size } = dancer
  ctx.globalCompositeOperation = "lighter"; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.24); glow("gold", 0, 0, size * 0.75, 0.34 * on); ctx.restore(); ctx.globalCompositeOperation = "source-over"
  ctx.globalAlpha = 0.35 * on; ctx.fillStyle = "#070a1c"; ctx.beginPath(); ctx.ellipse(x, y, size * 0.2, size * 0.045, 0, 0, 7); ctx.fill(); ctx.globalAlpha = on
  drawDance(ctx, x, y, size, dpr, t, calm); ctx.globalAlpha = 1
}
function pace(dt) {                                                     // if the phone cannot keep up, thin the snow rather than stutter
  if (calm || dt > 0.1 || clock < 8 || thin < 0.5) return
  slow += dt; if (++counted < 120) return
  if (slow / counted > 0.024) { thin *= 0.6; flakes = flakes.filter((_, i) => i % 5 < 3) } slow = counted = 0
}
const sparks = [], shells = []
let party = -99
function celebrate() {                                                  // her name is complete: fireworks behind the tree
  if (calm) return
  party = clock; const [, sy] = starAt(), low = py(14)
  for (let i = 0; i < 9; i++) shells.push({ at: clock + 0.15 + i * 0.42, x: vw * (i % 2 ? 0.86 - Math.random() * 0.2 : 0.14 + Math.random() * 0.2), y: sy + Math.random() * (low - sy) * 0.8, k: ["gold", "red", "blue", "frost"][i % 4] })
}
function fireworks(t, dt) {
  while (shells.length && shells[0].at <= t) {
    const s = shells.shift(), n = 34, v = Math.min(150, vw * 0.26); sparks.push({ x: s.x, y: s.y, vx: 0, vy: 0, born: t, life: 0.5, flash: s.k === "frost" ? "star" : s.k })
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = v * (i % 2 ? 1 : 0.62) * (0.9 + Math.random() * 0.2); sparks.push({ x: s.x, y: s.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, born: t, life: 1.3 + Math.random() * 0.7, c: i % 2 ? "*" : "+", col: RAMP[s.k][i % 3 ? 1 : 2] }) }
  }
  ctx.font = `700 ${Math.max(11, cw * 1.5)}px ${MONO}`
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i], a = (t - p.born) / p.life; if (a >= 1) { sparks.splice(i, 1); continue }
    if (p.flash) { ctx.globalCompositeOperation = "lighter"; glow(p.flash, p.x, p.y, 90, (1 - a) * 0.8); ctx.globalCompositeOperation = "source-over"; continue }
    const drag = Math.exp(-2.1 * dt); p.vx *= drag; p.vy = p.vy * drag + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt
    ctx.globalAlpha = (1 - a) ** 0.8; ctx.fillStyle = p.col; ctx.fillText(a > 0.7 ? "." : p.c, p.x, p.y)
  }
}
function sleigh(t) {                                                    // crosses the moon every so often
  const every = 32, run = 13, first = 8.5, u = calm ? 0 : ((t - first) % every) / run; if (!calm && (t < first || u > 1)) return
  const a = sleighs[0], x = calm ? moon.x + a.w * 0.08 : -a.w + u * (vw + a.w * 2.4), y = moon.y + moon.r * 0.1 - Math.sin((x - moon.x) / vw * 2.4) * moon.r * 0.7 + (calm ? 0 : Math.sin(t * 2.1) * 1.6), l = x - a.w / 2, m = y - a.h / 2
  ctx.globalAlpha = 0.9; ctx.drawImage(a, l, m, a.w, a.h)
  ctx.save(); ctx.beginPath(); ctx.arc(moon.x, moon.y, moon.r, 0, 7); ctx.clip(); ctx.globalAlpha = 1; ctx.drawImage(sleighs[1], l, m, a.w, a.h); ctx.restore()
  if (!calm) { ctx.fillStyle = "#ffdf8f"; ctx.font = `11px ${MONO}`; for (let i = 0; i < 12; i++) { ctx.globalAlpha = (1 - i / 12) * (0.35 + 0.45 * Math.sin(t * 7 + i * 2.3) ** 2); ctx.fillText(i % 3 ? "." : "*", l - 3 - i * 8, y + a.h * 0.25 + Math.sin(i * 1.7) * 4 + i * 0.6) } }
}
function smoke(t) {
  ctx.fillStyle = "#c3c9ea"
  for (const c of chimneys) for (let i = 0; i < 4; i++) { const a = ((calm ? 2 : t * 0.16) + i / 4 + c.p) % 1; ctx.globalAlpha = 0.5 * Math.sin(a * Math.PI); ctx.font = `${(5 + a * 5) * c.k}px ${MONO}`; ctx.fillText(i % 2 ? ")" : "(", c.x + Math.sin(a * 5 + c.p) * 2.4 * c.k + a * 5 * c.k, c.y - a * 24 * c.k) }
}
const ray = (() => {                                                     // soft-edged cone of light, faint where it passes through the tree
  const w = 96, h = 192, c = canvas(w, h), g = c.getContext("2d"), d = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / h, u = (x + 0.5 - w / 2) / (w / 2) / (0.07 + 0.93 * v), i = (y * w + x) * 4
    d.data.set([255, 216, 136, 255 * Math.exp(-u * u * 5) * (0.1 + 0.3 * (1 - v) ** 4 + 0.34 * clamp((v - 0.72) / 0.28)) * clamp(1.0 - (Math.abs(u) - 0.75) * 4)], i)
  }
  g.putImageData(d, 0, 0); return c
})()
function beam(a) { const [x, y] = starAt(), w = den.u * 170; ctx.globalAlpha = a; ctx.drawImage(ray, x - w / 2, y, w, den.foot - y) }
function frame(now) {
  if (t0 === null) t0 = now
  const t = calm ? 60 : (now - t0) / 1000, gone = (now - last) / 1000, dt = Math.min(0.05, gone); last = now; clock = t
  if ($("game").open && !calm) return requestAnimationFrame(frame)       // the board covers the scene: leave the phone its power
  pace(gone)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(back, 0, 0)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = "center"; ctx.textBaseline = "middle"
  ctx.fillStyle = "#dfe5ff"
  for (const s of stars) { ctx.globalAlpha = calm ? 0.6 : 0.5 + 0.4 * Math.sin(t * 1.1 + s.p); ctx.font = `${s.z}px ${MONO}`; ctx.fillText(s.c, s.x, s.y) }
  sleigh(t); smoke(t); snow(0, 0.4, t, dt); fireworks(t, dt)

  // how bright each bulb is right now: its own rhythm, plus a slow wave along the garland
  const warm = ease((t - LIT) / 1.8), done = opened.size === 5
  for (const b of bulbs) {
    const on = ease((t - b.at) / 0.45), flash = Math.max(0, 1 - Math.abs(t - b.at - 0.2) / 0.45)
    const own = calm ? 0.72 : 0.5 + 0.5 * Math.sin(t * b.speed + b.phase), v = b.wave !== undefined && !calm ? 0.55 * own + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6 - b.wave)) : own
    b.shine = on * Math.min(1, 0.26 + 0.74 * v * v * (3 - 2 * v) + flash * 0.5 + (done ? 0.12 : 0) + (t - party < 5 ? (1 - (t - party) / 5) * (0.5 + 0.5 * Math.sin(t * 9 - b.y * 0.9)) : 0))
  }
  for (let i = 0; i < 5; i++) { const a = ease((t - NAMED - i * 0.24) / 0.6), p = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.9 - i * 0.9); orbGlow[i] = a * (opened.has(i) ? 0.95 : 0.4 + 0.35 * p) }
  while (ripples.length && t - ripples[0].t > 2.2) ripples.shift()

  const holy = ease((t - NAMED - 0.6) / 1.8)
  ctx.globalCompositeOperation = "lighter"
  beam(holy * (done ? 1 : 0.6))
  glow("gold", px(CX), py(19), cw * 38, 0.13 * warm)
  ctx.save(); ctx.translate(...back.pool); ctx.scale(1, 0.2); glow("gold", 0, 0, cw * 34, 0.42 * warm); ctx.restore()
  for (const b of bulbs) glow(b.k, px(b.x), py(b.y), cw * (b.g === "O" ? 3.6 : 3), b.shine * 0.42)
  ctx.globalCompositeOperation = "source-over"

  // characters: they fall into place, flash, then take the light of whatever hangs near them
  const w = slot.w / dpr, h = slot.h / dpr, wrapped = ease((t - BUILD - 0.3) / 0.5)
  if (wrapped > 0) { drawPet(t); drawGift(wrapped) }
  for (const c of live) {
    const age = (t - c.born) / 0.5; if (age <= 0) continue
    const x = px(c.x), y = py(c.y); let v
    if (c.bulb) v = 0.08 + c.shine * 0.8
    else { v = 0.2 + 0.12 * warm; for (const n of c.near) v += n[0].shine * n[1] * 0.8; for (const o of c.orb) v += orbGlow[o[0]] * o[1] * 0.6 }
    if (age < 2) v += (1 - age / 2) * 0.75
    for (const r of ripples) { const d = Math.abs(Math.hypot(x - r.x, y - r.y) - (t - r.t) * cw * 30) / (cw * 5); if (d < 1) v += (1 - d) * (1 - (t - r.t) / 2.2) }
    const fall = age < 1 ? (1 - ease(age)) * ch * 2.2 : 0
    ctx.globalAlpha = age < 1 ? age : 1
    ctx.drawImage(atlas, Math.min(LEVELS - 1, Math.max(0, Math.round(v * (LEVELS - 1)))) * slot.w, slot.at.get(c.g + c.k), slot.w, slot.h, x - w / 2, y - h / 2 - fall, w, h)
  }

  for (const [i, [a, b]] of CANES.entries()) { const on = ease((t - LIT - i * 0.2) / 0.6); if (on > 0) { ctx.save(); ctx.globalAlpha = on; ctx.translate(px(a), py(b) - ch * 0.8); ctx.rotate((i % 2 ? -1 : 1) * (0.1 + (calm ? 0 : 0.05 * Math.sin(t * 1.3 + i * 2)))); if (i % 2) ctx.scale(-1, 1); ctx.drawImage(caneArt, -caneArt.w / 2, 0, caneArt.w, caneArt.h); ctx.restore() } }
  // the stable, and the light in it
  const home = ease((t - BUILD) / 1.2)
  if (home > 0) {
    const [mx, my] = [den.x + den.u * 98, den.y + den.u * 77], breath = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.1)
    ctx.globalAlpha = home; ctx.drawImage(denArt, den.x, den.y, 200 * den.u, 104 * den.u)
    ctx.globalCompositeOperation = "lighter"; glow("star", mx, my, den.u * 70, holy * (0.24 + 0.08 * breath + (done ? 0.1 : 0))); glow("star", mx - den.u * 4, my - den.u * 3, den.u * 24, holy * (0.1 + 0.1 * breath)); ctx.globalCompositeOperation = "source-over"
  }
  drawDancer(t)
  // star
  const s = ease((t - LIT + 0.5) / 0.9), beat = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.5), [sx, sy] = starAt()
  if (s > 0) {
    ctx.globalCompositeOperation = "lighter"; glow("star", sx, sy, SR * (done ? 5.2 : 3.6), s * (0.4 + 0.18 * beat)); ctx.globalCompositeOperation = "source-over"
    const z = SR * 2.5 * (0.4 + 0.6 * s) * (done ? 1.06 + 0.05 * beat : 1); ctx.globalAlpha = s; ctx.drawImage(starArt, sx - z / 2, sy - z / 2, z, z)
    ctx.fillStyle = "#ffe7a3"; ctx.font = `600 ${Math.max(9, cw * 1.3)}px ${MONO}`
    for (let i = 0; i < 10; i++) for (let j = 0; j < (done ? 3 : 2); j++) {     // rays between and beyond the points
      const a = i * Math.PI / 5, r = SR * ((i % 2 ? 0.82 : 1.24) + j * 0.3); if (i === 5 || i === 4 || i === 6) continue
      ctx.globalAlpha = s * (0.75 - j * 0.24) * (calm ? 0.7 : 0.45 + 0.55 * Math.sin(t * 2 - j * 1.1 + i * 1.9) ** 2); ctx.fillText(j ? "." : "+", sx + Math.sin(a) * r, sy - Math.cos(a) * r)
    }
  }
  // her name
  for (let i = 0; i < 5; i++) {
    const a = ease((t - NAMED - i * 0.24) / 0.6); if (a <= 0) continue
    const [x, y] = orbAt(i), gold = opened.has(i), z = R * 2.6 * (0.5 + 0.5 * a)
    ctx.globalCompositeOperation = "lighter"; glow(gold ? "gold" : "red", x, y, R * 2.7, orbGlow[i] * 0.85); ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = a; ctx.drawImage(orbs[i][+gold], x - z / 2, y - z / 2, z, z)
  }
  snow(0.4, 2, t, dt)
  ctx.globalAlpha = 1
  if (t > NAMED + 1.4) ready()
  if (t > WORDS) greet()
  if (!calm) requestAnimationFrame(frame)
}

// ---------- words, lights, cards ----------
const opened = new Set()
let hushed = 0, isReady = false, greeted = false, wanted = null, shown = 0
function hint(s, passing) { if (!passing) { clearTimeout(hushed); hushed = 0 } $("hint").textContent = s; $("hint").classList.add("on") }
function greet() {
  if (greeted) return; greeted = true
  const el = $("greeting"), full = "Merry Christmas, Mavie"; let n = calm ? full.length : 1
  el.classList.add("typing")
  const tick = () => { const at = full.length - NAME.length; el.textContent = full.slice(0, Math.min(n, at))
    if (n > at) { const b = document.createElement("b"); b.textContent = full.slice(at, n); el.append(b) }
    if (n++ < full.length) return setTimeout(tick, 85)
    el.classList.remove("typing"); progress() }
  tick()
}
function addLight(i, label) {
  const b = document.createElement("button"); b.type = "button"; b.className = "light"; b.dataset.i = i
  b.setAttribute("aria-label", label); b.onclick = () => open(i); $("lights").append(b)
}
function ready() { if (isReady) return; isReady = true; [...NAME].forEach((c, i) => addLight(i, `Light ${i + 1} of 5, letter ${c}`)); addLight(6, "The manger"); layout(); if (content) unlocked() }
function daysTo(s) {                                                    // whole days on the viewer’s own calendar, or null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null
  const d = new Date(+m[1], m[2] - 1, +m[3]), n = new Date(); if (d.getMonth() !== m[2] - 1 || d.getDate() !== +m[3]) return null
  return Math.round((d - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5)
}
function countdown() {
  const n = daysTo(content?.visit), w = content?.visitLines || {}, line = n === null ? "" : n < 0 ? w.past : n === 0 ? w.today : n === 1 ? w.tomorrow : w.days
  $("visit").textContent = (line || "").replace("{n}", n); $("visit").hidden = !line
}
let kept = ""
function whisper(line) {                                                // a line that comes and goes, then the hint returns
  if (!hushed) kept = $("hint").textContent
  clearTimeout(hushed); hint(line, true); hushed = setTimeout(() => { hushed = 0; hint(kept) }, 5000)
}
function progress() {                                                   // what is left to open; the star lights up after the last letter
  const left = 5 - opened.size
  if (left) return hint(left === 5 ? "Tap the letters on the tree" : left === 1 ? "One letter left" : `${left} letters left`)
  hint(after ? content.more || "" : "Now touch the star"); if (!document.querySelector('[data-i="5"]')) { addLight(5, "The star"); layout() }
}
function unlocked() {                                                   // extras that only exist in the opened content
  countdown()
  if (content.dog && !document.querySelector('[data-i="7"]')) addLight(7, content.dog.name)
  vw = 0; layout()
}
function pet() { petAt = clock; whisper(content.dog.line); if (calm) { petAt = 60; requestAnimationFrame(frame) } }
let owed = false, after = false                                         // after: the final note has been read
function finale() { celebrate(); if (content.done && !after) whisper(content.done) }
addEventListener("pointerdown", () => document.documentElement.classList.add("touch"), true)       // focus rings are for keyboards
addEventListener("keydown", () => document.documentElement.classList.remove("touch"), true)
addEventListener("visibilitychange", () => { if (!document.hidden) countdown() })
const MANGER = { title: "Unto us a child is born", text: "For unto you is born this day in the city of David a Saviour, which is Christ the Lord.\n\nLuke 2:11" }
function open(i) {
  if (i === 7) return pet()
  if (!content && i !== 6) { wanted = i; $("gate-error").textContent = ""; $("gate").showModal(); if (matchMedia("(hover: hover)").matches) $("secret").focus(); return }
  const c = i === 6 ? MANGER : i < 5 ? content.letters[i] : content.final
  if (i < 5) { opened.add(i); remember() }
  $("card-mark").replaceChildren(...content ? content.tiles.map((e, j) => {                             // her name again, as five elements
    const s = document.createElement("span"), add = (to, tag, v) => { const x = document.createElement(tag); x.textContent = v; to.append(x); return x }, [first, rest] = e.symbol
    s.className = "tile" + (opened.has(j) ? " on" : "") + (j === i ? " now" : ""); add(s, "small", e.number); const b = add(s, "b", first); if (rest) add(b, "span", rest)
    if (j === i) add(s, "i", e.name); return s }) : [])
  $("card-mark").hidden = i === 6; shown = i; $("card-title").textContent = c.title; $("card-text").textContent = c.text
  $("card-play").hidden = !c.game; if (c.game) $("card-play").textContent = c.game.play
  const strip = $("card-photos"), shots = c.photos || []; strip.hidden = !shots.length; strip.classList.toggle("many", shots.length > 1); strip.tabIndex = shots.length > 1 ? 0 : -1
  strip.replaceChildren(...shots.map((p) => { const img = new Image(); img.src = p.src; img.alt = p.alt || ""; if (p.whole) img.className = "whole"; return img }))
  $("card").showModal(); $("card").scrollTop = 0; strip.scrollLeft = 0
  $("card-extra").hidden = !(ART[c.art] || c.line); $("card-extra").className = c.art || ""; $("card-line").textContent = c.line || ""; showArt($("card-art"), c.art); if (calm) requestAnimationFrame(frame)
}
$("card").addEventListener("close", () => {
  ripple(...placeOf(shown)); if (calm) requestAnimationFrame(frame)
  if (shown === 6) return
  const last = opened.size === 5 && (shown === 5 || !document.querySelector('[data-i="5"]'))
  if (shown === 5) { after = true; remember() }
  progress(); if (last) { if ($("game").open) owed = true; else finale() }
})
$("card-play").onclick = () => { const g = content.letters[shown].game; $("card").close(); begin(g) }
$("game").addEventListener("close", () => { if (owed) finale(); owed = false; if (calm) requestAnimationFrame(frame) })
$("card-next").onclick = () => $("card").close()
document.querySelectorAll(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()))
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => {      // a tap outside closes it; its own margins do not
  const b = d.getBoundingClientRect(); if (e.target === d && d.id !== "game" && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) d.close()
}))

// ---------- the secret word: content is AES-GCM encrypted in content.js (see seal.mjs) ----------
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function decrypt(word) {                                          // the words as JSON, a zero byte, then the photos one after another
  const s = window.SEALED, base = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveKey"])
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes(s.salt), iterations: s.n }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"])
  const all = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(s.iv) }, key, bytes(s.data))), end = all.indexOf(0), c = JSON.parse(new TextDecoder().decode(all.subarray(0, end)))
  for (const x of [...c.letters, c.final]) for (const p of x.photos || []) p.src = URL.createObjectURL(new Blob([all.subarray(end + 1 + p.from, end + 1 + p.to)], { type: p.type }))
  return c
}
// phones reload a page left in the background: this tab remembers the word and what was opened, until it is closed
const memory = (v) => { try { if (v) sessionStorage.setItem("mavie", JSON.stringify(v)); else return JSON.parse(sessionStorage.getItem("mavie")) } catch { return null } }
let answer = null
function remember() { if (answer) memory({ answer, opened: [...opened], after }) }
let checking = false
$("gate-form").onsubmit = async (e) => {
  e.preventDefault(); if (checking) return
  if (!window.SEALED) { $("gate-error").textContent = document.readyState === "complete" ? "Refresh the page and try again." : "Still loading. Try again in a moment."; return }
  const word = $("secret").value.trim().toLowerCase().normalize("NFC"); checking = true; $("gate-open").disabled = true; $("gate-open").textContent = "Checking"
  try {
    const c = await decrypt(word); content = c; answer = word; remember(); unlocked()
    if ($("gate").open) { $("gate").close(); open(wanted) }
  } catch { $("gate-error").textContent = "That’s not it. Try again."; $("secret").select() }
  checking = false; $("gate-open").disabled = false; $("gate-open").textContent = "Open"
}
async function arrived() {                                              // content.js comes last, so the tree never waits for it
  if (window.CONTENT) { content = window.CONTENT; if (isReady) unlocked(); return }
  const s = window.SEALED; $("gate-hint").textContent = s?.hint || "Something didn’t load."; if (!s) return
  if (s.letters) {                                                      // one line per letter of the answer
    const box = $("secret"), n = s.letters
    box.className = "slots"; box.style.setProperty("--n", n); box.setAttribute("aria-description", `${n} letters`)
    box.addEventListener("input", (e) => { if (e.isComposing) return; const v = [...box.value.replace(/\s/g, "")].slice(0, n).join(""); if (v !== box.value) box.value = v; $("gate-error").textContent = "" })
  }
  const m = memory(); if (!m?.answer) return
  try { const c = await decrypt(m.answer); if (content) return; content = c; answer = m.answer; m.opened.forEach((i) => opened.add(i)); after = m.after; if (isReady) { unlocked(); progress() } } catch {}
}

// ---------- music box: "Silent Night" (1818, public domain), synthesised here ----------
const TUNE = "G4 3 A4 1 G4 2 E4 6 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 B4 6 C5 4 C5 2 G4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 F5 3 D5 1 B4 2 C5 6 E5 6 C5 3 G4 1 E4 2 G4 3 F4 1 D4 2 C4 12".split(" ")
const BASS = "C3 C3 C3 C3 G3 G3 C3 C3 F3 F3 C3 C3 F3 F3 C3 C3 G3 G3 C3 C3 C3 G3 C3 C3".split(" ")
const hz = (n) => 440 * 2 ** (("C D EF G A B".indexOf(n[0]) + (n[1] - 4) * 12 - 9) / 12)
let ac = null, out = null, timer = 0
function pluck(f, at, vol, len) {
  for (const [m, v] of [[1, 1], [2, 0.32], [4.02, 0.12]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len / m ** 0.5)
    o.connect(g).connect(out); o.start(at); o.stop(at + len)
  }
}
function play() {                                                        // queues one round; the audio clock says when the next is due, so a pause never doubles it
  if (ac.currentTime < due - 1) return
  const beat = 0.27, at = ac.currentTime + 0.1; let n = 0
  for (let i = 0; i < TUNE.length; i += 2) { pluck(hz(TUNE[i]) * 2, at + n * beat, 0.16, 2.2); n += +TUNE[i + 1] }
  BASS.forEach((b, i) => { pluck(hz(b) * 2, at + i * 6 * beat, 0.07, 2.4); pluck(hz(b) * 3, at + (i * 6 + 2) * beat, 0.035, 1.8); pluck(hz(b) * 4, at + (i * 6 + 4) * beat, 0.035, 1.8) })
  due = at + n * beat + 2.4
}
let music = true, due = 0                                                // on by default; browsers keep a page silent until the first tap or key
let stuck = false
function silence() { if (ac) { clearInterval(timer); ac.close().catch(() => {}); ac = null } stuck = false }
function sound(tap) {
  if (!music || document.hidden) return
  if (tap && stuck && ac.state !== "running") silence()                  // iPhones can leave audio stopped for good after a call or a switch of app: start afresh
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback" } catch {}      // heard even with the ring switch on silent
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination); due = 0; play(); timer = setInterval(play, 500)
  }
  if (ac.state !== "running") { const was = ac; ac.resume().catch(() => {}); setTimeout(() => { if (ac === was) stuck = ac.state !== "running" }, 400) }
}
$("music").onclick = () => {
  music = !music
  if (music) sound(true); else silence()
  $("music").setAttribute("aria-pressed", music); $("music").textContent = music ? "music on" : "music off"
}
for (const n of ["touchend", "click", "keydown"]) addEventListener(n, (e) => { if (!e.target.closest?.("#music")) sound(true) }, { capture: true, passive: true })
addEventListener("visibilitychange", () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) sound() })
addEventListener("pointerdown", (e) => { if (!e.target.closest("button, dialog")) ripple(e.clientX, e.clientY) })
addEventListener("resize", () => { layout(); if (calm) requestAnimationFrame(frame) }); layout(); requestAnimationFrame(frame)
