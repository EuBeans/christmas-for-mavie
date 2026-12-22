// An ASCII Christmas tree for Mavie. Everything is a character: needles, frost, a draped garland, baubles,
// presents, snow. Her name hangs on the garland as five ornaments; each opens a memory, then the star opens.
"use strict"
const $ = (id) => document.getElementById(id)
const CX = 30, TOP = 3, BOTTOM = 28, GROUND = 32
const NAME = "MAVIE", HANG = [0.02, -0.44, 0.44, -0.46, 0.42]           // where each letter hangs, share of the half-width
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
const MONO = 'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace'
const RAMP = {                                                          // unlit -> lit -> brightest
  pine: ["#1f8a48", "#3cc266", "#d6f08c"], dark: ["#125232", "#25854a", "#a3cf6a"], frost: ["#a9b8e2", "#f1f4ff", "#fffbe6"],
  wire: ["#6e5220", "#c79a3c", "#ffe9a6"], gold: ["#7d5c1c", "#ffcb45", "#fff4c4"], red: ["#7c1d28", "#ff4b48", "#ffc3a6"],
  trunk: ["#6d4526", "#a9713c", "#e0a665"], wrap: ["#b02a36", "#e2454a", "#ff8d78"], ribbon: ["#a87f2c", "#f0c04c", "#fff0b8"], paper: ["#7488cc", "#b4c3f5", "#f1f4ff"]
}
const LEVELS = 14
const half = (y) => (y - TOP) * 1.05
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => 1 - (1 - clamp(v)) ** 3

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
    set(x, y, bulb ? "o" : "~", bulb ? "gold" : "wire", bulb ? { dy: fy - y, bulb: true, at, wave: n * 2.2 + i / 90 } : { dy: fy - y })
  }
}
for (let tries = 0, n = 0; tries < 900 && n < 30; tries++) {            // baubles, kept apart from everything else that shines
  const y = TOP + 3 + Math.floor(Math.sqrt(rnd()) * (BOTTOM - TOP - 2)), h = Math.floor(half(y)), x = CX - h + Math.floor(rnd() * (2 * h + 1))
  let ok = y <= BOTTOM && spots.every(([a, b]) => Math.hypot(x - a, (y - b) * 1.9) > 5)
  for (const c of cells.values()) if (c.bulb && Math.hypot(c.x - x, (c.y - y) * 1.9) < (c.g === "O" ? 4.6 : 2)) { ok = false; break }
  if (ok) { set(x, y, "O", n++ % 3 ? "red" : "gold", { bulb: true, at: LIT + 0.3 + rnd() * 1.4 }) }
}
for (let y = BOTTOM + 1; y <= GROUND; y++) for (let x = CX - 2; x <= CX + 2; x++) set(x, y, "#", "trunk")
const present = (x0, y0, rows) => rows.forEach((r, j) => [...r].forEach((g, i) => {
  if (g === " ") return
  const k = "\\/o+".includes(g) ? "ribbon" : g === "#" ? "wrap" : "paper"; set(x0 + i, y0 + j, g, k, { gift: true }) }))
present(CX - 14, 29, ["  \\o/  ", "###+###", "+++++++", "###+###"])
present(CX - 6, 30, ["\\o/", "%+%", "%+%"])
present(CX + 5, 30, [" \\o/ ", "%%+%%", "%%+%%"])
present(CX + 12, 30, ["\\o/", "#+#", "#+#"])
for (const c of cells.values()) {
  c.y += c.dy || 0                                                      // the garland hangs in a smooth curve, off the grid
  c.born = c.gift ? BUILD + 0.15 + rnd() * 0.4 : (Math.max(0, c.y - TOP) / 29) * (BUILD - 0.5) + rnd() * 0.45
  c.speed = 1.1 + rnd() * 1.7; c.phase = rnd() * 6.3; c.shine = 0
}
const bulbs = [...cells.values()].filter((c) => c.bulb)

// ---------- layout: everything that does not move is drawn once ----------
const cv = $("scene"), ctx = cv.getContext("2d", { alpha: false })
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c }
let vw = 0, vh = 0, dpr, cw, ch, ox, oy, R, SR, back, atlas, slot, live = [], stars = [], flakes = [], orbs = [], starArt
const px = (x) => ox + (x + 0.5) * cw, py = (y) => oy + (y + 0.5) * ch
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, v) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((c, i) => Math.round(c + (q[i] - c) * v))})` }
const shade = (k, v) => v < 0.5 ? mix(RAMP[k][0], RAMP[k][1], v * 2) : mix(RAMP[k][1], RAMP[k][2], v * 2 - 1)
function halo(color) {                                                  // smooth falloff, so no visible rim
  const c = canvas(128, 128), g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64), [a, b, d] = rgb(color)
  for (let i = 0; i <= 10; i++) r.addColorStop(i / 10, `rgba(${a},${b},${d},${(1 - i / 10) ** 2.6})`)
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c
}
const halos = { gold: halo("#ffb52e"), red: halo("#ff3b3b"), star: halo("#ffd98a") }
function pen(c, scale = dpr) { const g = c.getContext("2d"); g.setTransform(scale, 0, 0, scale, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; return g }

function layout() {
  if (innerWidth === vw && innerHeight === vh) return place()
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr
  const flat = vh <= 520, words = flat ? 14 : vw >= 700 ? 176 : 164, top = flat ? 10 : 22, rows = 36.4
  const room = (vh - words - top) / rows, wide = flat ? vw * 0.52 : vw
  cw = Math.min((wide - 12) / 53.5, room / 1.55); ch = Math.min(room, cw * 2.15)
  ox = (flat ? vw * 0.27 : vw / 2) - (CX + 0.5) * cw
  oy = top + (vh - words - top - ch * rows) * 0.6 + ch * 2.4
  R = Math.max(14.5, cw * 2.55); SR = Math.max(27, cw * 4.1)
  drawAtlas(); drawBack(flat); drawOrbs(); drawStar()
  live = [...cells.values()].filter((c) => c.gift || spots.every(([a, b]) => Math.hypot(px(c.x) - px(a), py(c.y) - py(b)) > R + cw * 0.55))
  const lit = live.filter((c) => c.bulb)
  for (const c of live) {                                               // which bulbs light this cell, and how strongly
    c.near = []
    if (!c.bulb) for (const b of lit) { const d = Math.hypot(px(c.x) - px(b.x), py(c.y) - py(b.y)) / cw; if (d < 5.2) c.near.push([b, (1 - d / 5.2) ** 1.6 * 0.62]) }
    c.orb = spots.map(([a, b], i) => [i, Math.hypot(px(c.x) - px(a), py(c.y) - py(b)) / R]).filter(([, d]) => d < 2.9).map(([i, d]) => [i, (1 - d / 2.9) * 0.75])
  }
  seed = 11
  flakes = Array.from({ length: Math.round(Math.min(150, 26 + vw * vh / 7000)) }, () => {
    const z = rnd() ** 1.6; return { x: rnd() * vw, y: rnd() * vh, z, c: z > 0.55 ? "*" : pick("*·."), p: rnd() * 6.3 } }).sort((a, b) => a.z - b.z)
  place(); if (calm) requestAnimationFrame(frame)
}
function place() {
  document.querySelectorAll(".light").forEach((b) => { const [x, y] = b.dataset.i < 5 ? orbAt(+b.dataset.i) : starAt(); b.style.left = x + "px"; b.style.top = y + "px" })
}
const orbAt = (i) => [px(spots[i][0]), py(spots[i][1])], starAt = () => [px(CX), py(TOP) - ch * 0.35 - SR * 0.78]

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
  // far pines, two depths
  const f = Math.max(6.5, Math.min(cw, 9)), step = f * 1.55
  for (const [col, tall, gap] of [["#17284d", 9, 9], ["#1b3a52", 6, 13]]) {
    g.fillStyle = col; g.globalAlpha = 0.85; g.font = `600 ${f / 0.6}px ${MONO}`
    for (let x = -f * 4; x < vw + f * 4; x += f * (gap + rnd() * gap)) {
      const n = tall - Math.floor(rnd() * 4), foot = hill(x) + step * 0.3
      for (let r = 0; r < n; r++) for (let i = -Math.floor(r * 0.62); i <= Math.floor(r * 0.62); i++) g.fillText(r ? pick("^^*'") : ".", x + i * f, foot - (n - r) * step)
    }
  }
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
  back.pool = [px(CX), base + ch * 0.6]; back.ground = flat ? vh : base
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
function snow(from, to, t, dt) {
  ctx.fillStyle = "#e8edff"
  for (const f of flakes) {
    if (f.z < from || f.z >= to) continue
    if (!calm) { f.y += dt * (12 + 40 * f.z); f.x += Math.sin(t * 0.6 + f.p) * dt * (5 + 9 * f.z); if (f.y > vh + 10) { f.y = -10; f.x = Math.random() * vw } }
    ctx.globalAlpha = (0.16 + 0.55 * f.z) * (f.y < back.ground ? 1 : Math.max(0.25, 1 - (f.y - back.ground) / 70)); ctx.font = `${8 + 9 * f.z}px ${MONO}`; ctx.fillText(f.c, f.x, f.y)
  }
}
function frame(now) {
  if (t0 === null) t0 = now
  const t = calm ? 60 : (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now; clock = t
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(back, 0, 0)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = "center"; ctx.textBaseline = "middle"
  ctx.fillStyle = "#dfe5ff"
  for (const s of stars) { ctx.globalAlpha = calm ? 0.6 : 0.5 + 0.4 * Math.sin(t * 1.1 + s.p); ctx.font = `${s.z}px ${MONO}`; ctx.fillText(s.c, s.x, s.y) }
  snow(0, 0.5, t, dt)

  // how bright each bulb is right now: its own rhythm, plus a slow wave along the garland
  const warm = ease((t - LIT) / 1.8), done = opened.size === 5
  for (const b of bulbs) {
    const on = ease((t - b.at) / 0.45), flash = Math.max(0, 1 - Math.abs(t - b.at - 0.2) / 0.45)
    const own = calm ? 0.72 : 0.5 + 0.5 * Math.sin(t * b.speed + b.phase), v = b.wave !== undefined && !calm ? 0.55 * own + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6 - b.wave)) : own
    b.shine = on * Math.min(1, 0.26 + 0.74 * v * v * (3 - 2 * v) + flash * 0.5 + (done ? 0.12 : 0))
  }
  for (let i = 0; i < 5; i++) { const a = ease((t - NAMED - i * 0.24) / 0.6), p = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.9 - i * 0.9); orbGlow[i] = a * (opened.has(i) ? 0.95 : 0.4 + 0.35 * p) }
  while (ripples.length && t - ripples[0].t > 2.2) ripples.shift()

  ctx.globalCompositeOperation = "lighter"
  glow("gold", px(CX), py(19), cw * 38, 0.13 * warm)
  ctx.save(); ctx.translate(...back.pool); ctx.scale(1, 0.2); glow("gold", 0, 0, cw * 34, 0.42 * warm); ctx.restore()
  for (const b of bulbs) glow(b.k, px(b.x), py(b.y), cw * (b.g === "O" ? 3.6 : 3), b.shine * 0.42)
  ctx.globalCompositeOperation = "source-over"

  // characters: they fall into place, flash, then take the light of whatever hangs near them
  const w = slot.w / dpr, h = slot.h / dpr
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
  snow(0.5, 2, t, dt)
  ctx.globalAlpha = 1
  if (t > NAMED + 1.4) ready()
  if (t > WORDS) greet()
  if (!calm) requestAnimationFrame(frame)
}

// ---------- words, lights, cards ----------
const opened = new Set()
let content = window.CONTENT || null, isReady = false, greeted = false, wanted = null, shown = 0
function hint(s) { $("hint").textContent = s; $("hint").classList.add("on") }
function greet() {
  if (greeted) return; greeted = true
  const el = $("greeting"), full = "Merry Christmas, Mavie"; let n = calm ? full.length : 1
  el.classList.add("typing")
  const tick = () => { const at = full.length - NAME.length; el.textContent = full.slice(0, Math.min(n, at))
    if (n > at) { const b = document.createElement("b"); b.textContent = full.slice(at, n); el.append(b) }
    if (n++ < full.length) return setTimeout(tick, 85)
    el.classList.remove("typing"); if (!opened.size) hint("Tap the letters on the tree") }
  tick()
}
function addLight(i, label) {
  const b = document.createElement("button"); b.type = "button"; b.className = "light"; b.dataset.i = i
  b.setAttribute("aria-label", label); b.onclick = () => open(i); $("lights").append(b)
}
function ready() { if (isReady) return; isReady = true; [...NAME].forEach((c, i) => addLight(i, `Light ${i + 1} of 5, letter ${c}`)); layout() }
function open(i) {
  if (!content) { wanted = i; $("gate-error").textContent = ""; $("gate").showModal(); return }
  const c = i < 5 ? content.letters[i] : content.final
  if (i < 5) opened.add(i)
  $("card-mark").replaceChildren(...[...NAME].map((l, j) => { const s = document.createElement("span"); s.textContent = l
    s.className = (opened.has(j) ? "on" : "") + (j === i ? " now" : ""); return s }))
  shown = i; $("card-title").textContent = c.title; $("card-text").textContent = c.text
  const img = $("card-photo"); img.hidden = !c.photo; if (c.photo) { img.src = c.photo; img.alt = c.alt || "" } else img.removeAttribute("src")
  $("card").showModal(); $("card").scrollTop = 0; if (calm) requestAnimationFrame(frame)
}
$("card").addEventListener("close", () => {
  const left = 5 - opened.size; ripple(...(shown < 5 ? orbAt(shown) : starAt())); if (calm) requestAnimationFrame(frame)
  if (left) hint(left === 1 ? "One letter left" : `${left} letters left`)
  else { hint(shown === 5 ? "" : "Now touch the star"); if (!document.querySelector('[data-i="5"]')) { addLight(5, "The star"); layout() } }
})
$("card-next").onclick = () => $("card").close()
document.querySelectorAll(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()))
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close() }))

// ---------- the secret word: content is AES-GCM encrypted in content.js (see seal.mjs) ----------
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
$("gate-form").onsubmit = async (e) => {
  e.preventDefault(); const s = window.SEALED
  try {
    const word = $("secret").value.trim().toLowerCase().normalize("NFC")
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveKey"])
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes(s.salt), iterations: s.n }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"])
    content = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(s.iv) }, key, bytes(s.data))))
    $("gate").close(); open(wanted)
  } catch { $("gate-error").textContent = "That’s not it. Try again." }
}
if (window.SEALED && window.SEALED.hint) $("gate-hint").textContent = window.SEALED.hint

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
function play() {
  const beat = 0.27, at = ac.currentTime + 0.1; let n = 0
  for (let i = 0; i < TUNE.length; i += 2) { pluck(hz(TUNE[i]) * 2, at + n * beat, 0.16, 2.2); n += +TUNE[i + 1] }
  BASS.forEach((b, i) => { pluck(hz(b) * 2, at + i * 6 * beat, 0.07, 2.4); pluck(hz(b) * 3, at + (i * 6 + 2) * beat, 0.035, 1.8); pluck(hz(b) * 4, at + (i * 6 + 4) * beat, 0.035, 1.8) })
  timer = setTimeout(play, (n * beat + 1.5) * 1000)
}
$("music").onclick = () => {
  const on = $("music").getAttribute("aria-pressed") !== "true"
  if (on) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.8; out.connect(ac.destination); play() }
  else { clearTimeout(timer); ac.close(); ac = null }
  $("music").setAttribute("aria-pressed", on); $("music").textContent = on ? "music on" : "music off"
}
addEventListener("pointerdown", (e) => { if (!e.target.closest("button, dialog")) ripple(e.clientX, e.clientY) })
addEventListener("resize", layout); layout(); requestAnimationFrame(frame)
