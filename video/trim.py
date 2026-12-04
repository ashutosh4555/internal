# Makes a shorter copy of the capture by cutting stretches where nobody speaks.
#   python3 trim.py   writes out-trim/ from out/ (out/ is left as it is)
import array, json, math, os, shutil, wave

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, DST = os.path.join(HERE, "out"), os.path.join(HERE, "out-trim")
MIN_GAP, KEEP_AFTER, KEEP_BEFORE = 2.0, 0.6, 0.4

tl = json.load(open(os.path.join(SRC, "timeline.json"), encoding="utf-8"))
raw = open(os.path.join(SRC, "app.wav"), "rb").read()
i = raw.find(b"data")
app = array.array("h", raw[i + 8 : len(raw) - ((len(raw) - i - 8) % 2)])
RATE = 48000

def seconds(name):
    with wave.open(os.path.join(SRC, name)) as w:
        return w.getnframes() / w.getframerate()

voices = [(a["at"], a["at"] + seconds(a["file"])) for a in tl["audio"] if a["file"] != "app.wav"]
step = RATE // 10
for k in range(0, len(app), step):
    chunk = app[k : k + step]
    if math.sqrt(sum(x * x for x in chunk) / max(1, len(chunk))) > 100:
        voices.append((k / RATE, (k + len(chunk)) / RATE))
voices.sort()

cuts, end = [], voices[0][1]
for a, b in voices[1:]:
    if a - end > MIN_GAP:
        cuts.append((end + KEEP_AFTER, a - KEEP_BEFORE))
    end = max(end, b)

def moved(t):
    return t - sum(min(t, b) - a for a, b in cuts if t > a)

def inside(t):
    return any(a <= t < b for a, b in cuts)

shutil.rmtree(DST, ignore_errors=True)
os.makedirs(DST)
os.symlink(os.path.join(SRC, "frames"), os.path.join(DST, "frames"))
for name in os.listdir(SRC):
    if name.endswith(".wav") and name != "app.wav":
        shutil.copy(os.path.join(SRC, name), DST)

kept, last = array.array("h"), 0
for a, b in cuts:
    kept += app[last : int(a * RATE)]
    last = int(b * RATE)
kept += app[last:]
with wave.open(os.path.join(DST, "app.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(kept.tobytes())

frames, held = [], None
for f in tl["frames"]:
    if inside(f["at"]):
        held = f  # the screen as it looks when the cut ends
        continue
    if held is not None:
        joint = moved(held["at"])
        frames.append({"at": joint, "file": held["file"]})
        held = None
    frames.append({"at": moved(f["at"]), "file": f["file"]})
new = dict(tl, frames=frames, duration=moved(tl["duration"]))
new["captions"] = [dict(c, at=moved(c["at"])) for c in tl["captions"]]
new["audio"] = [a if a["file"] == "app.wav" else dict(a, at=moved(a["at"])) for a in tl["audio"]]
json.dump(new, open(os.path.join(DST, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)

for a, b in cuts:
    print(f"cut {a:6.1f} to {b:6.1f}  ({b - a:4.1f} s)")
print(f"length {tl['duration']:.1f} s -> {new['duration']:.1f} s")
clipped = [(a, b) for a, b in voices for c, d in cuts if a < d and b > c]
print("speech inside a cut:", len(clipped))
