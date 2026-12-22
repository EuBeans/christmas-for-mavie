// A short board game for two: place shapes so they touch your own at a corner, never along a side.
// Every personal word comes from the unlocked content; without it nothing here can be opened.
"use strict"
const N = 8, HOME = [[2, 5], [5, 2]]
const SHAPES = ["X", "XX", "XXX", "XX/X", "XX/XX", "XXX/.X", "XXX/X", "XX/.XX"].map((s) => s.split("/").flatMap((r, y) => [...r].flatMap((c, x) => c === "X" ? [[x, y]] : [])))
const tidy = (p) => { const a = Math.min(...p.map((c) => c[0])), b = Math.min(...p.map((c) => c[1])); return p.map(([x, y]) => [x - a, y - b]).sort((m, n) => m[1] - n[1] || m[0] - n[0]) }
const turned = (p) => tidy(p.map(([x, y]) => [-y, x])), flipped = (p) => tidy(p.map(([x, y]) => [-x, y]))
const FORMS = SHAPES.map((p) => { const all = new Map(); for (let q of [tidy(p), flipped(p)]) for (let i = 0; i < 4; i++) { all.set(JSON.stringify(q), q); q = turned(q) } return [...all.values()] })
const newMatch = () => ({ board: Array(N * N).fill(0), left: [[...SHAPES.keys()], [...SHAPES.keys()]], score: [0, 0] })

function fits(m, who, cells) {
  const mine = who + 1, own = (x, y) => x >= 0 && y >= 0 && x < N && y < N && m.board[y * N + x] === mine; let corner = false
  for (const [x, y] of cells) {
    if (x < 0 || y < 0 || x >= N || y >= N || m.board[y * N + x]) return false
    if (own(x - 1, y) || own(x + 1, y) || own(x, y - 1) || own(x, y + 1)) return false
    corner ||= m.score[who] ? own(x - 1, y - 1) || own(x + 1, y - 1) || own(x - 1, y + 1) || own(x + 1, y + 1) : x === HOME[who][0] && y === HOME[who][1]
  }
  return corner
}
const shift = (form, x, y) => form.map(([a, b]) => [a + x, b + y])
function* places(m, who, forms) { for (const form of forms) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(m, who, shift(form, x, y))) yield { form, x, y } }
const canUse = (m, who, id) => !places(m, who, FORMS[id]).next().done
function put(m, who, id, cells) { for (const [x, y] of cells) m.board[y * N + x] = who + 1; m.left[who] = m.left[who].filter((i) => i !== id); m.score[who] += cells.length }
function corners(m, who) {                                              // open cells where the next shape could start
  const list = []; if (!m.score[who]) return [HOME[who]]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(m, who, [[x, y]])) list.push([x, y])
  return list
}
const room = (m, who) => m.left[who].reduce((sum, id) => { let n = 0; for (const _ of places(m, who, FORMS[id])) n++; return sum + (n ? SHAPES[id].length * (1 + Math.min(n, 12) / 12) : 0) }, 0)
function reply(m, who, random = Math.random) {                          // the biggest shape that keeps its own way open and closes hers
  let best = null, top = -Infinity
  for (const id of m.left[who]) for (const p of [...places(m, who, FORMS[id])]) {
    const cells = shift(p.form, p.x, p.y), next = { board: [...m.board], left: [[...m.left[0]], [...m.left[1]]], score: [...m.score] }; put(next, who, id, cells)
    const v = cells.length * 2 + room(next, who) - room(next, 1 - who) * 1.2 + random() * 0.5; if (v > top) { top = v; best = { id, cells } }
  }
  return best
}
function lastWord(m) {                                                  // the house always wins: if it is not ahead at the end, it finds one more piece, and another
  const need = Math.min(4, m.score[0] - m.score[1] + 1); if (need < 1) return null
  const free = [], mine = []; m.board.forEach((v, i) => { const c = [i % N, Math.floor(i / N)]; if (!v) free.push(c); else if (v === 2) mine.push(c) })
  const cells = []                                                      // grown from its own shapes, square by square
  while (cells.length < need && free.length) {
    const from = [...mine, ...cells], d = (c) => Math.min(...from.map(([x, y]) => Math.abs(x - c[0]) + Math.abs(y - c[1])), 99); free.sort((p, q) => d(p) - d(q)); cells.push(free.shift())
  }
  return cells
}

// ---------- on screen ----------
const bc = $("board"), bg = bc.getContext("2d"), tray = $("tray"), TINT = [["#7a5310", "#ffcf52", "#fff3c0"], ["#1c3f78", "#5fa8f5", "#d9ecff"]]
let match = null, words = null, over = true, busy = false, found = 0, marks = [], ghost = null, fresh = [], freshAt = 0, side = 0, stageLoop = 0, wait = 0
const legal = () => !!ghost && fits(match, 0, shift(ghost.form, ghost.x, ghost.y))
const say = (s) => ($("game-say").textContent = s)
SHAPES.forEach((p, id) => {
  const b = document.createElement("button"), w = Math.max(...p.map((c) => c[0])) + 1, h = Math.max(...p.map((c) => c[1])) + 1; b.type = "button"
  b.setAttribute("aria-label", `Shape ${id + 1}, ${p.length} ${p.length === 1 ? "square" : "squares"}`)
  const small = document.createElement("span"); small.style.gridTemplateColumns = `repeat(${w}, 1fr)`; b.append(small)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = document.createElement("i"); if (p.some((c) => c[0] === x && c[1] === y)) i.className = "on"; small.append(i) }
  tray.append(b)
  b.onclick = (e) => { if (busy || over) return; if (ghost?.id !== id) choose(id); if (e.detail === 0) bc.focus() }
  b.onpointerdown = () => { if (!busy && !over && !b.disabled && ghost?.id !== id) choose(id) }
  b.onpointermove = (e) => { if (e.buttons && ghost?.id === id) drag(e) }
})
function near(forms, x, y, max = 99) {                                  // the closest legal spot to a point, in cells
  let best = null, d = max
  for (const p of places(match, 0, forms)) { const e = Math.hypot(p.x + mid(p.form, 0) - x, p.y + mid(p.form, 1) - y); if (e < d) { d = e; best = p } }
  return best
}
const mid = (form, i) => (Math.max(...form.map((c) => c[i])) + 1) / 2
function choose(id) {
  const from = ghost ? [ghost.x + 1, ghost.y + 1] : [N / 2, N / 2], base = FORMS[id][0], p = near([base], ...from) || near(FORMS[id], ...from); if (!p) return
  ghost = { id, ...p }; refresh(); say(HELP)
}
const HELP = "Tap + to move, shape to turn."
function spin() {                                                       // the next way round that fits, as close by as possible
  if (!ghost || busy || over) return
  const all = FORMS[ghost.id], at = all.findIndex((f) => JSON.stringify(f) === JSON.stringify(ghost.form)), x = ghost.x + mid(ghost.form, 0), y = ghost.y + mid(ghost.form, 1)
  for (const max of [2.6, 99]) for (let i = 1; i < all.length; i++) { const p = near([all[(at + i) % all.length]], x, y, max); if (p) { ghost = { id: ghost.id, ...p }; refresh(); return } }
  say(all.length > 1 ? "It only fits this way round." : "This one looks the same every way.")
}
const inside = (form, x, y) => ({ x: Math.max(0, Math.min(N - 2 * mid(form, 0), x)), y: Math.max(0, Math.min(N - 2 * mid(form, 1), y)) })
function drag(e) {                                                       // the shape rides just above the finger, never under it
  if (!ghost || busy || over) return
  const r = bc.getBoundingClientRect(), c = r.width / N, x = (e.clientX - r.left) / c, y = (e.clientY - r.top) / c - (e.pointerType === "touch" ? mid(ghost.form, 1) + 0.95 : 0)
  if (y > N - mid(ghost.form, 1) + 0.6 || y < -1.5 || x < -1 || x > N + 1) { hold(r.left + x * c, r.top + y * c, c); if (!lifted) { lifted = true; paint() } return }
  letGo()
  const p = near([ghost.form], x, y, match.score[0] ? 1.7 : 99) || { form: ghost.form, ...inside(ghost.form, Math.round(x - mid(ghost.form, 0)), Math.round(y - mid(ghost.form, 1))) }
  if (p.x !== ghost.x || p.y !== ghost.y) { ghost = { id: ghost.id, ...p }; refresh() }
}
const held = $("held"); let lifted = false, press = null
function hold(x, y, c) {                                                // the shape in the hand, while it is off the board
  const w = mid(ghost.form, 0) * 2 * c, h = mid(ghost.form, 1) * 2 * c, r = Math.min(devicePixelRatio || 1, 3), key = ghost.id + JSON.stringify(ghost.form) + c
  if (held.dataset.key !== key) { held.dataset.key = key; held.width = w * r; held.height = h * r; held.style.width = w + "px"; held.style.height = h + "px"; const g = held.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; for (const [a, b] of ghost.form) square(g, c, a, b, 0) }
  held.hidden = false; held.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px)`
}
function letGo() { held.hidden = true; if (lifted) { lifted = false; paint() } }
// a tap on the board brings the shape there, turned to fit; a tap on the shape turns it; moving picks it up
function tapAt(e) {
  const r = bc.getBoundingClientRect(), c = r.width / N, x = (e.clientX - r.left) / c, y = (e.clientY - r.top) / c, on = (q) => shift(q.form, q.x, q.y).some(([a, b]) => a === Math.floor(x) && b === Math.floor(y))
  if (!ghost) return say("Pick a shape below first.")
  if (on(ghost)) return spin()
  const covers = (forms) => [...places(match, 0, forms)].filter(on).sort((p, q) => far(p) - far(q))[0], far = (p) => Math.hypot(p.x + mid(p.form, 0) - x, p.y + mid(p.form, 1) - y)
  const p = covers([ghost.form]) || covers(FORMS[ghost.id]) || near([ghost.form], x, y, 2); if (!p) return say("It doesn’t fit there. Try a +.")
  ghost = { id: ghost.id, ...p }; refresh(); say(HELP)
}
bc.onpointerdown = (e) => { try { bc.setPointerCapture(e.pointerId) } catch {} press = { x: e.clientX, y: e.clientY, moved: false } }
bc.onpointermove = (e) => { if (!press || !e.buttons) return; if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) press.moved = true; if (press.moved) drag(e) }
bc.addEventListener("pointerup", (e) => { if (press && !press.moved && !busy && !over) tapAt(e); press = null })
for (const n of [bc, tray]) { n.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false }); n.addEventListener("pointercancel", () => { press = null; letGo() }) }   // no scrolling or zooming mid-move
bc.addEventListener("dblclick", (e) => e.preventDefault())
const settle = () => { letGo(); if (!ghost || busy || over || legal()) return; const p = near([ghost.form], ghost.x + mid(ghost.form, 0), ghost.y + mid(ghost.form, 1), 4); if (p) { ghost = { id: ghost.id, ...p }; refresh(); say(HELP) } else say("Corners only, never sides.") }   // let go near a legal spot and it slides there
bc.addEventListener("pointerup", settle); tray.addEventListener("pointerup", settle)
$("game").addEventListener("keydown", (e) => {
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (move && ghost && !busy) { e.preventDefault(); Object.assign(ghost, inside(ghost.form, ghost.x + move[0], ghost.y + move[1])); refresh() }
  else if (e.key === "r" || e.key === "R") spin()
  else if ((e.key === "Enter" || e.key === " ") && e.target === bc) { e.preventDefault(); drop() }
})
$("turn").onclick = spin; $("place").onclick = () => drop()

function refresh() {
  [...tray.children].forEach((b, id) => { const used = !match.left[0].includes(id); b.classList.toggle("used", used); b.disabled = used || over || !canUse(match, 0, id); b.setAttribute("aria-pressed", ghost?.id === id) })
  $("place").disabled = busy || !legal(); $("turn").disabled = busy || !ghost
  marks = busy || over ? [] : corners(match, 0); if (ghost && marks.length) { const cover = new Set(); for (const q of places(match, 0, FORMS[ghost.id])) for (const [x, y] of shift(q.form, q.x, q.y)) cover.add(y * N + x); marks = marks.filter(([x, y]) => cover.has(y * N + x)) }
  paint()
}
function square(g, c, x, y, who, a = 1, z = 1) {
  const [lo, hi, top] = TINT[who], s = c * 0.93 * z, l = (x + 0.5) * c - s / 2, t = (y + 0.5) * c - s / 2, f = g.createLinearGradient(l, t, l + s, t + s); f.addColorStop(0, hi); f.addColorStop(1, lo)
    g.globalAlpha = a; g.fillStyle = f; g.fillRect(l, t, s, s); g.fillStyle = top; g.font = `700 ${c * 0.62 * z}px ${MONO}`; g.globalAlpha = a * 0.85; g.fillText("@", (x + 0.5) * c, (y + 0.52) * c); g.globalAlpha = 1
}
function paint() {
  const r = Math.min(devicePixelRatio || 1, 3), size = bc.clientWidth; if (!size || !match) return
  if (bc.width !== Math.round(size * r)) bc.width = bc.height = Math.round(size * r)
  const c = size / N, g = bg; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, size, size); g.textAlign = "center"; g.textBaseline = "middle"
  g.font = `600 ${c * 0.42}px ${MONO}`; g.fillStyle = "#3d4a86"; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!match.board[y * N + x]) g.fillText("·", (x + 0.5) * c, (y + 0.5) * c)
  const cell = (...v) => square(g, c, ...v)

  const q = calm ? 1 : Math.min(1, (performance.now() - freshAt) / 260)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = match.board[y * N + x]; if (v) cell(x, y, v - 1, 1, fresh.some((p) => p[0] === x && p[1] === y) ? 0.4 + 0.6 * smooth(q) : 1) }
  if (!match.score[1]) { g.fillStyle = TINT[1][1]; g.font = `700 ${c * 0.7}px ${MONO}`; g.fillText("o", (HOME[1][0] + 0.5) * c, (HOME[1][1] + 0.5) * c) }
  g.font = `700 ${c * 0.7}px ${MONO}`; for (const [x, y] of marks) { g.fillStyle = "rgb(255 207 82 / .2)"; g.fillRect(x * c + 2, y * c + 2, c - 4, c - 4); g.fillStyle = TINT[0][1]; g.fillText("+", (x + 0.5) * c, (y + 0.52) * c) }      // where the shape in play can start
  if (ghost && !over && !lifted) { const ok = legal(); for (const [x, y] of shift(ghost.form, ghost.x, ghost.y)) { cell(x, y, 0, ok ? 0.75 : 0.28); g.strokeStyle = ok ? "#fff6d0" : "#ff6a66"; g.lineWidth = 2; g.strokeRect(x * c + 2, y * c + 2, c - 4, c - 4) } }
  if (q < 1) requestAnimationFrame(paint)
}
// one running count of games won: the record so far comes with the unlocked words, games played here are added on this phone
let played = [0, 0]; try { const r = JSON.parse(localStorage.getItem("played")); if (Array.isArray(r) && r.length === 2 && r.every(Number.isInteger)) played = r } catch {}
const tally = () => { const [a, b] = words.record || [0, 0]; $("game-you").textContent = a + played[0]; $("game-me").textContent = b + played[1] }
function begin(text) {                                                  // open the board; an unfinished round is kept
  words = text; tally(); $("game-note").textContent = text.note || ""; $("game").showModal(); $("game").scrollTop = 0
  if (over) { match = newMatch(); over = busy = false; found = 0; ghost = null; fresh = []; $("game").classList.remove("ended", "won"); $("stage").hidden = true; say("Pick a shape to start.") }
  refresh()
}
const show = (cells) => { fresh = cells; freshAt = performance.now() }
function drop() {
  if (busy || over || !legal()) return
  const cells = shift(ghost.form, ghost.x, ghost.y); put(match, 0, ghost.id, cells); show(cells); ghost = null; busy = true; refresh(); say("My turn."); wait = setTimeout(theirs, calm ? 250 : 650)
}
function theirs() {
  const o = reply(match, 1); if (o) { put(match, 1, o.id, o.cells); show(o.cells) }
  if (match.left[0].some((id) => canUse(match, 0, id))) { busy = false; say(o ? "Your turn. Pick a shape." : "I’m out of moves. Keep going."); refresh() }
  else if (o) { refresh(); say("No room for you. I’ll finish."); wait = setTimeout(theirs, calm ? 250 : 650) }
  else {
    const extra = lastWord(match); if (!extra) { wait = setTimeout(finish, found ? 1300 : 0); return }
    for (const [x, y] of extra) match.board[y * N + x] = 2; match.score[1] += extra.length; show(extra); refresh(); say(["Wait. I had one more piece.", "And another one."][found] || "And another."); found++; wait = setTimeout(theirs, 1300)
  }
}
function finish() {
  const [you, me] = match.score, won = you > me; over = true; busy = false; ghost = null; refresh()
  if (you !== me) { played[won ? 0 : 1]++; try { localStorage.setItem("played", JSON.stringify(played)) } catch {} tally() }
  say(won ? words.win : you === me ? "A tie. Again?" : `I win by ${me - you} ${me - you === 1 ? "square" : "squares"}. ${words.lose}`); $("game").classList.add("ended"); $("game").classList.toggle("won", won); $("again").focus({ preventScroll: true })
  if (won) { bringPartner(words.win); $("stage").hidden = false; cancelAnimationFrame(stageLoop); const from = performance.now(); const step = (now) => {
    const s = $("stage"), r = Math.min(devicePixelRatio || 1, 2.5), w = s.clientWidth, h = s.clientHeight; if (!$("game").open || s.hidden) return
    if (s.width !== Math.round(w * r)) { s.width = Math.round(w * r); s.height = Math.round(h * r) }
    const g = s.getContext("2d"), t = Math.max(0, (now - from) / 1000); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 0.5; g.drawImage(halos.gold, w * 0.1, h * 0.72, w * 0.8, h * 0.3); g.globalAlpha = 1
    drawDance(g, "stage", w / 2, h * 0.92, h * 0.76, r, t, calm ? 1 : Math.min(1, t / 2.8), calm); if (!calm) stageLoop = requestAnimationFrame(step) }; requestAnimationFrame(step) }
}
$("again").onclick = () => { $("game").close(); begin(words) }
$("game-back").onclick = () => $("game").close()
addEventListener("resize", () => { if ($("game").open) paint() })
