# Air dan lambung kapal

> **Tahap:** gambaran · **Untuk:** pembuat kapal dan air · **Diperbarui:** 2026-12-05
> **Kode:** `sims/port/models/infra/water.js`, `sims/port/models/ships/hull.js` · **Terkait:** [SOP objek 3D](../1-bangun/sop-objek-3d.md), [Aturan kapal, dermaga, dan alat](../../reports/Aturan%20kapal%2C%20dermaga%2C%20dan%20alat.md)
> **Isi:** bagaimana air dibuat berlapis, bagaimana kapal duduk di air, dan bagaimana haluan bulbous dihitung.
> Bagian ini dipindahkan apa adanya dari `PORTLINE.md` lama (bahasa asli: Inggris).

## Air

`WATER` (`infra.js`) is the surface, 4.2 m under the quay top. The container ship keeps the height the film was timed at
(`SHIP_Y` in `world.js`), so it rides 1.6 m light and shows its red; the tugs and the pilot boat sit on the water. The
water is layered: an opaque floor 5 m down, three tinted layers, a half-clear surface, so hulls fade bluer with depth;
two dash layers drift with t (`quay.tick(t)`). `buildWaterline(ship, {y, wake})` in `ships.js` lays the foam round a hull
at its real waterline (y in the ship's frame, -ride for a ship riding light) and a wake behind craft under way. The
foam carries `isLine2` so GTAO leaves it out (it would darken it). On `port-look` each anchored ship has its own load
condition (`ride`): a laden tanker shows a sliver of red, a bulk carrier in ballast half its bottom.

## Haluan bulbous

The bulbous bow is a body of its own in `hullForm`, sized with Kracht's coefficients (model-basin statistics): `bulb`
= C_LPR, its protrusion past the forward perpendicular over L (real ships 0.018-0.031); `bulbB` = C_BB, its breadth over
B (0.17-0.20); `bulbZ` = C_ZB, the height of its tip above the keel over T (0.35-0.55). Its section is an upright oval,
round on top, a soft V below, with a round nose and a fillet (the neck) into the stem. Each ship sets its own; the
section at the forward perpendicular comes out at 8.5-10% of the midship section (real: cargo 7-10%, bulk 9-12%,
tanker 10-14%). The top sits 0.2 T under the design waterline, so a ship in ballast shows it.
