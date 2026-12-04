# Bol Khata — team workspace

Everything for the Bol Khata project in one place: the app, the DGA build,
the pitch deck, screenshots and the demo videos.

**Bol Khata** is a voice-first credit ledger (*udhaar khata*) for kirana
shopkeepers. Say one sentence in Hindi, Hinglish or English, confirm what the
app understood, and the account is updated.

## What's here

| Folder | Contents |
| --- | --- |
| `BolKhata/` | Main installable web app (PWA). See `BolKhata/README.md`. Live at https://bolkhata-ten.vercel.app |
| `Team Project  DGA/` | DGA build of the app — bilingual UI, reports, themes. See its `README.md`. |
| `deck/` | Pitch deck (`Bol-Khata-pitch-deck.pdf`, source in `deck.html`) |
| `Source/` | App screenshots used in docs and the deck |
| `video/` | Demo recordings, narration/audio, and the scripts used to compose them |

## Running the apps

Each app folder has its own README with setup steps. In short:

```bash
cd BolKhata && docker compose up      # http://localhost:3000
```

```bash
cd "Team Project  DGA" && docker compose up
```

API keys are never committed: put them in a local `.env` (see `.env.example`
in each app folder).

## Note on history

This repository is a consolidated copy of the team folder. The two app
folders previously had their own Git histories; those histories are not
included here.
