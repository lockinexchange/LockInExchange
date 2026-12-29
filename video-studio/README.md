# Babbal Exchange — Portable AI Video Production Studio (`video-studio/`)

Self-contained, portable video production workspace built with **HyperFrames**, **Three.js**, **edge-tts**, **faster-whisper**, and **FFmpeg/FFprobe**. Completely isolated from the Next.js / Vercel production app (`tsconfig.json` excludes `video-studio/`).

## Capabilities (Phases 1–3)
- **Media Service (`services/media-service.mjs`)**: FFmpeg/FFprobe binary resolution, media probing, MP4 verification, ambient audio bed generation, muxing, normalization, and frame/contact-sheet extraction.
- **Brand Guard (`services/brand-guard.mjs`)**: Blocks restricted terms (`Lock In Exchange`, `EXs`, `buy`/`sell`, `payment gateway`, and un-negated `asking price` / `cash top-up`) before rendering.
- **Voiceover & Loudnorm (`services/tts-service.mjs`)**: Synthesizes narration via `edge-tts`, normalizes loudness (`-16 LUFS`), and mixes with a ducked ambient bed.
- **Word-Level Captions (`services/caption-service.mjs`)**: Local `faster-whisper` (`base.en`, `int8`, CPU via FFmpeg PCM decode) with Babbal Exchange `initial_prompt`, spelling normalization (`Babbal Exchange`, `babbalexchange.com`, `ExP`, `non-monetary`), SRT/VTT/JSON export, and `edge-tts` SRT fallback.
- **Multi-Aspect Template (`templates/babbal-reel/index.html`)**: Single parameterized Three.js + karaoke-caption composition adapting cleanly to:
  - `9:16` (`1080×1920`) — Reels, Shorts, Stories, TikTok
  - `16:9` (`1920×1080`) — YouTube, LinkedIn, GBP widescreen
  - `1:1` (`1080×1080`) — Instagram / Facebook / LinkedIn feed
- **Batch Renderer (`scripts/batch-produce.mjs`)**: Reuses synthesized narration and Whisper captions once across all requested aspect ratios and emits `batch-manifest.json`.
- **AME & n8n Integration**:
  - `services/ame-adapter.mjs` converts a Supabase `ame_content_calendar` row into a validated `video-studio` brief (also accepted directly by `produce-reel.mjs` and `batch-produce.mjs`).
  - `integrations/n8n/babbal-video-workflow.json` is an importable n8n webhook workflow that invokes `batch-produce.mjs --json` and returns the manifest.
  - Upload rendered HTTPS `.mp4` URLs to Supabase Storage (`ame-creatives`) so `ensureUniqueCreativeMediaForItem()` in `src/lib/ame/creative-pipeline.ts` reuses them directly with zero changes to the production Next.js app.

## Hardware & Storage Hygiene (Apple M3, 16GB RAM)
- System `ffmpeg`/`ffprobe` and Google Chrome are reused directly.
- Python venv (`~/.venvs/babbal-video-studio`, Python 3.12 + `faster-whisper`) and Hugging Face cache (`~/.cache/babbal-video-studio/huggingface`) live on `/` rather than the external volume.
- Renders run with `--workers 1 --no-browser-gpu` to stay well inside 16GB unified RAM.

## Commands
```bash
cd video-studio
npm run probe                                                   # Verify Node, ffmpeg, ffprobe, Chrome paths
npm test                                                        # Run all unit tests
npm run render:acceptance                                       # Render & verify 10s Phase 1 MP4
npm run produce:reel                                            # Render default 9:16 reel (babbal-launch-brief.json)
node scripts/produce-reel.mjs examples/babbal-launch-brief.json --aspect 16:9
npm run produce:batch -- --brief examples/babbal-launch-brief.json --aspects 9:16,16:9,1:1
npm run produce:batch -- --briefs-dir examples --aspects all --json
```

Output MP4s, SRT/VTT captions, `batch-manifest.json`, and verification contact sheets are written to `video-studio/output/` (gitignored).
