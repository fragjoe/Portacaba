<h1 align="center">Portacaba</h1>

<p align="center"><b>Procedural 3D Multi-Terminal Port &amp; Industry Simulators in Three.js.</b><br>
Every vessel, crane, vehicle, terminal, and frame is procedural code — no runtime 3D asset files.</p>

<p align="center">
<b>Portline (Multi-Terminal Port)</b> &nbsp;·&nbsp; <b>4 Upstream Systems</b> &nbsp;·&nbsp; <b>100% Procedural Three.js</b> &nbsp;·&nbsp; <b>Single-HTML Offline Builds</b>
</p>

---

## Overview

**Portacaba** extends the procedural `simulator` framework with **Portline** — a realistic-toy 3D multi-terminal port simulator covering container terminals, liquid &amp; LNG jetties, dry bulk &amp; general cargo berths, passenger/Ro-Ro terminals, and harbour craft, alongside the four original systems (`Rampline`, `Plantline`, `Buildline`, and `Stockline`).

### Portline (`sims/port-*`)

| Entry | Purpose |
|---|---|
| `port-map` | Full 3D multi-terminal port map (`sims/port-shared/portmap/`): finger piers, berths, roads, rail depot, zones, and berthed fleet |
| `port-bench` | Interactive model inspection bench with side-by-side vessels, cranes, vehicles, props, and scale rulers |
| `port-look` | Free-camera inspection view of the container terminal scenario |
| `port-film` | Scripted 47.3 s container terminal operation film (`AURU 482113 9` from ship to city gate) with product UI |
| `port-collide` | Headless oriented-bounding-box collision sweep across movers and static footprints |

### Portline Asset Domains (`sims/port-shared/`)

- **Ships (`ships/`):** Container ships (geared &amp; gearless), bulk carriers, general cargo, oil/chemical/LPG tankers, LNG carriers, Ro-Ro, Ro-Pax ferries, passenger ships, barges, ASD tugs, pilot boats, and special vessels on a shared parametric lofted hull.
- **Infrastructure (`infra/`):** Quay walls, layered animated water, STS quay cranes, mobile harbor cranes (MHC + attachments), liquid/gas jetties, bulk handling &amp; clean-bulk systems, passenger berths, gangways, gates, reefer racks, fences, and instanced trees.
- **Vehicles (`vehicles/`):** Terminal tractors, road prime movers, skeletal trailers, reach stackers, straddle carriers, empty handlers, RTGs, bulk &amp; general-cargo vehicles, and port patrol vehicles.
- **Props &amp; Kit (`props/`, `kit/`):** 20 ft / 40 ft ISO &amp; reefer containers, scale-classed toy people, and the shared Portline material/geometry kit (`kit/parts.js`, `kit/style.js`).

## Setup

Requires **Node.js 20+**. Optional: `ffmpeg` for video capture, Python 3 for procedural SFX (`sfx/`, `run_sfx.py`).

```bash
npm install && npx playwright install chromium
```

## Build &amp; Run

Build the Portline inspection &amp; map bundles (`port-bench`, `port-look`, `port-map`):

```bash
npm run props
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

- [`AGENTS.md`](AGENTS.md) — Workspace rules, scale classes, colour system, object builder contract, and verification workflow.
- [`docs/PORTLINE.md`](docs/PORTLINE.md) — Portline architecture, timeline, water/hull design, and setup notes.
- [`docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md`](docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md) — 5-stage 3D object &amp; animation QA SOP.
- [`docs/BRIEF.md`](docs/BRIEF.md) — Subagent modeling brief template.

## Upstream Systems

Built on top of [`simulator`](https://github.com/Nyxera0x/simulator):

- **Rampline** (`sims/airport-*`) — Airport ground support operations
- **Plantline** (`sims/plant-*`) — Automotive assembly plant with IK robot arms
- **Buildline** (`sims/site-*`) — Construction site earthworks and foundation pour
- **Stockline** (`sims/warehouse-*`) — Multi-site warehouse &amp; cross-dock network

## Contributors

See [`CONTRIBUTORS.md`](CONTRIBUTORS.md).

## License

[MIT](LICENSE)
