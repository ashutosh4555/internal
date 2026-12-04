// Drives Bol Khata in Chrome and captures the screen, the app's own voice and a timeline.
//   node record.mjs          real run: your clips go to the microphone, Gemini transcribes them
//   node record.mjs --dry    pipeline test: beeps and scripted transcripts, watermarked output
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const APP = join(HERE, "..", "BolKhata");
const ENV_FILE = join(HERE, "..", "Team Project  DGA", ".env");
const DRY = process.argv.includes("--dry");
// The app's own-key speech engine. The test run mocks Groq.
const ENGINE = DRY || process.argv.includes("--groq") ? "groq" : "gemini";
const OUT = join(HERE, DRY ? "out-dry" : "out");
const PORT = 3921;
const BASE = `http://127.0.0.1:${PORT}/`;
const SINK = "bolkhata_rec";
const puppeteer = createRequire(join(APP, "package.json"))("puppeteer-core");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SAID = {
  "01": "रमेश को दो किलो चीनी और तेल, पांच सौ रुपए उधार",
  "02": "रमेश ने दो सौ जमा किए",
  "03": "हाँ",
  "04": "रमेश का कितना बाकी",
  "05": "रमेश पांच सौ दिए",
  "06": "सुनीता को एक सौ अस्सी नहीं, दो सौ अस्सी उधार",
  "07": "इमरान को रिमाइंडर भेज दो",
  "08": "कुल कितना बाकी है",
};
const NARRATION = ["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8"];

/* ---------- inputs ---------- */

function beep(seconds, hz) {
  const rate = 16000;
  const n = Math.floor(seconds * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) buf.writeInt16LE(Math.round(6000 * Math.sin((2 * Math.PI * hz * i) / rate)), 44 + i * 2);
  return buf;
}

function loadClips() {
  const names = [...Object.keys(SAID), ...NARRATION];
  if (DRY) return Object.fromEntries(names.map((n) => [n, beep(n.startsWith("n") ? 5 : 2.5, n.startsWith("n") ? 300 : 600)]));
  const files = readdirSync(join(HERE, "clips"));
  const found = {};
  const missing = [];
  for (const name of names) {
    const file = files.find((f) => f.toLowerCase().replace(/\.[^.]+$/, "") === name);
    if (file) found[name] = readFileSync(join(HERE, "clips", file));
    else if (name in SAID) missing.push(name);
  }
  if (missing.length) throw new Error(`Missing in video/clips: ${missing.join(", ")}`);
  return found;
}

function apiKey() {
  const name = `${ENGINE.toUpperCase()}_API_KEY`;
  const line = readFileSync(ENV_FILE, "utf8").split(/\r?\n/).find((l) => l.startsWith(`${name}=`));
  const key = line?.slice(name.length + 1).trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error(`${name} is not set`);
  return key;
}

/* ---------- code that runs inside the app page ---------- */

function inPage(key, engine) {
  if (!localStorage.getItem("bol-khata:settings")) {
    localStorage.setItem("bol-khata:settings", JSON.stringify({
      version: 1, stt: engine, intent: "off", automation: "manual", keys: { [engine]: key }, models: {},
    }));
  }
  // The microphone: a silent stream that the recorded clips are played into.
  const audio = () => (window.__ctx ||= new AudioContext());
  window.__mics = 0;
  navigator.mediaDevices.getUserMedia = async () => {
    await audio().resume();
    window.__dest = audio().createMediaStreamDestination();
    window.__mics += 1;
    return window.__dest.stream;
  };
  window.__clips = {};
  // Decode, trim the silence at both ends and level the volume.
  window.__load = async (name, b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const src = await audio().decodeAudioData(bytes.buffer);
    const data = src.getChannelData(0);
    let peak = 0;
    for (const v of data) peak = Math.max(peak, Math.abs(v));
    if (peak < 0.005) throw new Error(`clip ${name} is silent`);
    const gate = peak * 0.04;
    let a = 0;
    let b = data.length - 1;
    while (a < b && Math.abs(data[a]) < gate) a += 1;
    while (b > a && Math.abs(data[b]) < gate) b -= 1;
    const pad = Math.floor(src.sampleRate * 0.15);
    a = Math.max(0, a - pad);
    b = Math.min(data.length, b + pad);
    const out = audio().createBuffer(1, b - a, src.sampleRate);
    const target = out.getChannelData(0);
    for (let i = 0; i < b - a; i += 1) target[i] = data[a + i] * (0.85 / peak);
    window.__clips[name] = out;
    const pcm = new Int16Array(target.length);
    for (let i = 0; i < target.length; i += 1) pcm[i] = target[i] * 32767;
    let bin = "";
    const raw = new Uint8Array(pcm.buffer);
    for (let i = 0; i < raw.length; i += 8192) bin += String.fromCharCode(...raw.subarray(i, i + 8192));
    return { duration: out.duration, rate: src.sampleRate, pcm: btoa(bin) };
  };
  window.__play = (name) => {
    const node = audio().createBufferSource();
    node.buffer = window.__clips[name];
    node.connect(window.__dest);
    node.start();
  };
  // Know when the app is talking, so nothing talks over it.
  window.__speaking = 0;
  const speak = speechSynthesis.speak.bind(speechSynthesis);
  const cancel = speechSynthesis.cancel.bind(speechSynthesis);
  window.__utterances = [];
  speechSynthesis.speak = (u) => {
    window.__speaking = Date.now();
    window.__utterances.push(u);
    u.addEventListener("end", () => (window.__speaking = 0));
    u.addEventListener("error", () => (window.__speaking = 0));
    speak(u);
  };
  speechSynthesis.cancel = () => { window.__speaking = 0; cancel(); };
  // A dot that shows where the screen is being pressed.
  addEventListener("DOMContentLoaded", () => {
    const dot = document.createElement("div");
    Object.assign(dot.style, {
      position: "fixed", width: "46px", height: "46px", margin: "-23px 0 0 -23px", borderRadius: "50%",
      background: "rgba(255,170,0,.45)", border: "2px solid rgba(255,140,0,.9)", zIndex: 99999,
      pointerEvents: "none", display: "none",
    });
    document.documentElement.append(dot);
    addEventListener("pointerdown", (e) => {
      Object.assign(dot.style, { display: "block", left: `${e.clientX}px`, top: `${e.clientY}px` });
    }, true);
    addEventListener("pointerup", () => setTimeout(() => (dot.style.display = "none"), 250), true);
  });
}

/* ---------- run ---------- */

const clips = loadClips();
const key = DRY ? "dry-run-no-key" : apiKey();
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "frames"), { recursive: true });

let server, browser, grabber, moduleId, capturing = false, loop;
const timeline = { dry: DRY, aiNarrator: process.argv.includes("--ai-narrator"), engine: ENGINE === "groq" ? "Groq Whisper" : "Google Gemini", frames: [], audio: [], captions: [] };
const heard = [];
let t0 = 0;
const now = () => (performance.now() - t0) / 1000;

try {
  moduleId = execFileSync("pactl", ["load-module", "module-null-sink", `sink_name=${SINK}`]).toString().trim();
  server = spawn(process.execPath, ["scripts/serve.mjs"], {
    cwd: APP, env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1" }, stdio: "ignore",
  });
  for (let i = 0; i < 50; i += 1) {
    if (await fetch(BASE).then((r) => r.ok, () => false)) break;
    await sleep(100);
  }
  browser = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    env: { ...process.env, PULSE_SINK: SINK },
    // Keep Chrome's own voices and let it produce sound.
    ignoreDefaultArgs: ["--disable-component-extensions-with-background-pages", "--disable-extensions",
      "--mute-audio", "--disable-background-networking", "--disable-component-update"],
    args: ["--no-first-run", "--autoplay-policy=no-user-gesture-required"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 780, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(inPage, key, ENGINE);
  page.on("pageerror", (e) => console.log("page error:", String(e)));
  page.on("response", async (res) => {
    if (!/\/audio\/transcriptions|:generateContent/.test(res.url()) || res.request().method() !== "POST") return;
    const body = await res.json().catch(() => ({}));
    const text = (body.text ?? body.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") ?? "").trim();
    console.log(`   speech service ${res.status()}: ${text || body.error?.message || ""}`);
    heard.push(text);
  });
  let nextTranscript = "";
  if (DRY) {
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (req.url().startsWith(BASE)) return req.continue();
      const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
      if (req.method() === "OPTIONS") return req.respond({ status: 204, headers });
      if (req.url().includes("/audio/transcriptions")) {
        return req.respond({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ text: nextTranscript }) });
      }
      return req.abort();
    });
  }
  await page.goto(BASE, { waitUntil: "networkidle0" });

  const durations = {};
  for (const [name, buf] of Object.entries(clips)) {
    const info = await page.evaluate((n, b) => window.__load(n, b), name, buf.toString("base64"));
    durations[name] = info.duration;
    const pcm = Buffer.from(info.pcm, "base64");
    const wav = Buffer.concat([beep(0, 0), pcm]);
    wav.writeUInt32LE(36 + pcm.length, 4); wav.writeUInt32LE(info.rate, 24);
    wav.writeUInt32LE(info.rate * 2, 28); wav.writeUInt32LE(pcm.length, 40);
    writeFileSync(join(OUT, `${name}.wav`), wav);
  }

  const tap = async (selector) => {
    await page.waitForSelector(selector, { visible: true, timeout: 8000 });
    await page.$eval(selector, (el) => el.scrollIntoView({ block: "center" }));
    await sleep(150);
    await page.click(selector, { delay: 120 });
    await sleep(300);
  };
  const quiet = async () => {
    await sleep(300);
    // Chrome sometimes never reports the end of an utterance; give up after 12 s.
    await page.waitForFunction(() => !window.__speaking || Date.now() - window.__speaking > 12000, { timeout: 15000 });
    await sleep(250);
  };
  const dismiss = async () => {
    if (await page.$eval("#status", (el) => el.hidden)) return;
    await tap('#status [data-action="dismiss"]');
  };

  // Two customers who already owe money, typed before the recording starts.
  for (const sentence of ["Sunita ko 850 udhaar", "Imran ko 1200 udhaar"]) {
    await tap('[data-nav="type"]');
    await page.type("#text", sentence);
    await page.click("#send");
    await tap('#status [data-action="create"]');
    await page.evaluate(() => speechSynthesis.cancel());
    await dismiss();
  }
  await page.reload({ waitUntil: "networkidle0" });
  for (const [name, buf] of Object.entries(clips)) await page.evaluate((n, b) => window.__load(n, b), name, buf.toString("base64"));

  // Let any voice still queued from the setup finish, so it is not recorded.
  await page.evaluate(() => speechSynthesis.cancel());
  await sleep(5000);

  // Start capturing.
  grabber = spawn("gst-launch-1.0", ["-q", "-e", "pulsesrc", `device=${SINK}.monitor`, "!",
    "audio/x-raw,rate=48000,channels=1", "!", "audioconvert", "!", "wavenc", "!", "filesink", `location=${join(OUT, "app.wav")}`],
    { stdio: "inherit" });
  t0 = performance.now();
  timeline.audio.push({ at: 0.1, file: "app.wav" });
  const cdp = await page.createCDPSession();
  capturing = true;
  loop = (async () => {
    while (capturing) {
      const at = now();
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 88, optimizeForSpeed: true });
      const file = `frames/${String(timeline.frames.length).padStart(5, "0")}.jpg`;
      writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
      timeline.frames.push({ at, file });
      await sleep(20);
    }
  })();

  const caption = (title, note = "", said = "") => timeline.captions.push({ at: now(), title, note, said });
  const narrate = async (name) => {
    if (!clips[name]) return sleep(name === "n1" ? 4500 : 1500);
    timeline.audio.push({ at: now(), file: `${name}.wav` });
    await sleep(durations[name] * 1000 + 350);
  };
  const speakToApp = async (name, expect) => {
    const last = timeline.captions.at(-1);
    caption(last.title, last.note, SAID[name]);
    const shownCaption = timeline.captions.at(-1);
    nextTranscript = SAID[name];
    await sleep(250);
    const before = await page.evaluate(() => window.__mics);
    const box = await (await page.$("#mic")).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForFunction((n) => window.__mics > n, { timeout: 5000 }, before).catch(() => {
      throw new Error(`clip ${name}: pressing the mic did not start listening`);
    });
    await sleep(300);
    timeline.audio.push({ at: now(), file: `${name}.wav` });
    await page.evaluate((n) => window.__play(n), name);
    await sleep(durations[name] * 1000 + 250);
    await page.mouse.up();
    try {
      await page.waitForFunction(expect, { timeout: 30000, polling: 200 });
    } catch {
      throw new Error(`clip ${name}: the app did not do what the script expects. It heard: "${heard.at(-1) ?? ""}"`);
    }
    shownCaption.said = heard.at(-1) || shownCaption.said;
    await quiet();
    console.log(`ok ${name}`);
  };
  const has = (selector) => `Boolean(document.querySelector('${selector}'))`;
  const total = (value) => `document.querySelector("#total").textContent.trim() === "${value}"`;

  caption("Forgot to write it?", "Credit written in a notebook is slow, and entries get missed.");
  timeline.captions.at(-1).hook = true;
  await sleep(300);
  await narrate("n1");

  caption("Don’t write. Say it.", "Hold the mic and speak the way you talk at the counter.");
  await speakToApp("01", has('#status [data-action="create"]'));
  await sleep(900);
  await tap('#status [data-action="create"]');
  await page.waitForFunction(total("₹2,550"));
  caption("One sentence. Done.", "Name, items, amount and credit. A new customer is added only after approval.");
  await quiet();
  await narrate("n2");
  await dismiss();

  caption("Got paid? Say it.", "Manual mode: nothing is saved without a Yes.");
  await narrate("n3");
  await speakToApp("02", has('[data-action="confirm-held"]'));
  await speakToApp("03", total("₹2,350"));
  await sleep(800);
  await dismiss();

  caption("Who owes what?", "Just ask. The app answers on screen and aloud.");
  await narrate("n4");
  await speakToApp("04", `/₹300/.test(document.querySelector("#status").textContent)`);
  await sleep(800);
  await dismiss();

  caption("It asks. Never guesses.", "Who paid whom is unclear, so it asks.");
  await speakToApp("05", has('[data-action="ask-direction"]'));
  await narrate("n5");
  await dismiss();

  caption("Wrong number? Fix it.", "“180 nahi 280” saves 280.");
  await narrate("n6");
  await speakToApp("06", has('[data-action="confirm-held"]'));
  await speakToApp("03", total("₹2,630"));
  await sleep(800);
  await dismiss();

  caption("Time to collect.", "The message opens already typed. The shopkeeper presses Send.");
  await speakToApp("07", has('#status a[data-share="whatsapp"]'));
  await narrate("n7");
  await dismiss();
  await speakToApp("08", `!document.querySelector("#screen-reports").hidden`);
  await sleep(2500);

  caption("Make it yours.", "Themes, dark mode, Hindi or English.");
  if (clips.n8) timeline.audio.push({ at: now(), file: "n8.wav" });
  const outroEnd = now() + (durations.n8 ?? 0);
  await dismiss();
  await tap('[data-nav="settings"]');
  await tap('[data-page="appearance"]');
  await tap('[data-look-mode="dark"]');
  await sleep(800);
  await tap('[data-nav="settings"]');
  await tap('[data-page="language"]');
  await tap('[data-lang="en"]');
  await tap('[data-nav="home"]');
  caption("Bol Khata", "Live: bolkhata-ten.vercel.app\nRun it: docker compose up");
  timeline.captions.at(-1).end = true;
  await sleep(Math.max(5000, (outroEnd - now()) * 1000 + 3500));
  timeline.duration = now();
} finally {
  capturing = false;
  await loop?.catch(() => {});
  if (grabber) {
    const done = new Promise((r) => grabber.on("exit", r));
    grabber.kill("SIGINT");
    await done;
  }
  await browser?.close();
  server?.kill();
  if (moduleId) execFileSync("pactl", ["unload-module", moduleId]);
}

writeFileSync(join(OUT, "timeline.json"), JSON.stringify(timeline));
console.log(`Captured ${timeline.duration.toFixed(1)} s, ${timeline.frames.length} frames. Next: node compose.mjs${DRY ? " --dry" : ""}`);
if (timeline.duration > 178) console.log("TOO LONG: must be 3:00 or less. Shorten the narration clips.");
