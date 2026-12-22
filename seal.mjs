// Encrypts private/content.json into content.js. The secret word is read from the terminal, never stored.
//   node seal.mjs "What’s the secret word?"      real page (asks for the word)
//   node seal.mjs --draft                        unencrypted placeholders, for looking at it on this PC only
// A letter or the final note may have "photos": [{ "file": "name.webp", "alt": "what it shows" }] (files in private/).
import { readFileSync, writeFileSync } from "node:fs"
import { createInterface } from "node:readline/promises"
const c = JSON.parse(readFileSync("private/content.json", "utf8"))
const photos = []; let size = 0
for (const x of [...c.letters, c.final]) for (const p of x.photos || []) {
  const file = readFileSync("private/" + p.file); p.type = `image/${p.file.split(".").pop().toLowerCase().replace("jpg", "jpeg")}`; delete p.file
  p.from = size; p.to = size += file.length; photos.push(file)
}
if (process.argv[2] === "--draft") {
  for (const x of [...c.letters, c.final]) for (const p of x.photos || []) p.src = `data:${p.type};base64,` + photos.shift().toString("base64")
  writeFileSync("content.js", "window.CONTENT = " + JSON.stringify(c) + "\n"); console.log("draft, NOT encrypted: do not publish"); process.exit() }
if (JSON.stringify(c).includes("PLACEHOLDER")) { console.error("private/content.json still has PLACEHOLDER text"); process.exit(1) }
let word = process.env.SECRET_WORD
if (!word) { const rl = createInterface({ input: process.stdin, output: process.stdout }); word = await rl.question("Secret word: "); rl.close() }
word = word.trim().toLowerCase().normalize("NFC"); if (word.length < 6) { console.error("use at least 6 characters"); process.exit(1) }
const n = 600000, salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), enc = new TextEncoder()
const base = await crypto.subtle.importKey("raw", enc.encode(word), "PBKDF2", false, ["deriveKey"])
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: n }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"])
const b = (u) => Buffer.from(u).toString("base64")
const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, Buffer.concat([enc.encode(JSON.stringify(c)), Buffer.from([0]), ...photos]))
writeFileSync("content.js", "window.SEALED = " + JSON.stringify({ n, salt: b(salt), iv: b(iv), data: b(data), hint: process.argv[2] || "", ...(/\s/.test(word) || word.length > 14 ? {} : { letters: [...word].length }) }) + "\n")
console.log("sealed: content.js is safe to publish")
