// An ASCII Christmas tree for Mavie. One grid of characters: triangle of needles, frost, a sine-wave
// garland, baubles and a star. Her name hangs on it as five lights; each opens a memory, then the star opens.
"use strict"
const $ = (id) => document.getElementById(id)
const W = 61, H = 34, CX = W >> 1, TOP = 3, BOTTOM = 28
const NAME = "MAVIE"
const HANG = [[8, 0], [12, -0.5], [16, 0.52], [20.5, -0.46], [25, 0.44]]      // row, share of the half-width
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
const COL = {
  pine: "#2aa553", dark: "#17683a", frost: "#f3f6ff", trunk: "#a9713c", gold: "#ffcf4a", red: "#ff4d4a", star: "#ffe08a"
}
const MONO = 'ui-monospace, "SF Mono", Menlo, "DejaVu Sans Mono", Consolas, monospace'
const half = (y) => (y - TOP) * 1.05

let seed = 25                                       // same tree every visit
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (s) => s[Math.floor(rnd() * s.length)]

// ---------- the grid ----------
const grid = Array.from({ length: H }, () => Array(W).fill(null))
const lights = new Map()                            // "x,y" -> light, so nothing is drawn twice
for (let y = BOTTOM + 1; y < BOTTOM + 4; y++) for (let x = CX - 2; x <= CX + 2; x++) grid[y][x] = ["#", "trunk", 1]
for (let y = TOP; y <= BOTTOM; y++) {
  const h = Math.floor(half(y))
  for (let x = CX - h; x <= CX + h; x++) {
    const edge = Math.abs(x - CX) / Math.max(h, 1)
    const g = edge < 0.45 ? pick("@@%&") : edge < 0.8 ? pick("*+o") : pick(".,'")
    grid[y][x] = rnd() < 0.08 + 0.22 * edge ? [pick("*'"), "frost", 0.9] : [g, rnd() > 0.35 ? "pine" : "dark", 1]
  }
}
const near = (x, y) => HANG.some(([r, s]) => Math.abs(y - r) <= 1.2 && Math.abs(x - (CX + s * half(r))) <= 2.6)
const put = (x, y, ch, kind, along) => { if (!near(x, y)) { grid[y][x] = null; lights.set(x + "," + y, { x, y, ch, kind, along }) } }
for (let i = 0; i < 46; i++) {
  const y = TOP + 3 + Math.floor(rnd() * (BOTTOM - TOP - 2)), h = Math.floor(half(y))
  put(CX - h + Math.floor(rnd() * (2 * h + 1)), y, "O", rnd() < 0.5 ? "red" : "gold")
}
for (let y = TOP + 2; y <= BOTTOM; y++) for (const side of [1, -1])
  put(CX + side * Math.trunc(Math.sin((y - TOP) * 0.55) * Math.floor(half(y)) * 0.92), y, "o", "gold", y)
for (let y = TOP; y <= BOTTOM; y++) for (let x = 0; x < W; x++) if (near(x, y)) grid[y][x] = null

// ---------- drawing ----------
const cv = $("scene"), ctx = cv.getContext("2d")
const still = document.createElement("canvas"), sctx = still.getContext("2d")
let vw, vh, dpr, cw, ch, ox, oy, stars = [], flakes = [], halos = {}
function halo(color) {
  const c = document.createElement("canvas"); c.width = c.height = 64
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, color + "aa"); r.addColorStop(0.35, color + "38"); r.addColorStop(1, color + "00")
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c
}
for (const k of ["gold", "red", "star", "frost"]) halos[k] = halo(COL[k])
const px = (x) => ox + (x + 0.5) * cw, py = (y) => oy + (y + 0.5) * ch
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight
  for (const c of [cv, still]) { c.width = vw * dpr; c.height = vh * dpr }
  const flat = vh <= 520, words = flat ? 8 : vw >= 700 ? 215 : 232, top = flat ? 6 : Math.max(18, vh * 0.035)
  const room = (vh - words - top) / 32.5, wide = flat ? vw / 2 : vw
  cw = Math.min((wide - 14) / 55, room / 1.42); ch = Math.min(room, cw * 1.95)
  ox = (flat ? vw / 4 : vw / 2) - (CX + 0.5) * cw
  oy = top + Math.max(0, (vh - words - top - ch * 32.5) / 2)
  seed = 7
  stars = Array.from({ length: Math.round(vw * vh / 5200) }, () => ({ x: rnd() * vw, y: rnd() * vh, c: pick("..··*"), p: rnd() * 6.3 }))
  flakes = Array.from({ length: Math.round(Math.min(130, vw * vh / 5600)) }, () => {
    const z = 0.35 + rnd() * 0.65; return { x: rnd() * vw, y: rnd() * vh, z, c: z > 0.8 ? pick("*❄*") : pick("*·."), p: rnd() * 6.3 } })
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, vw, vh)
  sctx.font = `600 ${cw / 0.6}px ${MONO}`; sctx.textAlign = "center"; sctx.textBaseline = "middle"
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x]) {
    const [g, k] = grid[y][x]; sctx.fillStyle = COL[k]; sctx.fillText(g, px(x), py(y))
  }
  document.querySelectorAll(".light").forEach((b) => { const i = +b.dataset.i
    const [x, y] = i < 5 ? spot(i) : [CX, TOP - 2]; b.style.left = px(x) + "px"; b.style.top = py(y) + "px" })
}
const spot = (i) => [CX + HANG[i][1] * half(HANG[i][0]), HANG[i][0]]
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => 1 - (1 - clamp(v)) ** 3
function glow(kind, x, y, r, a) { ctx.globalAlpha = a; ctx.drawImage(halos[kind], x - r, y - r, r * 2, r * 2) }

const BUILD = 3.6, LIT = 4.2, NAMED = 5.6, WORDS = 7.4       // seconds: needles, lights, her name, greeting
let t0 = null, last = 0
function frame(now) {
  if (t0 === null) t0 = now - (calm ? 60000 : 0)
  const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const sky = ctx.createLinearGradient(0, 0, 0, vh); sky.addColorStop(0, "#070919"); sky.addColorStop(0.62, "#10153a"); sky.addColorStop(1, "#1b2250")
  ctx.globalAlpha = 1; ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, vh)
  ctx.textAlign = "center"; ctx.textBaseline = "middle"
  ctx.fillStyle = "#c4caf0"; ctx.font = `14px ${MONO}`
  for (const s of stars) { ctx.globalAlpha = 0.28 + 0.22 * Math.sin(t * 0.9 + s.p); ctx.fillText(s.c, s.x, s.y) }

  const warm = ease((t - LIT) / 2)
  glow("gold", px(CX), py(17), cw * 36, 0.32 * warm)
  // needles: revealed top-down, with a sparkling front row
  const row = clamp(t / BUILD) * (H - 1) + 1, cut = Math.min(vh, oy + row * ch)
  ctx.globalAlpha = 1; if (cut > 0) ctx.drawImage(still, 0, 0, vw * dpr, cut * dpr, 0, 0, vw, cut)
  const font = `600 ${cw / 0.6}px ${MONO}`; ctx.font = font
  if (t < BUILD && row > TOP && row <= BOTTOM + 1) for (let k = 0, h = half(row); k < 9; k++) {
    const x = px(CX + (Math.random() * 2 - 1) * h), y = oy + row * ch
    glow("gold", x, y, cw * 2.4, 0.7); ctx.globalAlpha = 1; ctx.fillStyle = COL.frost; ctx.fillText("*", x, y)
  }
  // garland and baubles, each on its own rhythm; a slow wave runs down the garland
  for (const l of lights.values()) {
    const on = ease((t - LIT - (l.y - TOP) * 0.035) / 0.6); if (on <= 0) { continue }
    const p = calm ? 0.8 : l.along ? 0.5 + 0.5 * Math.sin(t * 2 - l.along * 0.55) : 0.5 + 0.5 * Math.sin(t * 2.3 + l.x * 7 + l.y * 13)
    const x = px(l.x), y = py(l.y)
    glow(l.kind, x, y, cw * 2.5, on * (0.12 + 0.55 * p)); ctx.globalAlpha = on * (0.5 + 0.5 * p); ctx.fillStyle = COL[l.kind]; ctx.fillText(l.ch, x, y)
  }
  // star
  const s = ease((t - LIT) / 1.2), beat = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.7), big = opened.size === 5 ? 1.5 : 1
  if (s > 0) {
    const x = px(CX), y = py(TOP - 2); glow("star", x, y, cw * 9 * big * s, 0.55 + 0.35 * beat)
    ctx.fillStyle = COL.gold; ctx.globalAlpha = s * (0.6 + 0.4 * beat)
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0]]) ctx.fillText("+", x + dx * cw * 1.25 * big, y + dy * ch * 0.8 * big)
    ctx.globalAlpha = s; ctx.fillStyle = "#fff6d8"; ctx.font = `700 ${cw * 3 * big}px ${MONO}`; ctx.fillText("*", x, y + cw * 0.55 * big); ctx.font = font
  }
  // her name
  for (let i = 0; i < 5; i++) {
    const a = ease((t - NAMED - i * 0.28) / 0.7); if (a <= 0) continue
    const [gx, gy] = spot(i), x = px(gx), y = py(gy), seen = opened.has(i), r = Math.max(12.5, cw * 2.05) * (0.6 + 0.4 * a)
    const p = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.9)
    glow("gold", x, y, r * 3, a * (seen ? 0.25 : 0.4 + 0.5 * p))
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = seen ? "#7a1f27" : "#c8202b"; ctx.fill()
    ctx.lineWidth = 1.5; ctx.strokeStyle = COL.gold; ctx.stroke()
    ctx.fillStyle = "#fff3cf"; ctx.font = `700 ${r * 1.3}px ${MONO}`; ctx.fillText(NAME[i], x, y + r * 0.07); ctx.font = font
  }
  // snow in front
  ctx.fillStyle = "#f3f6ff"
  for (const f of flakes) {
    if (!calm) { f.y += dt * (14 + 34 * f.z); f.x += Math.sin(t * 0.7 + f.p) * dt * 9; if (f.y > vh + 10) { f.y = -10; f.x = Math.random() * vw } }
    ctx.globalAlpha = 0.2 + 0.5 * f.z; ctx.font = `${8 + 8 * f.z}px ${MONO}`; ctx.fillText(f.c, f.x, f.y)
  }
  ctx.globalAlpha = 1
  if (t > NAMED + 1.6) ready()
  if (t > WORDS) greet()
  requestAnimationFrame(frame)
}

// ---------- words, lights, cards ----------
const opened = new Set()
let content = window.CONTENT || null, isReady = false, greeted = false, wanted = null
function hint(s) { $("hint").textContent = s; $("hint").classList.add("on") }
function greet() {
  if (greeted) return; greeted = true
  const el = $("greeting"), full = "Merry Christmas, Mavie"; let n = calm ? full.length : 0
  el.classList.add("typing")
  const tick = () => { el.textContent = full.slice(0, n)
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
  $("card-mark").textContent = i < 5 ? NAME[i] : "*"; $("card-title").textContent = c.title; $("card-text").textContent = c.text
  const img = $("card-photo"); img.hidden = !c.photo; if (c.photo) { img.src = c.photo; img.alt = c.alt || "" } else img.removeAttribute("src")
  $("card").showModal(); $("card").scrollTop = 0; if (i < 5) opened.add(i)
}
$("card").addEventListener("close", () => {
  const left = 5 - opened.size
  if (left) hint(left === 1 ? "One letter left" : `${left} letters left`)
  else { hint("Now touch the star"); if (!document.querySelector('[data-i="5"]')) { addLight(5, "The star"); layout() } }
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
  $("music").setAttribute("aria-pressed", on); $("music").textContent = "Music: " + (on ? "on" : "off")
}
addEventListener("resize", layout); layout(); requestAnimationFrame(frame)
