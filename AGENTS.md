# Portline Workspace Rules

Applies to all AI coding agents working in this repository (`sims/port-shared/`, `sims/port-bench/`, `sims/port-look*`, `sims/port-film/`, `sims/port-collide/`).

> **PRIMARY 3D OBJECT & ANIMATION SOP (`MUST`):** Whenever researching, designing, building, animating, or revising any 3D object, vessel, vehicle, crane, attachment, or infrastructure model, you **MUST** read and execute [`docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md`](docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md) in strict chronological order:
> **Tahap 1** (Search, gather & lock 4-layer references) → **Tahap 2** (5-pillar pre-code blueprint) → **Tahap 3** (4-phase build + 10 Golden Rules of Three.js geometry/kinematics) → **Tahap 4** (Full-range dummy animation + 4 close-up visual QA renders + collision sweep) → **Tahap 5** (Cross-impact regression check on revisions).

## 0. How to read these rules (three tiers)

Rules are tiered so that models can keep growing in detail without fighting the document.

- **MUST** – never break. Anything that breaks the build, the scale, or compatibility between models.
- **SHOULD** – the default. Deviate when the model benefits, and write one line in the builder's JSDoc saying why.
- **FREE** – creative zones. Do what makes the model look right; no permission or justification needed.

When a rule conflicts with making a model look correct, SHOULD and FREE yield; MUST does not.

## 1. Visual Language & Scale Contract

**MUST**
- Procedural only: all 3D models are Three.js code. No external 3D asset downloads, no new npm packages, no GLB/FBX loaded at runtime. Files in `3D/` are *reference only* (see §7).
- Coordinate convention: `y` up, forward/bow toward `+x`, starboard/right toward `+z`. Vehicles rest on `y = 0`; ships have origin at design waterline (`WATER = -4.2` below quay top `y = 0`); trees, fences and props sit on `y = 0`.
- Scale contract: ISO 40 ft `16.0 × 3.6 × 3.4` (`L × H × W`), 20 ft `8.0 × 3.6 × 3.4` (`BOX` in `vehicles.js`); chassis deck `y = 1.5` (container tops at `5.1`).
- Dark glass (`M.glass`), no people.

**SHOULD**
- Chunky silhouette with generous bevels. Import helpers **only from the port kit**: `sims/port-shared/kit/parts.js` (`tpl`, `Parts`, `rb`, `cylG`, `sphere`, `mats`, `canvasTex`, `decalMat`, `textTex`) and `kit/style.js` (`TOY`, `toyMat`, `rbox`, `PORT`). Do not import `airport-shared/gse.js` or `style.js` directly from `port-shared` (see §3, "Port kit").
- Key dimensions in top-level constants (`SHIP`, `GEARED_SHIP`, `BOX`, `WATER`, `QUAY_Z`). A one-off object (a single ship, a fence) may keep `L, B, T, F` as local `const`s at the top of its builder; promote to an exported constant once a second file needs them.
- Mostly matte: `rough ≥ 0.5` for paint. Steel, wire and chain-link may use `metal` up to `0.5` (the fence already does).

**FREE**
- Procedural canvas textures (`canvasTex`) for decals, mesh, grain, cargo beds, signage, foliage cards; keep each ≤ 512 px and tileable when repeated.
- `alphaTest` / `DoubleSide` for thin things (mesh, foliage cards), a raw `MeshStandardMaterial` when `toyMat` cannot express it.
- Small seeded variation (see §6) so repeated objects do not look cloned.

## 1b. Proportions & Human Scale (people will be added)

The port is not at one scale. Measured from existing code: containers are `3.6 m` high against a real ISO `2.59 m` (k ≈ 1.35), airport GSE is ≈ 1.5, and cars (`4.6 × 2.0`), the police cruiser (`5.15 × 1.96`), ship decks (tier `2.75 m`), trees and fences are ≈ 1. So a car beside a 40 ft box looks ~25 % too small. Every object therefore declares a **scale class**, and a person is placed per class.

| Class (`SCALE_CLASS` in `kit/style.js`) | Objects | k | Human height (toy m) |
|---|---|---|---|
| `terminal` | containers, chassis, terminal tractors, reach stackers, straddle carriers, RTG, quay cranes, gates | ≈ 1.35 | 2.4 |
| `gse` | airport-derived ground equipment (`gse.js`) | ≈ 1.5 | 2.6 |
| `real` | cars, police, ship decks and houses, trees, fences, buildings | 1.0 | 1.75 |

**MUST**
- State the scale class in the builder's JSDoc (`@scale terminal`). Do not mix classes inside one object.
- Objects that share a lane or yard with another class (a car among terminal tractors) take a `scale` option, or are built at the neighbouring class, so they read right side by side. Check this on the bench (§8).

**SHOULD** – human-facing features are a **fraction of the human height H** of the object's class, so they stay right in any class (H = 1.75 / 2.4 / 2.6):

| Feature | Fraction of H | At H = 1.75 | At H = 2.4 |
|---|---|---|---|
| Door / man-door height | 1.15 H | 2.0 | 2.75 |
| Door width | 0.5 H | 0.9 | 1.2 |
| Handrail height | 0.6 H | 1.05 | 1.45 |
| Stair rise (per step) | 0.1 H | 0.18 | 0.24 |
| Walkway / catwalk width | 0.5 H | 0.9 | 1.2 |
| Cab floor to seat eye | 0.85 H | 1.5 | 2.0 |
| Ladder rung spacing | 0.17 H | 0.3 | 0.4 |
| Bollard / bitt height | 0.3 H | 0.5 | 0.7 |
| Working platform to ceiling | ≥ 1.15 H | 2.0 | 2.75 |

Known mismatches to fix when touched: ship rails use `rh = 1.05` and tiers `2.75` (class `real`, fine) but the quay and gates beside them are `terminal`; check where a person would cross between classes.

**Person (future).** Put it in `props/` (or `vehicles/` if it moves on its own) as `buildToyPerson({role, scale})`: chunky toy figure, head ≈ 1/5 of H, no face detail, matte clothing in the *signal* palette (hi-vis orange/yellow vest, white helmet) on small areas, built at 1.75 m and scaled by `SCALE_CLASS[class].human / 1.75`. Origin at the feet (`y = 0`), facing `+x`. Rigged groups only for limbs that animate (`legL/legR`, `armL/armR`).

**FREE** – stylise inside the ±10 % band of a fraction (chunky rails, oversize handles) as long as a person would still fit.

## 2. Colour System (toy, but believable)

The map mixes two looks today: the original toy palette (`TOY`: lavender ground `#d5def7`, brand blue `#3166ea`, mint tree crowns `#7fdaa0`, bright yellow bays) and a realistic one (`PORT_COLORS`: water `#284554`, concrete `#aca9a2`; the newer trees, fences and ships). Side by side the saturated toy colours read as fake. The rule below keeps the toy proportions but lets large areas look like real surfaces.

**Rule of area:** the larger the surface, the quieter the colour.

| Category | Examples | Saturation / lightness | Where defined |
|---|---|---|---|
| **Ground & surfaces** (largest area) | asphalt, concrete, quay top, gravel, grass, apron | low saturation (≈ ≤ 25 %), mid lightness; warm/cool greys | `PORT.ground` (`kit/style.js`) |
| **Water** | sea, basin | desaturated teal-navy, depth layers | `PORT.water` |
| **Structure** | steel, rails, crane frames, walls, sheds, silos | low–mid saturation; steel greys `#353b44…#545d68`, concrete `#9c9b95…#aca9a2` | `PORT.structure`, `SHIP_COLORS` |
| **Vegetation** | trees, shrubs, lawn | natural muted greens (`#4b6938…#66894d`); flowers/blossom may be one saturated accent per tree | `PORT.vegetation` |
| **Livery & brand** (small area) | Aurora blue, Kestrel teal, hull bands, funnels, logos | saturated allowed | `TOY` brand keys, `SHIP_COLORS` |
| **Signal & safety** (smallest area) | safety yellow, warning red/orange, beacons, bay lines, bollard caps | saturated allowed, but only on small parts | `PORT.signal`, `TOY.yellow/red/orange` |

`PORT` currently mirrors values already used in `infra/water.js` (`PORT_COLORS`), `infra/trees.js` and `infra/fence.js`; migrate those files to read from `PORT` when next touched, without changing the look.
| **Zone overlays** (map-only, toggleable) | pastel zone pads, route lines, labels | any pastel, translucent, in a toggleable group | `portmap/` only |

**MUST**
- Zone-overlay pastels and debug colours stay in toggleable groups; they never colour real geometry.

**SHOULD**
- A model's colours come from a named palette, not scattered hex literals. Put a local `const PAL = {...}` at the top of the file; a colour used by **two or more files** moves to the shared palette (`SHIP_COLORS`, `PORT_COLORS`, `TREE_COLORS`, or `TOY`). Known duplicates to promote: cargo-bed `#d4b370`, deck oxide-red `#a64733`, coaming `#8f3928`, work yellow `#d6a22c`.
- New large-area items (≥ ~5 % of an overview shot) must sit in the *Ground / Structure / Vegetation / Water* rows; a bright toy colour on a large area needs a reason.
- Add the tier a colour belongs to as a comment in the palette (`// structure`, `// signal`).

**FREE**
- One unique accent colour per model that is not in the palette.
- Weathering: slight darkening of antifoul, decks, kerbs, and a 3–6 % hue/lightness jitter per instance.
- Realistic reference colours (sampled from `3D/` or photos) as long as they respect the area rule.

## 3. Universal Object Taxonomy (Where Any New Object Goes)

Classify every new prop, vehicle, vessel, or structure by its **physical role**, even if it is an unforeseen object type (e.g., rail cars, barges, drones, conveyors, bulk piles, floating cranes):

| Decision Question | Domain Path | Examples |
|---|---|---|
| Floats or operates on/in water? | `sims/port-shared/ships/` | Ships, tugs, pilot boats, barges, dredgers, floating cranes, buoys |
| Moves on land, rail, or air (self-propelled or towed)? | `sims/port-shared/vehicles/` | Trucks, trailers, forklifts, handlers, RTGs, locomotives/railcars, AGVs, drones |
| Fixed / stationary infrastructure on land or quay? | `sims/port-shared/infra/` | Quay walls, STS cranes, gates, offices, light masts, racks, silos, tanks, fences, trees, fixed conveyors |
| Loose cargo or portable prop carried/placed? | `sims/port-shared/props/` | Containers, ISO tanks, steel coils, project cargo, pallets, portable barriers/fenders |

- **Hybrid objects:** place the builder in its primary physics domain (floating crane → `ships/`, rail crane → `vehicles/` or `infra/`) and import reusable sub-parts.
- **Map & layout code:** world placement, terrain, roads, and berth assignments belong in `sims/port-shared/portmap/` (or `world.js`), not mixed with model geometry builders.
- **Two kits coexist.** `sims/airport-shared/` (e.g. `buildToyFence`, `buildToyTrees`) is the *legacy toy kit* still used by `world.js`; `sims/port-shared/` is the *realistic-toy* kit used by the port map. New work goes in `port-shared`. Do not edit the legacy kit to match; when a `port-shared` replacement exists, note `@deprecated` in the legacy builder.
- **Port kit (`sims/port-shared/kit/`).** The single door to the shared toy helpers:
  - `kit/parts.js` re-exports `airport-shared/gse.js` (geometry helpers, `tpl`, `Parts`, textures).
  - `kit/style.js` re-exports `airport-shared/style.js` (`TOY`, `toyMat`, `rbox`) and adds `PORT`, the port's palette grouped by role (ground, water, structure, vegetation, signal).
  - **MUST:** files under `port-shared/` import helpers from `kit/`, never from `airport-shared/gse.js` or `style.js`. Airport-only UI or world pieces (`ui.js`, `select.js`, `thumbs.js`, `avatar.js`, `airside.js`) are the exception while `film.js`/`world.js` still use them.
  - **SHOULD:** to change a helper for the port (e.g. a different `toyMat` finish), override it inside `kit/` and leave `airport-shared` untouched, because the airport sims still depend on it.
  - **SHOULD:** a colour used by 2+ port files is added to `PORT` (or `SHIP_COLORS` for ships) in the matching role group; vehicles' `LIVERY`/`GSE_COLORS` stay with the vehicles.

## 4. File Size, Splitting & Barrel Exports

**SHOULD**
- Soft target **200–350 lines** per file; **~500 lines** is the ceiling for one complex object or core module.
- Functions ~80–120 lines. A *single cohesive builder or parametric form* (e.g. `house()`, `hullForm()`) may run longer when splitting would only scatter tightly coupled maths; keep it in one file and say so in its JSDoc.
- New file when a sub-category does not fit an existing module, or when adding would push a file past ~350–400 lines.
- Complex single objects (> 450–500 lines) split semantically into `<domain>/<object-name>/{parts.js,index.js}`; never by line count alone.
- Shared parts (2+ users) go to `<domain>/parts.js` or `fittings.js`. Repeated procedural helpers (seeded noise, grain textures) go to a shared helper (e.g. `noiseTex(seed, …)`), not copy-pasted per file.

**MUST**
- Barrel re-exports: `ships.js`, `vehicles.js`, `infra.js`, `props.js`, `portmap.js` re-export from their domain folders so callers never break and `esbuild` bundles cleanly.

**Known debt:** `portmap/index.js` is ~1840 lines. Split it semantically (e.g. `portmap/{land,roads,piers,zones}.js`) the next time it is touched. (`vehicles/police.js` is 419 lines: fine.)

## 5. Object Builder Contract

**MUST**
1. Export builders as `buildToy<ObjectName>(options = {})`, named after the **object**, not its source (`buildToyGlbShip` → rename to what it is).
2. Return `{group, ...}`.
3. **Cache key covers every option that changes geometry or colour.** If an option changes the look (hull overrides, colour, deck, variant, seed, counts), it must be in the `tpl(key, …)` key (`hullKey(hull)` for hull overrides; extend with a variant key for new options). A missing option silently returns the wrong cached model.

**SHOULD**
4. Start with a 2–3 line JSDoc: purpose, main dimensions, `origin` & facing axis, returned API.
5. Separate static geometry (`tpl(key, (P) => …)`) from animated sub-groups (wheels, booms, spreaders, ramps).
6. Return physical metadata. Minimum by domain: **vessels** `{group, length, beam, draft, hull}`; **vehicles** `{group, roll(d)}`; **static infra/props** `{group, ...size}` (e.g. fence `{group, length, height}`, tree `{group, variant, height, radius}`). Controls (`setLift`, `roll`, `setBoom`, `bitts`, `deckY`) only when the object animates or other code attaches to it.
7. Static objects need no `roll`/animation API.

**FREE**
- Local sub-assemblies inside the builder file (`coamingStair`, `lashingBridge`) when only one model needs them.
- Options beyond the list above (`open`, `openHold`, `overhang`, `variant`, `seed`, `scale`).

## 6. Where Models May Vary Freely (what recent work showed)

**Ships and decks** – FREE: all `hullForm` factors; per-ship deck colour; any number of hull `bands`; hatch, coaming, lashing, cargo beds, deck cranes, lifeboats, raked funnels, house tiers/steps/wing options, forecastle with or without mast; per-ship canvas cargo/decal textures. Hull shape numbers stay inline per ship. Vessels keep waterline origin and `+x` bow.

**Trees, shrubs, vegetation** – FREE: a `VARIANTS` list with a per-variant recipe, a `seed` for hash variation, canopy blobs of mixed `sphere`/`cylG` cones, per-instance `size`, `rot`, `variant`, and slight tint jitter. SHOULD: crowns use the vegetation palette; a variant's `{height, radius}` table sits next to the recipe so placement code can trust it; `buildToyPortTrees(list)` is the standard way to place many (instanced by variant+seed, shared geometry). Avoid new magic multipliers in placement (the 0.72 size factor should be a named constant).

**Fences, barriers, rails, walls** – FREE: segment-driven length (`length / step` bays), kerb/footing, posts, rails, diagonal braces, mesh via alpha-tested canvas texture, overhang/barbed wire, sign plates with text. SHOULD: lazy module-level materials (as `fenceMaterials()`) are fine; geometry per segment must be cached by `tpl` with all options in the key.

**Small props** – FREE: decals/labels/signs through `P.text` or `canvasTex`; instanced variants; variation parameters (`variant`, `seed`, `wear`).

**Performance guard (SHOULD):** repeated map objects (trees, fence bays, cones, bollards) go through instancing or `tpl` merged geometry; fine details (rails, lifebuoys, stairs) may be omitted on objects only seen far away.

## 7. Reference-Driven & Experimental Models

- **Reference search & lock (`MUST`):** Before modelling any new or revised object, follow **Tahap 1** of [`docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md`](docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md) (check `reports/` and `3D/` first → lock one specific real-world OEM benchmark → hunt spec sheet, 4-view GA, close-up joint/rigging curves, and motion interlocks until all 4 reference layers are complete).
- `3D/` and `reports/` hold references (GLB/FBX/OBJ/photos/PDFs). **Measure and re-draw them procedurally**; never load them at runtime.
- State the source in the builder's JSDoc (`// reference: 3D/optimized/ship-final.glb` or OEM model name).
- Models generated by another LLM, or "dropped in verbatim" for comparison, go to `sims/port-bench/experiments/` (or are clearly prefixed `Experimental` in a separate file) until they are inspected on the bench and adopted. Promote by renaming, moving into the domain folder, and registering in the barrel.

## 8b. Object Brief (use before building from a picture or idea)

Write this short brief in the first message or in the builder's JSDoc before coding (see **Tahap 2 & Tahap 3** of [`docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md`](docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md) for the full 5-pillar checklist and 10 Golden Rules); it is what makes a model easy to build in phases and to review. It adapts a generic "describe this object for Three.js" prompt to Portline's conventions.

1. **Hierarchy.** Name the main parts and sub-groups. Mark each **static** (merged in `tpl`) or **animated/interactive** (own `Group`: wheels, boom, door, ramp, light). Name the **anchor points** other code needs (`hitch`, `deckY`, `bitts`, `kingpin`).
2. **Dimensions.** Real size in metres in the object's scale class (§1b); origin, facing `+x`, resting on `y = 0` (or the waterline). Not "height = 2 units". For each part, the closest builder: `rb` (rounded box), `cylG`, `extrude`/`profile` (bodies with wheel arches), `Parts.rod/bar`, canvas `print`/`text` for decals, raw `LatheGeometry`/`BufferGeometry` only when none fits; give ratios and positions relative to the object's length.
3. **Colour & material.** One hex per part, each placed in a colour role (§2); `toyMat`/`paint` with `rough`, `metal` (steel only), `emissive` for lamps. Glass is dark opaque `M.glass`, not `transmission`. Surface detail: bevels, seams, ribs, decals, as canvas textures ≤ 512 px.
4. **Staging.** Do not add lights or cameras inside builders; the bench stage owns them. For a reference match, give the camera angle as the bench `SPOTS` entry (`x, y, z, d`).
5. **Build phases.** (a) *Blocking*: bounding boxes at the right size and class; (b) *Silhouette*: main bodies, bevels, wheels/hull; (c) *Detail*: fittings, glass, lamps, rails, decals; (d) *Life*: animated groups, variants (`seed`, `number`, `livery`), cache key. Check on the bench after each phase.

## 8. Verification Workflow

After adding or modifying any object or map layout (execute alongside **Tahap 4 & Tahap 5** of [`docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md`](docs/PANDUAN-OBJEK-3D-DAN-QA-ANIMASI.md)):
1. **Register on bench + full-range dummy animation:** a `SPOTS` entry in `sims/port-bench/main.js` (and `SHIPS` for vessels) at safe swept clearance, driving all animated joints across `min/mid/max` and `stowed/deployed` from the first commit.
2. **Build:** `npm run props` (or `node sims/build.mjs port-bench port-look port-map port-film port-collide`).
3. **Visual check:** inspect 4 mandatory close-up renders (full multi-time shot, peak/cab/boom joints, undercarriage stowed vs deployed + slew, load attachment min vs max; plus bow/stern/keel for vessels) via `sims/capture.mjs` + `read_file`. Never rely on coordinates alone.
3b. **Scale ruler:** next to the object on the bench, show a reference person (`buildToyPerson` or capsule of `SCALE_CLASS[class].human` height); doors, rails, stairs and cab seats must fit it (§1b).
4. **Colour check:** one overview shot on `port-look`/`port-map`; no unintended saturated large area (§2). Compare against the reference when there is one.
5. **Collision check:** `node sims/run-collide.mjs port-collide` whenever paths or terminal footprints change.
6. **CodeGraph sync:** if `.codegraph/` exists, run `codegraph sync` after creating, moving, or refactoring files.
