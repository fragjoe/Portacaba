# Portline Workspace Rules

> **Peta dokumen:** [docs/README.md](docs/README.md) (alur gambaran → bangun → uji → rilis). Dokumen ini adalah kontraknya; langkah dan perintah ada di sana.

Applies to all AI coding agents working in this repository (everything under `sims/port/`: `core/`, `models/`, `world/` and the three stages in `apps/`).

> **PRIMARY 3D OBJECT & ANIMATION SOP (`MUST`):** Whenever researching, designing, building, animating, or revising any 3D object, vessel, vehicle, crane, attachment, or infrastructure model, you **MUST** read and execute [`docs/1-bangun/sop-objek-3d.md`](docs/1-bangun/sop-objek-3d.md) in strict chronological order:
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
- Scale contract: one real scale, 1 unit = 1 m (§1b). ISO 40 ft `12.192 × 2.591 × 2.438` (`L × H × W`), 20 ft `6.096 × 2.591 × 2.438` (`BOX` in `models/props/containers.js`); chassis deck `y = 1.5` (`BOX.DECK`), a box on a chassis tops out at `4.09` (`BOX.ON_CHASSIS`).
- Dark glass (`M.glass`), no people.

**SHOULD**
- Fidelity follows the reference, not a house style (see "Fidelity" below). Import helpers **only from the port core**: `sims/port/core/parts.js` (`tpl`, `Parts`, `rb`, `cylG`, `sphere`, `mats`, `canvasTex`, `decalMat`, `textTex`) and `core/style.js` (`TOY`, `toyMat`, `rbox`, `PORT`). Nothing under `sims/port/` may import from any `airport-*` folder (see §3, "Port core").
- Key dimensions in top-level constants (`SHIP`, `GEARED_SHIP`, `BOX`, `WATER`, `QUAY_Z`). A one-off object (a single ship, a fence) may keep `L, B, T, F` as local `const`s at the top of its builder; promote to an exported constant once a second file needs them.
- Paint is matte or satin by default (`rough ≥ 0.5`); a gloss coat is a choice, not the norm (`toyMat(c, {paint: true, clearcoat: 0.1})`, `0` for dead-matte). Steel, wire and chain-link may use `metal` up to `0.5`.

**FREE**
- Procedural canvas textures (`canvasTex`) for decals, mesh, grain, cargo beds, signage, foliage cards; keep each ≤ 512 px and tileable when repeated.
- `alphaTest` / `DoubleSide` for thin things (mesh, foliage cards), a raw `MeshStandardMaterial` when `toyMat` cannot express it.
- Small seeded variation (see §6) so repeated objects do not look cloned.

### Fidelity (replaces the old "chunky toy" rule)

The port is **not required to look like a toy**. Build each object as faithfully as its reference allows; the kit's helpers are tools, not a style.

- Edges: use the radius the real edge has. `rb(w, h, d, 0)`, `P.sharp(...)`, `P.bar(..., t, 0)` and `box()` give sharp steel; a generous `rb` radius is one option among others, never a default to defend. Where you do bevel, the SOP's collar rule (Aturan Emas 2) applies.
- Proportions: real proportions at real scale (§1b). No chunking, no oversize handles or rails unless the reference has them.
- Detail: panel lines, rivets, weld seams, weathering, wear and decals are welcome (canvas textures ≤ 512 px, geometry through `tpl`/instancing; far-away objects may omit fine detail).
- Finish: matte, satin or coated paint, bare or painted metal, per surface. Dark glass stays opaque (`M.glass` coated, `M.glassMatte` uncoated).
- Stage: `createPortStage(canvas, {look: 'neutral', near: 0.5})` shows colour and form without a tint (the bench uses it); `look: 'world'` is the map/film look. `st.setShadowSpan(half)` fits crisp shadows to a small object.
- The only fixed constraints are the MUST lists: procedural code, coordinate convention, the scale contract, dark glass, no people.

## 1b. Scale & Human Proportions

**One scale: real (k = 1).** 1 unit is 1 m and a person is 1.75 m, for every object: ships, cranes, machines, containers, buildings, trees. There are no scale classes to choose between any more. (Until 2026-12 the port mixed a real class with a 1.35x "terminal" class; `docs/0-gambaran/migrasi-skala.md` records the measured before/after.)

**MUST**
- Build in real metres. A size comes from the real object or from `BOX` (the ISO container) and what follows from it (`BOX.DECK`, `BOX.ON_CHASSIS`, `BOX.ROW`); layout code in `world/` never hard-codes a container dimension (`npm run port:check` rejects 3.4 / 3.6 / 5.1 / 9.8 / 9.9 / 16.0 there unless marked `// box-ok`).
- State `@scale real` in the builder's JSDoc and give the real source (`@reference`). A model whose size you are unsure of gets an entry in `sims/port/scale/reference.json` (real size, confidence, source); `npm run port:scale -- --check` fails when a referenced model is more than ±15 % off, and `npm run port:test` runs it.
- Human-facing features come from `HUMAN` (`core/scale.js`), i.e. fractions of H = 1.75 m (table below). Do not hard-code handrail, door, rung or stair numbers.

**SHOULD** – human-facing features are a **fraction of the human height H**:

| Feature | Fraction of H | At H = 1.75 |
|---|---|---|
| Door / man-door height | 1.15 H | 2.0 (`HUMAN.DOOR`) |
| Door width | 0.5 H | 0.9 |
| Handrail height | 0.6 H | 1.05 (`HUMAN.RAIL`) |
| Stair rise (per step) | 0.1 H | 0.18 (`HUMAN.RISE`) |
| Walkway / catwalk width | 0.5 H | 0.9 |
| Cab floor to seat eye | 0.85 H | 1.5 |
| Ladder rung spacing | 0.17 H | 0.3 (`HUMAN.RUNG`) |
| Bollard / bitt height | 0.3 H | 0.5 |
| Working platform to ceiling | ≥ 1.15 H | 2.0 |

**Legacy exception (temporary, do not copy).** `core/scale.js` has a per-page switch: the film family (`port-film`, `port-look`, `port-collide`) calls `useLegacyScale()` and keeps the old 1.35x sizes (`SCALE_CLASS.terminal` / `gse`, `BOX` 16 × 3.6 × 3.4) because its timetable in `world/world.js` is tuned to them. It goes away when the film is retimed. New code is written for real scale only; a builder that must still support the legacy page does it through `pick(real, legacy)`, `BOX` or `HUMAN`, never with new literals.

**Pending review (still built at the old size, listed so nobody trusts their numbers):** reach stacker and empty handler bodies (≈ 1.0–1.2x), `vehicles/gc-vehicles.js` (Mafi trailer, SPMT), `infra/site.js` (light mast is a real-spec tower, fine) and the rack of `infra/reefer.js` (height drawn for 3.6 m boxes). Fix them when touched, with a locked reference (SOP Tahap 1).

**Person (future).** Put it in `props/` (or `vehicles/` if it moves on its own) as `buildToyPerson({role})`: head ≈ 1/5 of H, no face detail, matte clothing in the *signal* palette (hi-vis orange/yellow vest, white helmet) on small areas, built at 1.75 m, origin at the feet (`y = 0`), facing `+x`. Rigged groups only for limbs that animate (`legL/legR`, `armL/armR`).

**FREE** – stylise inside the ±10 % band of a fraction (a slightly wider rail, a larger handle) as long as a person would still fit.

## 2. Colour System (realistic first)

The port has two palettes. **`PORT`** (`core/style.js`) is the realistic one and the default for everything large: water `#284554`, concrete `#aca9a2`, steel greys, muted vegetation. **`TOY`** is the original saturated palette and is now limited to **livery, brand, signal and map overlays** (small areas). `npm run port:check` rejects the large-area `TOY` keys (`bg`, `ground`, `groundDeep`, `road`, `green`, `greenDeep`, `wall`, `roof`, `trunk`) in anything under `models/`, `world/` and `apps/`; the map and film stage backdrop (`look: 'world'`) is the only remaining use.

**Rule of area:** the larger the surface, the quieter the colour.

| Category | Examples | Saturation / lightness | Where defined |
|---|---|---|---|
| **Ground & surfaces** (largest area) | asphalt, concrete, quay top, gravel, grass, apron | low saturation (≈ ≤ 25 %), mid lightness; warm/cool greys | `PORT.ground` (`core/style.js`) |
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
- New large-area items (≥ ~5 % of an overview shot) must sit in the *Ground / Structure / Vegetation / Water* rows. `TOY` colours are for small livery and signal parts; `port:check` enforces it for the large-area keys.
- Add the tier a colour belongs to as a comment in the palette (`// structure`, `// signal`).

**FREE**
- One unique accent colour per model that is not in the palette.
- Weathering: slight darkening of antifoul, decks, kerbs, and a 3–6 % hue/lightness jitter per instance.
- Realistic reference colours (sampled from `3D/` or photos) as long as they respect the area rule.

## 3. Universal Object Taxonomy (Where Any New Object Goes)

Classify every new prop, vehicle, vessel, or structure by its **physical role**, even if it is an unforeseen object type (e.g., rail cars, barges, drones, conveyors, bulk piles, floating cranes):

| Decision Question | Domain Path | Examples |
|---|---|---|
| Floats or operates on/in water? | `sims/port/models/ships/` | Ships, tugs, pilot boats, barges, dredgers, floating cranes, buoys |
| Moves on land, rail, or air (self-propelled or towed)? | `sims/port/models/vehicles/` | Trucks, trailers, forklifts, handlers, RTGs, locomotives/railcars, AGVs, drones |
| Fixed / stationary infrastructure on land or quay? | `sims/port/models/infra/` | Quay walls, STS cranes, gates, offices, light masts, racks, silos, tanks, fences, trees, fixed conveyors |
| Loose cargo or portable prop carried/placed? | `sims/port/models/props/` | Containers, ISO tanks, steel coils, project cargo, pallets, portable barriers/fenders |

- **Hybrid objects:** place the builder in its primary physics domain (floating crane → `ships/`, rail crane → `vehicles/` or `infra/`) and import reusable sub-parts.
- **Map & layout code:** world placement, terrain, roads, and berth assignments belong in `sims/port/world/portmap/` (or `world.js`), not mixed with model geometry builders.
- **Layout of `sims/port/` (builder → test → release).** One folder per role, so it is always clear where a file belongs:
  - `core/` – the kit every model builds from: `style.js` (`TOY`, `PORT`, `SCALE_CLASS`, `toyMat`, `rbox`, `createPortStage`), `parts.js` (`Parts`, `tpl`, `rb`, `cylG`, textures, wheels, forklift), `stage.js`, UI helpers (`ui.js`, `select.js`, `thumbs.js`, `avatar.js`), `logos.js`.
  - `models/` – the object builders by physical role: `ships/`, `vehicles/`, `infra/`, `props/`, each with its barrel (`ships.js`, `vehicles.js`, `infra.js`, `props.js`).
  - `world/` – placement and scenarios: `portmap/` (+ `portmap.js` barrel), `world.js` (film scenario), `paths.js`. No model geometry here.
  - `apps/1-build/` – **builder**: `port-bench` (one object at a time, full-range animation, scale ruler).
  - `apps/2-test/` – **test**: `port-look` (in place), `port-collide` (collision sweep), `capture/` (saved QA cameras).
  - `apps/3-release/` – **release**: `port-map` (the port map) and `port-film`. Only these ship; `port-map` is obfuscated by `build.mjs`.
  - Big modules are split semantically into a folder next to a barrel of the same name (`core/parts.js` → `core/parts/`, `infra/crane.js` → `infra/crane/`, `portmap/index.js` → `portmap/sections/`, `port-bench/catalog.js` → `catalog/`); import from the barrel. `sims/port/check.mjs` warns above ~500 lines.
  - `assets/` – brand artwork bundled into the pages (Koneksea logos).
  - Sim names (`port-bench`, `port-map`, …) are the folder names and stay unchanged; `sims/find-sim.mjs` finds them wherever they are nested, so `node sims/build.mjs port-map` and `node sims/capture.mjs port-map` work as before.
- **Port core (`sims/port/core/`).** The single door to the shared helpers (palette, materials, geometry, textures, stage), owned by the port (originally derived from a toy airport kit that has since been removed from the repo; now independent):
  - **MUST:** files under `models/` and `world/` import helpers from `core/`; no file under `sims/port/` imports from `airport-*`. `sims/kit/` (runtime, HUD, director) is the neutral engine shared by all sims and is fine to import.
  - **SHOULD:** to change a helper for the port (e.g. a different material finish), edit it in `core/` directly.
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

**Done:** `portmap/index.js` is split into `portmap/sections/*`; every file under `sims/port/` is below ~500 lines (`npm run port:check` warns above that).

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

- **Reference search & lock (`MUST`):** Before modelling any new or revised object, follow **Tahap 1** of [`docs/1-bangun/sop-objek-3d.md`](docs/1-bangun/sop-objek-3d.md) (check `reports/` and `3D/` first → lock one specific real-world OEM benchmark → hunt spec sheet, 4-view GA, close-up joint/rigging curves, and motion interlocks until all 4 reference layers are complete).
- `3D/` and `reports/` hold references (GLB/FBX/OBJ/photos/PDFs). **Measure and re-draw them procedurally**; never load them at runtime.
- State the source in the builder's JSDoc (`// reference: 3D/optimized/ship-final.glb` or OEM model name).
- Models generated by another LLM, or "dropped in verbatim" for comparison, go to `sims/port/apps/1-build/port-bench/experiments/` (or are clearly prefixed `Experimental` in a separate file) until they are inspected on the bench and adopted. Promote by renaming, moving into the domain folder, and registering in the barrel.

## 8b. Object Brief (use before building from a picture or idea)

Write this short brief in the first message or in the builder's JSDoc before coding (see **Tahap 2 & Tahap 3** of [`docs/1-bangun/sop-objek-3d.md`](docs/1-bangun/sop-objek-3d.md) for the full 5-pillar checklist and 10 Golden Rules); it is what makes a model easy to build in phases and to review. It adapts a generic "describe this object for Three.js" prompt to Portline's conventions.

1. **Hierarchy.** Name the main parts and sub-groups. Mark each **static** (merged in `tpl`) or **animated/interactive** (own `Group`: wheels, boom, door, ramp, light). Name the **anchor points** other code needs (`hitch`, `deckY`, `bitts`, `kingpin`).
2. **Dimensions.** Real size in metres (§1b); origin, facing `+x`, resting on `y = 0` (or the waterline). Not "height = 2 units". For each part, the closest builder: `rb` (rounded box), `cylG`, `extrude`/`profile` (bodies with wheel arches), `Parts.rod/bar`, canvas `print`/`text` for decals, raw `LatheGeometry`/`BufferGeometry` only when none fits; give ratios and positions relative to the object's length.
3. **Colour & material.** One hex per part, each placed in a colour role (§2); `toyMat`/`paint` with `rough`, `metal` (steel only), `emissive` for lamps. Glass is dark opaque `M.glass`, not `transmission`. Surface detail: bevels, seams, ribs, decals, as canvas textures ≤ 512 px.
4. **Staging.** Do not add lights or cameras inside builders; the bench stage owns them. For a reference match, give the camera angle as the catalog entry's `cam` (`{y, d}`).
5. **Build phases.** (a) *Blocking*: bounding boxes at the right size and class; (b) *Silhouette*: main bodies, bevels, wheels/hull; (c) *Detail*: fittings, glass, lamps, rails, decals; (d) *Life*: animated groups, variants (`seed`, `number`, `livery`), cache key. Check on the bench after each phase.

## 8. Verification Workflow

**Three stages, one command each** (details in §3, "Layout of `sims/port/`"):

| Stage | Command | What it does |
|---|---|---|
| 1 · build | `npm run port:build` | builds `port-bench` (not obfuscated) for the builder |
| 2 · test | `npm run port:test` | docs links (`tools/docs-check.mjs`), static checks (`sims/port/check.mjs`: no `airport-*` import, imports resolve, no undefined identifier, file-size warnings), builds all five sims, live smoke (`sims/port/smoke.mjs`: opens each page in headless Chromium, presses keys, fails on any runtime error), collision sweep (must print `no collisions`), QA stills in `simulator-out/qa/`; on success it stamps the sources |
| 3 · release | `npm run port:release` | **refuses** unless the last `port:test` passed on exactly the current sources; then builds `port-map` (obfuscated) and `port-film` into `simulator-out/release/dist/` with a `manifest.json` |

`npm run port:check` runs the static checks alone. Editing any source after a passing test invalidates the stamp, so a release is always a tested build. The steps below are what "test" means by hand, for a new or revised object:

After adding or modifying any object or map layout (execute alongside **Tahap 4 & Tahap 5** of [`docs/1-bangun/sop-objek-3d.md`](docs/1-bangun/sop-objek-3d.md)):
1. **Register on bench + full-range dummy animation:** an entry in `sims/port/apps/1-build/port-bench/catalog/<family>.js` (`id`, `cat`, `scaleClass`, `cam`, `build`, `animate`; ships via `shipEntry`) at safe swept clearance, driving all animated joints across `min/mid/max` and `stowed/deployed` from the first commit.
2. **Build:** `npm run port:build` while working (bench only), `npm run props` for bench + look + map, or `node sims/build.mjs <sim names>`.
3. **Visual check:** inspect 4 mandatory close-up renders (full multi-time shot, peak/cab/boom joints, undercarriage stowed vs deployed + slew, load attachment min vs max; plus bow/stern/keel for vessels) via `sims/capture.mjs` + `read_file`. Never rely on coordinates alone.
3b. **Scale ruler:** next to the object on the bench, show a reference person (`buildToyPerson` or a 1.75 m capsule); doors, rails, stairs and cab seats must fit it (§1b).
4. **Colour check:** one overview shot on `port-look`/`port-map`; no unintended saturated large area (§2). Compare against the reference when there is one.
5. **Collision check:** `node sims/run-collide.mjs port-collide` whenever paths or terminal footprints change.
6. **CodeGraph sync:** if `.codegraph/` exists, run `codegraph sync` after creating, moving, or refactoring files.
