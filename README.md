# Squint

**How accurate are your eyes, really?**

**[Play live → squintt.pages.dev](https://squintt.pages.dev)** · **[Live stats → squintt.pages.dev/stats](https://squintt.pages.dev/stats)**

Squint is a zero-friction, mobile-first browser game with **24 one-shot visual intuition micro-games**. No trivia, no login wall, no language barrier — open the link and play in 2 seconds with one thumb.

---

## Modes

- **Daily 7** — Same 7 UTC-seeded challenges for everyone worldwide, balanced across game families, with a Squint rank (*Laser / Eagle / Sharp / Squinter / Needs Glasses*) and 1-tap share card.
- **Endless Streak** — Sudden death across all 24 games with shrinking tolerance (`80.0% → 96.0%`). One miss and you're out.
- **All 24 Arcade** — Practice any individual game and chase `96%+` dead-on mastery.
- **Friend Challenges (`?vs=`)** — Zero-backend shareable challenge links that give your friend the exact same 7 rounds head-to-head.

---

## All 24 Micro-Games

| Family | Games |
|---|---|
| **Point & Memory (7)** | Bullseye, Midpoint, Mirror Point, Tri-Center, Where They Meet, 4th Corner, Ghost Dot |
| **Lines & Angles (7)** | Slice It, Angle Snap, Split the Angle, Level It, Split the Line, Parallel, Same Length |
| **Draw & Shape (4)** | Perfect Circle, Dead Straight, Area Twin, Exact Square |
| **Color & Space (4)** | Shade Memory *(OKLab ΔE)*, Odd One Out, 50/50 Mix, Even Space |
| **Time & Count (2)** | Hidden Clock, Dot Swarm |

---

## Local Development

```bash
npm install
npm run dev
```

### Tests & Production Build

```bash
npm test
npm run build
```

### Deploy to Cloudflare Pages

```bash
npx wrangler pages deploy dist --project-name=squintt
```
