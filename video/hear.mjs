// Prints what each clip actually says, to check the narration.   node hear.mjs n1 n2
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const HERE = fileURLToPath(new URL(".", import.meta.url));
const key = readFileSync(join(HERE, "..", "Team Project  DGA", ".env"), "utf8").split(/\r?\n/)
  .find((l) => l.startsWith("GEMINI_API_KEY=")).slice(15).trim().replace(/^["']|["']$/g, "");
const parts = [{ text: "Several audio clips follow. For each, in order, write one line: the clip number, a colon, then every word spoken, verbatim and complete." }];
for (const name of process.argv.slice(2)) parts.push({ text: `Clip ${name}:` }, { inline_data: { mime_type: "audio/wav", data: readFileSync(join(HERE, "clips", `${name}.wav`)).toString("base64") } });
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
  method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
  body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0 } }),
});
const body = await res.json();
console.log(res.status, body.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? body.error?.message);
process.exit(0);
