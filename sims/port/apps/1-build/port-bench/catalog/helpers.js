// Catalog helpers: mount a model in a scene, animate an STS crane through its full range, build a ship entry.


const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;

const mountAt = (parent, o, x, z, ry = 0, y = 0) => {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  parent.add(o);
  return o;
};

const animateSTS = (crane, t, {megamax = false} = {}) => {
  const stowT = t % 10.0;
  const boomStow = stowT >= 7.8 ? Math.sin(((stowT - 7.8) / 2.2) * Math.PI) * 0.85 : 0;
  const spMode = [20, 40, 45][Math.floor(t / 2.0) % 3];
  const spFlip = 0.5 + 0.5 * Math.sin(t * 1.4);
  const spLand = (t % 4.0) > 1.2 && (t % 4.0) < 3.0;
  const spLock = (t % 4.0) > 1.6 && (t % 4.0) < 2.6;
  const kStow = clamp(boomStow / 0.15, 0, 1);
  const workTrolley = (megamax ? -46 : -28) + Math.sin(t * 0.8) * 16;
  const workHoist = (megamax ? 22 : 10) + Math.cos(t * 1.05) * 7.0;
  crane.setBoom(boomStow);
  crane.setTrolley(lerp(workTrolley, -4, kStow));
  crane.setHoist(lerp(workHoist, 17, kStow));
  crane.setSpreaderMode(spMode);
  crane.setFlippers(spFlip);
  crane.setTwistlock({landed: spLand, locked: spLock});
};

const shipEntry = (id, cat, name, make, extra = null) => ({
  id,
  cat,
  name,
  scaleClass: 'real',
  isFloat: true,
  isShip: true,
  tags: [cat.toLowerCase(), 'ship', 'vessel', 'hull'],
  cam: {y: 10, d: 160},
  build: (opts = {}) => {
    const o = make(opts);
    extra?.(o);
    return {
      ...o,
      camY: o.draft * 0.5 + 8,
      camD: Math.max(60, o.length * 1.15),
    };
  },
  animate: (inst, t) => inst.bob?.(t),
});

export {animateSTS, mountAt, shipEntry};
