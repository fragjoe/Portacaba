// Port-bench: the stage (toy stage, soft IBL, warm sun and cool fill, ground plane, water) and the group the models stand in.

import {createPortStage, toyMat, PORT} from '../../../core/style.js';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {buildToyWater, WATER} from '../../../models/infra.js';

export async function buildBenchStage({loader, canvas, cfg}) {
  await loader.step(15, 'Stage');
  const st = createPortStage(canvas, {fov: cfg.cam.fov, near: 0.5, look: 'neutral'});
  if (st.scene.fog) {
    st.scene.fog.near = 1200;
    st.scene.fog.far = 2600;
  }

  await loader.step(35, 'Environment');
  // Soft natural IBL + warm sun + cool fill light (isolated to port-bench)
  const pmrem = new THREE.PMREMGenerator(st.renderer);
  st.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  st.scene.environmentIntensity = 0.42;
  pmrem.dispose();

  st.sun.color.set('#fff6ea');
  st.sun.intensity = 1.75;
  st.sun.shadow.radius = 5;
  st.sun.shadow.bias = -0.0004;
  st.scene.add(st.sun.target);

  const fillLight = new THREE.DirectionalLight('#d4e4ff', 0.45);
  fillLight.position.set(120, 90, -140);
  st.scene.add(fillLight);

  const root = new THREE.Group();
  st.scene.add(root);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2),
    toyMat(PORT.ground.concrete, {rough: 0.95}),
  );
  ground.receiveShadow = true;
  root.add(ground);

  const water = buildToyWater({w: 2400, d: 2400, cx: 0, cz: 0});
  water.group.position.y = -WATER;
  water.group.visible = false;
  root.add(water.group);

  const stageGroup = new THREE.Group();
  root.add(stageGroup);
  return {st, ground, water, stageGroup};
}
