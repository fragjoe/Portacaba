// Bench dummy cycle for the Grab Ship Unloader (spec.md "Siklus dummy rentang penuh", 48 s). Pure (no imports),
// so the same table drives the bench and the numeric interlock check. Each step moves ONE channel, in an order
// that obeys I1-I7; the animator steps through every boundary it crosses, so a capture at any t (or a jump
// backwards) replays the legal sequence from reset() instead of teleporting through an interlock.

export const GSU_PERIOD = 48;
const BASE = {open: 0.3, zT: -3.1, head: 19.2, boom: 0, clamp: 1, pin: 0, x: 0};

// [start, end, channel, to]; "from" is whatever the channel held before the step.
export const GSU_STEPS = [
  [0, 3, 'open', 1], // open over the hopper (I7)
  [3, 8, 'zT', -39.0], // trolley to full outreach (head 19.2 >= 18, I2; boom down, I1)
  [8, 12, 'head', -9.88], // lower to the tank top (over the hold, I2)
  [12, 14, 'open', 0], // close (digging)
  [14, 18, 'head', 19.2], // hoist
  [18, 22, 'zT', -3.1], // trolley back over the hopper
  [22, 23, 'open', 1], // discharge: open right over the hopper (I7)
  [23, 24, 'open', 0.3], // close to <= 0.3 (I3 precondition)
  [24, 26, 'zT', -5.6], // to the raise-park (I3)
  [26, 32, 'boom', 1], // raise the boom 0 -> 85 deg (forestay folds, F winches pay out)
  [32, 33, 'clamp', 0], // release rail clamps
  [33, 34.5, 'x', 6], // gantry travel (I4: pins out, clamps off, boom up)
  [34.5, 37.5, 'x', -6],
  [37.5, 39, 'x', 0],
  [39, 40, 'clamp', 1], // stop + clamps (wind warning at 39.5 also stops travel, I5)
  [40, 42, 'pin', 1], // shutdown wind: storm pins in (boom already clear, clamps on; I5/I6)
  [42, 43, 'pin', 0], // wind back to calm: pins out
  [43, 47, 'boom', 0], // lower the boom (forestay locks straight at 0 deg)
  [47, 48, 'zT', -3.1], // trolley back over the hopper
];
const WIND = [[39.5, 1], [40, 2], [42, 0]]; // anemometer level from u on
export const GSU_BOUNDS = [...new Set([...GSU_STEPS.flatMap((s) => [s[0], s[1]]), ...WIND.map((w) => w[0])])].sort((a, b) => a - b);

const ease = (f) => f * f * (3 - 2 * f);

/** the commanded pose at cycle time u (0..48). */
export function gsuPoseAt(u) {
  const p = {...BASE};
  for (const [a, b, ch, to] of GSU_STEPS) {
    if (u >= b) p[ch] = to;
    else if (u > a) p[ch] = p[ch] + (to - p[ch]) * ease((u - a) / (b - a));
  }
  p.wind = 0;
  for (const [w0, lvl] of WIND) if (u >= w0) p.wind = lvl;
  return p;
}

/** drive one pose through the interlocked setters; returns the list of refused actions (empty = clean). */
export function gsuApply(gsu, p) {
  const refused = [];
  const go = (name, ok) => ok || refused.push(`${name}: ${gsu.state.blocked?.why}`);
  if (p.wind < gsu.state.wind) gsu.setWind(p.wind); // calmer wind first (lets the pins come out)
  go('grab', gsu.setGrab(p.open));
  go('trolley', gsu.setTrolley(p.zT));
  go('hoist', gsu.setHoist(p.head));
  go('boom', gsu.setBoom(p.boom));
  go('railClamps', gsu.setRailClamps(p.clamp));
  go('stormPins', gsu.setStormPins(p.pin));
  go('travel', gsu.roll(p.x - gsu.state.x));
  if (p.wind > gsu.state.wind) gsu.setWind(p.wind); // stronger wind last (after the motion that ends here)
  return refused;
}

const cursors = new WeakMap();

/** bench animate(gsu, t): replays the cycle up to t, stepping through every boundary crossed. */
export function animateGrabUnloader(gsu, t) {
  const cyc = Math.floor(t / GSU_PERIOD), u = t - cyc * GSU_PERIOD;
  let c = cursors.get(gsu);
  if (!c || cyc < c.cyc || cyc > c.cyc + 1 || (cyc === c.cyc && u < c.u)) {
    gsu.reset();
    c = {cyc, u: 0};
  }
  const refused = [];
  const stepTo = (from, to) => {
    for (const b of GSU_BOUNDS) if (b > from && b < to) refused.push(...gsuApply(gsu, gsuPoseAt(b)));
    refused.push(...gsuApply(gsu, gsuPoseAt(to)));
  };
  if (cyc === c.cyc + 1) {
    stepTo(c.u, GSU_PERIOD);
    c.u = 0;
  }
  stepTo(c.u, u);
  c.cyc = cyc;
  c.u = u;
  cursors.set(gsu, c);
  return refused;
}
