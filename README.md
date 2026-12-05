<h1 align="center">Portacaba</h1>

<p align="center"><b>Procedural 3D Multi-Terminal Port &amp; Industry Simulators in Three.js.</b><br>
Every vessel, crane, vehicle, terminal, and frame is procedural code — no runtime 3D asset files.</p>

<p align="center">
<b>Portline (Multi-Terminal Port)</b> &nbsp;·&nbsp; <b>4 Upstream Systems</b> &nbsp;·&nbsp; <b>100% Procedural Three.js</b> &nbsp;·&nbsp; <b>Single-HTML Offline Builds</b>
</p>

---

## Overview

**Portacaba** extends the procedural `simulator` framework with **Portline** — a realistic-toy 3D multi-terminal port simulator covering container terminals, liquid &amp; LNG jetties, dry bulk &amp; general cargo berths, passenger/Ro-Ro terminals, and harbour craft, alongside the four original upstream systems (`Rampline`, `Plantline`, `Buildline`, and `Stockline`). Portline is self-contained: it has no dependency on the upstream systems.

### Workflow: build → test → release

Portline's code and docs follow one flow. Each stage has its own folder, its own command, and its own guide.

| Stage | Folder (`sims/port/apps/`) | Command | Guide |
|---|---|---|---|
| **1 · Build** — author a model, inspect it on the bench | `1-build/port-bench` | `npm run port:build` | [docs/1-bangun](docs/1-bangun/bench.md) |
| **2 · Test** — static checks, live smoke, collisions, QA stills | `2-test/port-look`, `port-collide` | `npm run port:test` | [docs/2-uji](docs/2-uji/uji.md) |
| **3 · Release** — gated build of the shipped pages | `3-release/port-map`, `port-film` | `npm run port:release` | [docs/3-rilis](docs/3-rilis/rilis.md) |

`port:release` refuses to run unless the last `port:test` passed on exactly the current sources.

### Portline (`sims/port/`)

| Entry | Stage | Purpose |
|---|---|---|
| `port-bench` | build | Interactive model bench: side-by-side vessels, cranes, vehicles, props, scale rulers, full-range animation |
| `port-look` | test | Free-camera inspection of the container terminal scenario |
| `port-collide` | test | Headless oriented-bounding-box collision sweep across movers and static footprints |
| `port-map` | release | Full 3D multi-terminal port map: finger piers, berths, roads, rail depot, zones, berthed fleet |
| `port-film` | release | Scripted 47.3 s container terminal operation film (`AURU 482113 9` from ship to city gate) with product UI |

### Code layout (`sims/port/`)

- **`core/`** — the kit every model builds from: palette and materials (`style.js`), geometry/texture helpers (`parts.js`), stage, UI helpers, logos.
- **`models/`** — builders by physical role: **ships** (container, bulk, tankers, LNG, Ro-Ro, ferries, barges, tugs), **infra** (quay, water, STS and mobile harbor cranes, jetties, bulk systems, gates, fences, trees), **vehicles** (terminal tractors, prime movers, reach stackers, straddle carriers, RTGs, bulk and patrol vehicles), **props** (ISO and reefer containers, scale-classed people).
- **`world/`** — placement and scenarios: the port map (`portmap/`) and the film scenario (`world.js`).
- **`apps/`** — the three stages above.

See [docs/0-gambaran/arsitektur.md](docs/0-gambaran/arsitektur.md) for the full map and dependency rules.

## Setup

Requires **Node.js 20+**. Optional: `ffmpeg` for video capture, Python 3 for procedural SFX (`sfx/`, `run_sfx.py`).

```bash
npm install && npx playwright install chromium
```

## Build &amp; Run

```bash
npm run port:build      # bench only: simulator-out/dist/port-bench.html
npm run port:test       # everything checked: static, build, live smoke, collisions, QA stills
npm run port:release    # gated: simulator-out/release/dist/ (port-map obfuscated, port-film)
npm run props           # bench + look + map together, for quick iteration
```

Or build any simulator target into `simulator-out/dist/<name>.html`:

```bash
node sims/build.mjs port-map
node sims/build.mjs port-bench port-look port-film
node sims/build.mjs airport-film plant-film site-film warehouse-film
```

Run collision checks or capture frames / video:

```bash
node sims/run-collide.mjs port-collide
node sims/capture.mjs port-film --size 1600x900 --dpr 1.2 --out simulator-out/port-film.mp4
```

## Documentation &amp; Rules

Start at [`docs/README.md`](docs/README.md): a map by stage and a "what do I want to do → what do I read" table.

- [`AGENTS.md`](AGENTS.md) — Workspace rules: scale classes, colour system, object builder contract, verification workflow.
- [`docs/1-bangun/sop-objek-3d.md`](docs/1-bangun/sop-objek-3d.md) — 5-step 3D object &amp; animation QA SOP (mandatory order).
- [`docs/0-gambaran/status.md`](docs/0-gambaran/status.md) — what is done, known debt, what is next.
- [`docs/4-referensi/README.md`](docs/4-referensi/README.md) — design reports (`reports/`) and research notes (`research_notes/`).

## Upstream Systems

Built on top of [`simulator`](https://github.com/Nyxera0x/simulator). They live beside Portline and are not used by it:

- **Rampline** (`sims/airport-*`) — Airport ground support operations
- **Plantline** (`sims/plant-*`) — Automotive assembly plant with IK robot arms
- **Buildline** (`sims/site-*`) — Construction site earthworks and foundation pour
- **Stockline** (`sims/warehouse-*`) — Multi-site warehouse &amp; cross-dock network

## Contributors

See [`CONTRIBUTORS.md`](CONTRIBUTORS.md).

## License

[All Rights Reserved](LICENSE)
