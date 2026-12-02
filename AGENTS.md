# Portline Workspace Rules

Applies to all AI coding agents working in this repository (`sims/port-shared/`, `sims/port-bench/`, `sims/port-look*`, `sims/port-film/`, `sims/port-collide/`).

## 1. Visual Language & Scale Contract

- **Procedural toy-scale only:** All 3D models are built in Three.js code—no external 3D asset downloads and no new npm packages. Use generous bevels, chunky silhouettes, matte paint (`paint()` / `toyMat()`), dark glass (`M.glass`, no people), and shared helpers from `sims/airport-shared/style.js` and `sims/airport-shared/gse.js` (`tpl`, `Parts`, `rb`, `cylG`, `sphere`, `mats`).
- **Coordinate convention:** `y` up, forward/bow toward `+x`, starboard/right toward `+z`. Vehicles rest on `y = 0`; ships have origin at design waterline (`WATER = -4.2` below quay top `y = 0`).
- **Scale contract:**
  - ISO containers (`BOX` in `vehicles.js`): 40 ft `16.0 × 3.6 × 3.4` (`L × H × W`), 20 ft `8.0 × 3.6 × 3.4`.
  - Chassis deck height: `y = 1.5` (container tops at `5.1`).
  - Keep dimensions and key interaction heights in top-level constants (`SHIP`, `GEARED_SHIP`, `BOX`, `WATER`, `QUAY_Z`) so compatibility across models is obvious at a glance.

## 2. Universal Object Taxonomy (Where Any New Object Goes)

Classify every new prop, vehicle, vessel, or structure by its **physical role**, even if it is an unforeseen object type (e.g., rail cars, barges, drones, conveyors, bulk piles, floating cranes):

| Decision Question | Domain Path | Examples |
|---|---|---|
| Floats or operates on/in water? | `sims/port-shared/ships/` | Ships, tugs, pilot boats, barges, dredgers, floating cranes, buoys |
| Moves on land, rail, or air (self-propelled or towed)? | `sims/port-shared/vehicles/` | Trucks, trailers, forklifts, handlers, RTGs, locomotives/railcars, AGVs, drones |
| Fixed / stationary infrastructure on land or quay? | `sims/port-shared/infra/` | Quay walls, STS cranes, gates, offices, light masts, racks, silos, tanks, fixed conveyors |
| Loose cargo or portable prop carried/placed? | `sims/port-shared/props/` | Containers, ISO tanks, steel coils, project cargo, pallets, portable barriers/fenders |

- **Hybrid objects:** Place the builder in its primary physics domain (e.g., floating crane → `ships/`, rail crane → `vehicles/` or `infra/`) and import reusable sub-parts instead of duplicating code.
- **Map & layout code:** World placement, terrain, roads, and berth assignments belong in `sims/port-shared/portmap/` (or `world.js`), not mixed with model geometry builders.

## 3. File Size, Splitting & Barrel Exports

Keep files small and focused so both humans and AI can inspect and edit them without loading multi-thousand-line files:

- **Soft target:** **200–350 lines** per module file.
- **Hard ceiling:** **~500 lines** for a single complex object or core geometry module.
- **Function length:** Aim for **~80–120 lines** per function; break large builders into clear sub-part helpers (`hull`, `chassis`, `cab`, `superstructure`, `rigging`, `fittings`).
- **When to create a new file:**
  1. Adding a new sub-category that does not cleanly belong in an existing module (e.g. `vehicles/rail.js` for trains/wagons), **or**
  2. Adding to an existing file would push it past **~350–400 lines**.
- **Complex single objects (> 450–500 lines):** Do not split arbitrarily by line count. Split semantically into a dedicated subfolder by sub-assembly:
  ```text
  sims/port-shared/<domain>/<object-name>/
  ├── parts.js    # Sub-assemblies (e.g., boom, trolley, spreader, bogies)
  └── index.js    # Main assembly + exported API
  ```
- **Barrel re-exports:** Entry files (`sims/port-shared/ships.js`, `vehicles.js`, `infra.js`, `props.js`, `portmap.js`) must re-export from their domain subfolders (`export * from './ships/...'`) so existing callers never break and `esbuild` bundles cleanly.
- **No logic duplication:** If a part or pattern is shared by 2+ objects (e.g., `bollard`, `fairlead`, `addSternGear`, `poopDeckFittings`, wheels, spreaders), place it in a shared `<domain>/parts.js` or `fittings.js` helper.

## 4. Object Builder Contract

Every exported builder must:
1. Be named `buildToy<ObjectName>(options = {})`.
2. Start with a concise 2–3 line JSDoc comment stating: purpose, main dimensions (`L × B × H`), `origin` & facing axis (`+x`), and returned API.
3. Separate static geometry (`tpl(key, (P) => ...)`) from animated sub-groups (`Group` references for wheels, booms, spreaders, ramps, bobbing).
4. Return `{group, ...}` with consistent physical metadata and controls (`length`, `beam`, `draft`, `roll(d)`, `setLift(y)`, etc.).

## 5. Verification Workflow

After adding or modifying any object or map layout:
1. **Register on bench:** Ensure new objects are inspectable in `sims/port-bench/main.js` (with a `SPOTS` entry and, for vessels, `SHIPS` registration).
2. **Build:** Run `npm run props` (or `node sims/build.mjs port-bench port-look port-map port-film port-collide`).
3. **Visual check:** Inspect close-up renders (front, side, rear/stern, and underside/keel for vessels) via `sims/capture.mjs` or Playwright before concluding—never rely on coordinates alone.
4. **Collision check:** Run `node sims/run-collide.mjs port-collide` whenever moving paths or terminal-area footprints change.
5. **CodeGraph sync:** If `.codegraph/` exists, run `codegraph sync` after creating, moving, or refactoring files.
