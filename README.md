# All Are Involved

Hand-animated **24fps** live multiplayer party games you play with friends through a single invite link or QR code — whether you're talking out loud in the same room/voice call or playing silently over text.

## Included Games (7)

1. **Impostor** — Draw secret roles, give One-Word or Q&A clues, unmask the faker, and survive their last-chance word guess.
2. **Tilt It** — Forehead guessing with real phone tilt sensors (`DeviceOrientationEvent`), keyboard shortcuts, Pass-the-Phone mode, or Multi-Device live clues.
3. **Who am I?** — Masked forehead sticky-note identities (auto or custom), yes/no turn streaks, and final reveals.
4. **1 in 100** — Type the rarest valid answer and watch 100 animated 24fps characters fade away; duplicate answers split half points!
5. **Spectrum Dial** — Steer friends onto a hidden target slice on an animated semicircular dial.
6. **Bluff Check** — Two truths and one sneaky bluff with interrogation and card-flip reveal.
7. **Most Likely** — Secret crowd votes with a 24fps bar race crowning the group champion.

## Tech Stack

- **Frontend:** Vite + React + TypeScript + Vanilla CSS (24fps stepped animations + HTML5 `<canvas>`)
- **Realtime Multiplayer Backend:** Cloudflare Workers + SQLite Durable Objects WebSockets (`wrangler.toml`)

## Local Development

```bash
npm install
npm run build
npm run preview:worker   # Runs full Worker + Durable Objects + built UI on http://localhost:8787
```

Run tests:

```bash
npm test
```

## Deploy to Cloudflare

```bash
CLOUDFLARE_API_TOKEN=<your-token> npm run deploy
```

Deploys both the static frontend and the `GameRoom` Durable Object WebSocket backend to Cloudflare Workers (`https://allareinvolved.<your-subdomain>.workers.dev`).
