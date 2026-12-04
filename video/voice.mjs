// Makes the AI narration (clips/n1.wav to n8.wav) with Gemini text-to-speech.
//   node voice.mjs [n3 n5 ...]     all lines, or only the ones named
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const MODEL = process.env.TTS_MODEL || "gemini-3.1-flash-tts-preview";
const VOICE = process.env.TTS_VOICE || "Puck";
const STYLE = "Read this like a high-energy, confident product launch ad in an Indian English accent: crisp articulation, upbeat forward momentum, bright projection, and punchy emphasis on the final words. Never trail off or drop volume at the end.";
const LINES = {
  n1: "Sold on credit? Forgot to write it down? That money is GONE!",
  n2: "Just one sentence — name, items, amount — DONE!",
  n3: "Got paid? Just say it — and nothing saves until YOU say yes!",
  n4: "Who owes what? Just ask — it answers on screen AND aloud!",
  n5: "Who paid whom? If it's not clear, it asks — it NEVER guesses!",
  n6: "Spoke the wrong number? Fix it mid-sentence — no edits needed!",
  n7: "Time to collect? Reminder typed and ready — you just hit SEND!",
  n8: "No account, no key needed — your ledger stays right on your device. बोल खाता. Just say it!",
};
const key = readFileSync(join(HERE, "..", "Team Project  DGA", ".env"), "utf8").split(/\r?\n/)
  .find((l) => l.startsWith("GEMINI_API_KEY=")).slice(15).trim().replace(/^["']|["']$/g, "");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(LINES)) {
  for (let attempt = 1; ; attempt += 1) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: process.env.TTS_NOSTYLE ? LINES[name] : `${STYLE}\n\n"${LINES[name]}"` }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
      }),
    });
    const body = await res.json();
    const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (part) {
      const data = Buffer.from(part.data, "base64");
      const rate = Number(/rate=(\d+)/.exec(part.mimeType)?.[1] ?? 24000);
      const file = data.subarray(0, 4).toString() === "RIFF" ? data : wav(data, rate);
      writeFileSync(join(HERE, "clips", `${name}.wav`), file);
      console.log(name, "ok", ((file.length - 44) / (rate * 2)).toFixed(1), "s");
      break;
    }
    const reason = body.error?.message ?? body.candidates?.[0]?.finishReason ?? "no audio";
    console.log(name, res.status, reason);
    if (attempt >= 4) process.exit(1);
    const retry = Number(/retry in ([\d.]+)s/i.exec(reason)?.[1] ?? 8);
    if (retry > 90) process.exit(1);
    await wait((retry + 1) * 1000);
  }
}
