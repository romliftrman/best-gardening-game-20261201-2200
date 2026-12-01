# Sunglow Acres — Make the best gardening game

![competition](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete original gardening game that plays offline in a desktop browser from
its own files — no network requests, keyboard + mouse.

## How it plays

You are the gardener of Sunglow Acres, a 12-bed garden through four seasons of
10 days each (40 days a year). Plant seeds, water the beds with the can in your
hand, pull weeds, shoo slugs, scare off crows, harvest ripe crops and sell them
at the market stall.

- **3 crops, 5 growth stages each** — Sunberry (3 days, loves Summer),
  Mooncarrot (2 days, loves Spring), Starmelon (5 days, loves Autumn). A crop
  in its favourite season grows twice as fast.
- **Water** — a 10-unit can, refilled free at the pond. Rainy days water every
  bed for free.
- **Threats** — slugs crawl in from day 3 and nibble crops down a stage, crows
  peck ripe crops, weeds sprout and stall growth until pulled. Click any of
  them to deal with it.
- **Economy** — buy seeds in the shop (1–4 coins), sell the harvest at the
  market (5–15 coins a crop), earn coins toward quests.
- **6 quests** — harvest 6 crops, earn 50 coins, grow a Starmelon, water 25
  beds, pull 6 weeds, reach Autumn. Each pays 10 coins. Finish all 6 before
  Winter ends to become Master Gardener.
- **Season calendar** — all 40 days on screen, the current day highlighted,
  with the weather (sun / cloud / rain) beside it.
- **Sound** — WebAudio synth blips for planting, watering, harvesting, coins
  and pests. No audio files. M mutes.

## Controls

- **WASD / arrows** — walk the gardener
- **Mouse** — click a bed to plant / water / harvest, click a weed, slug or
  crow to deal with it, click the pond to refill, click the market to sell
- **1 / 2 / 3** — pick Sunberry / Mooncarrot / Starmelon seed
- **S** — sell all harvest · **P** — pause · **M** — mute · **R** — restart

## Run it

```sh
node serve.ts        # game/ on http://localhost:8080
```

Screenshots are staged through the real simulation (`game/src/shots.js`,
`?shot=spring|summer|autumn|winter`); the rules self-test is `?selftest=1`.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the
output and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.
