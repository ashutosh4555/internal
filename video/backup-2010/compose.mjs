// Turns the capture from record.mjs into a 1920x1080 video with captions and sound.
//   node compose.mjs [--dry]
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join, basename } from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const DRY = process.argv.includes("--dry");
const OUT = join(HERE, DRY ? "out-dry" : "out");
const puppeteer = createRequire(join(HERE, "..", "BolKhata", "package.json"))("puppeteer-core");

// An original, quiet backing beat made here, so there is nothing to license.
// It drops further whenever someone is speaking.
function addMusic(ctx, dest, base, duration, voices) {
  const bus = ctx.createGain();
  bus.connect(dest);
  const loud = 0.16;
  const soft = 0.045;
  bus.gain.setValueAtTime(loud, base);
  // While the app talks (app.wav spans the whole video) the beat stays at its soft level.
  const spans = voices.filter((v) => v.file !== "app.wav").map((v) => [v.at, v.at + v.buffer.duration]);
  const app = voices.find((v) => v.file === "app.wav");
  if (app) {
    const data = app.buffer.getChannelData(0);
    const step = Math.floor(app.buffer.sampleRate / 10);
    for (let i = 0; i < data.length; i += step) {
      let peak = 0;
      for (let k = i; k < Math.min(i + step, data.length); k += 16) peak = Math.max(peak, Math.abs(data[k]));
      if (peak > 0.02) spans.push([app.at + i / app.buffer.sampleRate, app.at + i / app.buffer.sampleRate + 0.5]);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [a, b] of spans) {
    const last = merged.at(-1);
    if (last && a <= last[1] + 0.6) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  for (const [a, b] of merged) {
    bus.gain.setTargetAtTime(soft, base + Math.max(0, a - 0.15), 0.06);
    bus.gain.setTargetAtTime(loud, base + b + 0.15, 0.25);
  }
  bus.gain.setTargetAtTime(0, base + duration - 1.5, 0.35);
  const tone = (at, hz, length, level, type = "sine", endHz = hz) => {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(endHz, at + length);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(level, at + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amp).connect(bus);
    osc.start(at);
    osc.stop(at + length + 0.02);
  };
  const beat = 60 / 104;
  const roots = [110, 87.31, 130.81, 98]; // A, F, C, G
  for (let n = 0; n * beat < duration; n += 1) {
    const at = base + n * beat;
    const root = roots[Math.floor(n / 8) % 4];
    if (n % 2 === 0) tone(at, 120, 0.22, 0.9, "sine", 45); // kick
    tone(at + beat / 2, 6000, 0.035, 0.05, "square"); // tick
    tone(at, root, beat * 0.85, 0.35, "triangle"); // bass
    for (const [i, ratio] of [4, 5, 6, 8].entries()) tone(at + (i * beat) / 4, root * ratio * (Math.floor(n / 8) % 4 === 0 && i === 1 ? 0.96 : 1), beat / 3, 0.07, "triangle");
  }
}

async function render(music) {
  const tl = await (await fetch("/timeline.json")).json();
  const W = 1920;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  document.body.append(canvas);
  const g = canvas.getContext("2d");
  const ctx = new AudioContext({ sampleRate: 48000 });
  await ctx.resume();
  const dest = ctx.createMediaStreamDestination();
  const buffers = [];
  for (const item of tl.audio) {
    const data = await (await fetch(`/${item.file}`)).arrayBuffer();
    buffers.push({ ...item, buffer: await ctx.decodeAudioData(data) });
  }
  const cache = new Map();
  const frame = (i) => {
    if (i < tl.frames.length && !cache.has(i)) {
      const entry = { image: null };
      cache.set(i, entry);
      entry.ready = fetch(`/${tl.frames[i].file}`).then((r) => r.blob()).then(createImageBitmap).then((b) => (entry.image = b));
    }
    return cache.get(i);
  };

  const wrap = (text, x, y, max, step) => {
    for (const para of text.split("\n")) {
      let line = "";
      for (const word of para.split(" ")) {
        if (line && g.measureText(`${line} ${word}`).width > max) {
          g.fillText(line, x, y);
          y += step;
          line = word;
        } else line = line ? `${line} ${word}` : word;
      }
      g.fillText(line, x, y);
      y += step;
    }
    return y;
  };
  // Full-screen opening hook and closing card.
  const big = (text, y, size, colour, t, from) => {
    const k = Math.min(1, Math.max(0, (t - from) / 0.28));
    if (!k) return;
    const scale = 1 + 0.35 * (1 - k) ** 3;
    g.save();
    g.globalAlpha *= k;
    g.translate(W / 2, y);
    g.scale(scale, scale);
    g.textAlign = "center";
    g.fillStyle = colour;
    g.font = `800 ${size}px "Noto Sans", "Noto Sans Devanagari", sans-serif`;
    g.fillText(text, 0, 0);
    g.restore();
  };
  const overlay = (t, cap) => {
    const hookEnd = tl.captions.find((c) => !c.hook).at;
    const voice = tl.audio.find((a) => a.file === "n1.wav");
    const length = voice ? buffers.find((b) => b.file === "n1.wav").buffer.duration : hookEnd;
    if (t < hookEnd) {
      g.save();
      g.globalAlpha = Math.min(1, (hookEnd - t) / 0.3);
      g.fillStyle = "#0b0e26";
      g.fillRect(0, 0, W, H);
      big("Sold on credit?", 330, 130, "#ffffff", t, 0.05);
      big("Forgot to write it down?", 520, 100, "#cdd3ff", t, length * 0.3);
      big("That money is GONE.", 760, 140, "#ff5a5a", t, length * 0.67);
      g.restore();
    } else if (cap.end) {
      g.save();
      g.globalAlpha = Math.min(1, (t - cap.at) / 0.4);
      g.fillStyle = "#0b0e26";
      g.fillRect(0, 0, W, H);
      big("Bol Khata  बोल खाता", 330, 130, "#ffd873", t, cap.at);
      big("Just say it.", 490, 100, "#ffffff", t, cap.at + 0.35);
      big("bolkhata-ten.vercel.app", 700, 64, "#cdd3ff", t, cap.at + 0.7);
      big("docker compose up  ·  no keys needed", 800, 44, "#8f98d8", t, cap.at + 0.9);
      big("Recording used Google Gemini for speech. Narration is AI-generated.", 1000, 26, "#8f98d8", t, cap.at + 0.9);
      g.restore();
    }
  };
  let shown = null;
  const draw = (t) => {
    g.fillStyle = "#101433";
    g.fillRect(0, 0, W, H);
    let i = 0;
    while (i + 1 < tl.frames.length && tl.frames[i + 1].at <= t) i += 1;
    for (let k = i; k < i + 25; k += 1) frame(k);
    for (const [k, v] of cache) if (k < i - 2) { v.image?.close(); cache.delete(k); }
    shown = frame(i)?.image || shown;
    g.fillStyle = "#2a3170";
    g.beginPath();
    g.roundRect(206, 24, 524, 1032, 44);
    g.fill();
    if (shown) {
      g.save();
      g.beginPath();
      g.roundRect(218, 36, 500, 1000, 34);
      g.clip();
      g.drawImage(shown, 218, 36, 500, 1000);
      g.restore();
    }
    const font = '"Noto Sans", "Noto Sans Devanagari", sans-serif';
    g.fillStyle = "#ffd873";
    g.font = `600 40px ${font}`;
    g.fillText("Bol Khata  बोल खाता", 860, 130);
    g.fillStyle = "#aab2e8";
    g.font = `30px ${font}`;
    g.fillText("A voice-first udhaar ledger for kirana shops", 860, 180);
    const cap = [...tl.captions].reverse().find((c) => c.at <= t) || tl.captions[0];
    // Each new headline slides in.
    const first = tl.captions.find((c) => c.title === cap.title);
    const ease = 1 - (1 - Math.min(1, Math.max(0, (t - first.at) / 0.35))) ** 3;
    g.save();
    g.globalAlpha = ease;
    g.translate((1 - ease) * 90, 0);
    g.fillStyle = "#ffffff";
    g.font = `700 72px ${font}`;
    let y = wrap(cap.title, 860, 360, 980, 86);
    g.fillStyle = "#cdd3ff";
    g.font = `34px ${font}`;
    y = wrap(cap.note, 860, y + 6, 940, 50);
    if (cap.said) {
      g.fillStyle = "#8f98d8";
      g.font = `28px ${font}`;
      g.fillText("SPOKEN TO THE APP", 860, y + 70);
      g.fillStyle = "#ffd873";
      g.font = `600 46px ${font}`;
      wrap(`“${cap.said}”`, 860, y + 140, 940, 66);
    }
    g.restore();
    g.fillStyle = "#8f98d8";
    g.font = `24px ${font}`;
    wrap("Screen captured from the running app, driven by a script. Voice recordings are fed in as microphone input and transcribed by " + tl.engine + " (optional own-key engine)." + (tl.aiNarrator ? " Narration is AI-generated." : ""), 860, 960, 940, 36);
    overlay(t, cap, font);
    if (tl.dry) {
      g.fillStyle = "#ff4040";
      g.font = `700 72px ${font}`;
      g.fillText("DRY RUN: NOT FOR UPLOAD", 840, 780);
    }
  };

  // Mix all the sound with voice EQ, compression, and active-RMS leveling.
  const mixer = new OfflineAudioContext(1, Math.ceil(tl.duration * 48000), 48000);
  const voiceComp = mixer.createDynamicsCompressor();
  voiceComp.threshold.value = -18;
  voiceComp.knee.value = 10;
  voiceComp.ratio.value = 4;
  voiceComp.attack.value = 0.003;
  voiceComp.release.value = 0.14;
  const voiceMakeup = mixer.createGain();
  voiceMakeup.gain.value = 1.15;
  const limiter = mixer.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.05;
  voiceComp.connect(voiceMakeup).connect(limiter).connect(mixer.destination);

  // User mic clips (01-08) get rumble cut + presence lift so they match the crisp narrator/app tone.
  const userHp = mixer.createBiquadFilter();
  userHp.type = "highpass";
  userHp.frequency.value = 90;
  const userMud = mixer.createBiquadFilter();
  userMud.type = "peaking";
  userMud.frequency.value = 260;
  userMud.Q.value = 1.0;
  userMud.gain.value = -2.0;
  const userPres = mixer.createBiquadFilter();
  userPres.type = "peaking";
  userPres.frequency.value = 3200;
  userPres.Q.value = 0.9;
  userPres.gain.value = 3.5;
  const userAir = mixer.createBiquadFilter();
  userAir.type = "highshelf";
  userAir.frequency.value = 6000;
  userAir.gain.value = 2.0;
  userHp.connect(userMud).connect(userPres).connect(userAir).connect(voiceComp);

  // Narrator & app speech get a light clean-up so all voices share one cohesive space.
  const narrHp = mixer.createBiquadFilter();
  narrHp.type = "highpass";
  narrHp.frequency.value = 80;
  const narrPres = mixer.createBiquadFilter();
  narrPres.type = "peaking";
  narrPres.frequency.value = 3000;
  narrPres.Q.value = 0.9;
  narrPres.gain.value = 1.5;
  narrHp.connect(narrPres).connect(voiceComp);

  const activeRms = (buf) => {
    const data = buf.getChannelData(0);
    let sum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 1) {
      const v = data[i];
      if (Math.abs(v) > 0.02) { sum += v * v; count += 1; }
    }
    return count ? Math.sqrt(sum / count) : 0;
  };
  const TARGET_RMS = 0.175;
  for (const item of buffers) {
    const node = mixer.createBufferSource();
    node.buffer = item.buffer;
    const gain = mixer.createGain();
    if (item.file === "app.wav") {
      gain.gain.value = 1.05;
      node.connect(gain).connect(narrHp);
    } else {
      const rms = activeRms(item.buffer);
      gain.gain.value = rms > 0.005 ? Math.min(3.5, TARGET_RMS / rms) : 1.0;
      const isUserClip = /^\d+\.wav$/.test(item.file);
      node.connect(gain).connect(isUserClip ? userHp : narrHp);
    }
    node.start(item.at);
  }
  if (music) addMusic(mixer, limiter, 0, tl.duration, buffers);
  const samples = (await mixer.startRendering()).getChannelData(0);
  const wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, v) => [...v].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); wav.setUint32(4, 36 + samples.length * 2, true); text(8, "WAVEfmt ");
  wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, 48000, true); wav.setUint32(28, 96000, true); wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true); text(36, "data"); wav.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i += 1) wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  await fetch("/mix.wav", { method: "POST", body: wav });

  window.drawFrames = async (from, to, fps) => {
    for (let n = from; n < to; n += 1) {
      const t = n / fps;
      let i = 0;
      while (i + 1 < tl.frames.length && tl.frames[i + 1].at <= t) i += 1;
      await frame(i).ready;
      draw(t);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92));
      await fetch(`/v${String(n).padStart(5, "0")}.jpg`, { method: "POST", body: blob });
    }
  };
  return tl.duration;
}

const FPS = 25;
const WORK = join(OUT, "render");
rmSync(WORK, { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
const server = createServer((req, res) => {
  const name = req.url.slice(1);
  if (req.method === "POST") {
    if (!/^(v\d{5}\.jpg|mix\.wav)$/.test(name)) { res.statusCode = 404; return res.end(); }
    const parts = [];
    req.on("data", (d) => parts.push(d));
    req.on("end", () => { writeFileSync(join(WORK, name), Buffer.concat(parts)); res.end("ok"); });
    return;
  }
  if (!name) return res.end('<!doctype html><meta charset="utf-8"><body></body>');
  if (!/^(frames\/\d+\.jpg|[a-z0-9]+\.wav|timeline\.json)$/.test(name)) { res.statusCode = 404; return res.end(); }
  try {
    res.end(readFileSync(join(OUT, name)));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  protocolTimeout: 600_000,
});
let length = 0;
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.addScriptTag({ content: addMusic.toString() });
  length = await page.evaluate(render, !process.argv.includes("--no-music"));
  const total = Math.ceil(length * FPS);
  for (let from = 0; from < total; from += 250) {
    await page.evaluate((a, b, f) => window.drawFrames(a, b, f), from, Math.min(total, from + 250), FPS);
    console.log(`frames ${Math.min(total, from + 250)}/${total}`);
  }
} finally {
  await browser.close();
  server.close();
}
const saved = join(HERE, `${DRY ? "dry-run" : "bol-khata-demo"}.mp4`);
execFileSync("gst-launch-1.0", ["-q",
  "multifilesrc", `location=${join(WORK, "v%05d.jpg")}`, "index=0", `caps=image/jpeg,framerate=${FPS}/1`, "!",
  "jpegdec", "!", "videoconvert", "!", "video/x-raw,format=I420", "!",
  "x264enc", "bitrate=5000", "speed-preset=veryfast", "key-int-max=50", "!", "h264parse", "!", "queue", "!", "mux.",
  "filesrc", `location=${join(WORK, "mix.wav")}`, "!", "wavparse", "!", "audioconvert", "!",
  "avenc_aac", "bitrate=160000", "!", "aacparse", "!", "queue", "!", "mux.",
  "mp4mux", "name=mux", "faststart=true", "!", "filesink", `location=${saved}`], { stdio: "inherit" });
rmSync(WORK, { recursive: true, force: true });
console.log(`Saved video/${basename(saved)} (${length.toFixed(1)} s)`);
