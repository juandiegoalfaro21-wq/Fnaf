import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface AnimatronicRig {
  group: THREE.Group;
  head: THREE.Group;
  jaw?: THREE.Object3D;
  leftEye?: THREE.Mesh;
  rightEye?: THREE.Mesh;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  tail?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  setEyesLit: (lit: boolean, intensity?: number) => void;
}

/**
 * Bruno, el Perro Guardián:
 * Pelaje marrón gastado, oreja rota, collar oxidado con placa, ojo que parpadea mal,
 * mandíbula agrietada con dientes y micrófono.
 */
export function buildBrunoModel(tex: ProceduralTextureSet): AnimatronicRig {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    map: tex.brunoFur,
    roughness: 0.92,
    metalness: 0.04,
  });
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: 0x2a1a10,
    roughness: 0.95,
    metalness: 0.02,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x7c3e1c,
    roughness: 0.55,
    metalness: 0.72,
  });
  const endoMat = new THREE.MeshStandardMaterial({
    color: 0x45494e,
    roughness: 0.38,
    metalness: 0.85,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c0,
    roughness: 0.45,
    metalness: 0.08,
  });

  // Piernas con base en y = 0
  [-0.22, 0.22].forEach((x) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), darkFurMat);
    foot.position.set(x, 0.07, 0.06);
    foot.castShadow = true;
    group.add(foot);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.58, 10), furMat);
    shin.position.set(x, 0.42, 0);
    shin.castShadow = true;
    group.add(shin);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), endoMat);
    knee.position.set(x, 0.72, 0.02);
    group.add(knee);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.46, 10), furMat);
    thigh.position.set(x, 0.92, 0);
    group.add(thigh);
  });

  // Torso y pelvis
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.38), darkFurMat);
  pelvis.position.set(0, 1.12, 0);
  group.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.76, 12), furMat);
  torso.position.set(0, 1.56, 0);
  torso.scale.set(1.06, 1, 0.74);
  torso.castShadow = true;
  group.add(torso);

  // Pecho parcheado
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.08), darkFurMat);
  belly.position.set(0, 1.54, 0.23);
  group.add(belly);

  // Collar con placa oxidada
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), rustMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.94, 0);
  group.add(collar);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 12), rustMat);
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 1.84, 0.26);
  group.add(tag);

  // Brazos articulados
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.84, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.5, 8), furMat);
  lUpper.position.y = -0.25;
  leftArm.add(lUpper);
  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 8), furMat);
  lFore.position.set(0, -0.62, 0.08);
  lFore.rotation.x = -0.3;
  leftArm.add(lFore);
  const lPaw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), darkFurMat);
  lPaw.position.set(0, -0.84, 0.16);
  leftArm.add(lPaw);
  // Uñas metálicas
  [-0.06, 0, 0.06].forEach((cx) => {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.1, 6), endoMat);
    claw.position.set(cx, -0.92, 0.22);
    claw.rotation.x = Math.PI * 0.72;
    leftArm.add(claw);
  });
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.84, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.5, 8), furMat);
  rUpper.position.y = -0.25;
  rightArm.add(rUpper);
  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 8), furMat);
  rFore.position.set(0, -0.58, 0.14);
  rFore.rotation.x = -0.65;
  rightArm.add(rFore);
  // Micrófono viejo en la pata derecha
  const micHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.24, 8), endoMat);
  micHandle.position.set(0, -0.7, 0.32);
  micHandle.rotation.x = 0.5;
  rightArm.add(micHandle);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), rustMat);
  micHead.position.set(0, -0.6, 0.39);
  rightArm.add(micHead);
  group.add(rightArm);

  // Cabeza
  const head = new THREE.Group();
  head.position.set(0, 2.22, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), furMat);
  cranium.scale.set(1.06, 0.96, 1.05);
  cranium.castShadow = true;
  head.add(cranium);

  // Hocico
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.34), darkFurMat);
  snout.position.set(0, -0.05, 0.26);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), endoMat);
  nose.position.set(0, 0.02, 0.44);
  head.add(nose);

  // Mandíbula inferior articulada con dientes
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.16, 0.08);
  const jawBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.3), furMat);
  jawBox.position.set(0, -0.04, 0.14);
  jaw.add(jawBox);
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.03), teethMat);
    tooth.position.set(i * 0.05, 0.03, 0.26);
    jaw.add(tooth);
  }
  head.add(jaw);

  // Oreja izquierda entera, oreja derecha rota/caída
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 6), furMat);
  earL.position.set(-0.24, 0.3, -0.04);
  earL.rotation.z = 0.28;
  head.add(earL);

  const earR = new THREE.Group();
  earR.position.set(0.24, 0.22, -0.04);
  const earRStub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.16, 6), furMat);
  earRStub.rotation.z = -0.65;
  earR.add(earRStub);
  const earRWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), endoMat);
  earRWire.position.set(0.1, 0.05, 0);
  earRWire.rotation.z = -1.2;
  earR.add(earRWire);
  head.add(earR);

  // Ojos: izquierdo ámbar brillante (parpadea), derecho muerto/opaco
  const eyeMatL = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff6a00,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const eyeMatR = new THREE.MeshStandardMaterial({
    color: 0x3b2a1a,
    emissive: 0xaa3300,
    emissiveIntensity: 0.45,
    roughness: 0.55,
  });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), eyeMatL);
  leftEye.position.set(-0.12, 0.08, 0.28);
  head.add(leftEye);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), eyeMatR);
  rightEye.position.set(0.12, 0.08, 0.27);
  head.add(rightEye);

  group.add(head);

  return {
    group,
    head,
    jaw,
    leftEye,
    rightEye,
    leftArm,
    rightArm,
    setEyesLit: (lit, intensity = 2.2) => {
      eyeMatL.emissiveIntensity = lit ? intensity : 0;
      eyeMatR.emissiveIntensity = lit ? intensity * 0.25 : 0;
    },
  };
}

/**
 * Luna, la Gata Sombra:
 * Pelaje negro, ojos verdes fluorescentes, sonrisa demasiado ancha, cola rota que se arrastra.
 */
export function buildLunaModel(tex: ProceduralTextureSet): AnimatronicRig {
  const group = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    map: tex.lunaFur,
    roughness: 0.88,
    metalness: 0.08,
  });
  const endoMat = new THREE.MeshStandardMaterial({
    color: 0x353941,
    roughness: 0.4,
    metalness: 0.8,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8df,
    roughness: 0.35,
    metalness: 0.05,
  });

  // Postura encorvada sigilosa
  [-0.2, 0.2].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.72, 8), furMat);
    leg.position.set(x, 0.36, -0.05);
    leg.rotation.x = 0.2;
    group.add(leg);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.26), furMat);
    paw.position.set(x, 0.045, 0.05);
    group.add(paw);
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.82, 10), furMat);
  torso.position.set(0, 1.08, 0.06);
  torso.rotation.x = 0.22;
  torso.castShadow = true;
  group.add(torso);

  // Cola rota que se arrastra
  const tail = new THREE.Group();
  tail.position.set(0, 0.78, -0.2);
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.52, 6), furMat);
  t1.rotation.x = -0.9;
  t1.position.set(0, -0.15, -0.22);
  tail.add(t1);
  const tJoint = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), endoMat);
  tJoint.position.set(0, -0.32, -0.44);
  tail.add(tJoint);
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.5, 6), furMat);
  t2.rotation.z = 0.75;
  t2.rotation.x = -1.25;
  t2.position.set(0.18, -0.52, -0.58);
  tail.add(t2);
  group.add(tail);

  // Brazos largos y delgados
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 1.38, 0.12);
  const la = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.88, 8), furMat);
  la.position.set(-0.04, -0.42, 0.14);
  la.rotation.x = -0.35;
  leftArm.add(la);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 1.38, 0.12);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.88, 8), furMat);
  ra.position.set(0.04, -0.42, 0.14);
  ra.rotation.x = -0.35;
  rightArm.add(ra);
  group.add(rightArm);

  // Cabeza felina inquietante
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0.22);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), furMat);
  skull.scale.set(1.18, 0.92, 0.98);
  head.add(skull);

  // Orejas puntiagudas (una mordida)
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), furMat);
  earL.position.set(-0.22, 0.28, 0);
  earL.rotation.z = 0.22;
  head.add(earL);

  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 4), furMat);
  earR.position.set(0.22, 0.23, 0);
  earR.rotation.z = -0.35;
  head.add(earR);

  // Sonrisa demasiado ancha
  const mouthCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.11, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.95 })
  );
  mouthCavity.position.set(0, -0.09, 0.24);
  head.add(mouthCavity);
  for (let i = -3; i <= 3; i++) {
    const toothTop = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 4), teethMat);
    toothTop.position.set(i * 0.055, -0.055, 0.29);
    toothTop.rotation.x = Math.PI;
    head.add(toothTop);
    const toothBot = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 4), teethMat);
    toothBot.position.set(i * 0.055, -0.125, 0.28);
    head.add(toothBot);
  }

  // Ojos verdes fluorescentes
  const greenEyeMat = new THREE.MeshStandardMaterial({
    color: 0xa3ff3b,
    emissive: 0x4dff00,
    emissiveIntensity: 3.1,
    roughness: 0.12,
  });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), greenEyeMat);
  leftEye.scale.set(1.25, 0.72, 0.7);
  leftEye.position.set(-0.12, 0.07, 0.25);
  leftEye.rotation.z = -0.18;
  head.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), greenEyeMat);
  rightEye.scale.set(1.25, 0.72, 0.7);
  rightEye.position.set(0.12, 0.07, 0.25);
  rightEye.rotation.z = 0.18;
  head.add(rightEye);

  group.add(head);

  return {
    group,
    head,
    leftEye,
    rightEye,
    leftArm,
    rightArm,
    tail,
    setEyesLit: (lit, intensity = 3.1) => {
      greenEyeMat.emissiveIntensity = lit ? intensity : 0;
    },
  };
}

/**
 * Ulises, el Búho Vigía:
 * Búho gris, cabeza que gira 360°, enormes ojos amarillos y alas desplegadas.
 */
export function buildUlisesModel(tex: ProceduralTextureSet): AnimatronicRig {
  const group = new THREE.Group();
  const featherMat = new THREE.MeshStandardMaterial({
    map: tex.ulisesFeathers,
    roughness: 0.88,
    metalness: 0.05,
  });
  const darkFeatherMat = new THREE.MeshStandardMaterial({
    color: 0x2c2f34,
    roughness: 0.92,
    metalness: 0.04,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: 0x8d6e34,
    roughness: 0.42,
    metalness: 0.22,
  });

  // Garras / patas
  [-0.2, 0.2].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.48, 8), beakMat);
    leg.position.set(x, 0.24, 0);
    group.add(leg);
    const talon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.28), beakMat);
    talon.position.set(x, 0.03, 0.06);
    group.add(talon);
  });

  // Cuerpo ovalado
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 12), featherMat);
  body.scale.set(0.95, 1.38, 0.82);
  body.position.set(0, 1.06, 0);
  body.castShadow = true;
  group.add(body);

  // Pecho plumado
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), darkFeatherMat);
  chest.scale.set(0.9, 1.1, 0.5);
  chest.position.set(0, 1.05, 0.26);
  group.add(chest);

  // Alas desplegadas
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.38, 1.35, 0);
  const lwMain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.09), darkFeatherMat);
  lwMain.position.set(-0.48, -0.05, 0);
  lwMain.rotation.z = 0.25;
  leftWing.add(lwMain);
  for (let i = 0; i < 4; i++) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 5), featherMat);
    tip.position.set(-0.38 - i * 0.22, -0.32, 0);
    tip.rotation.z = Math.PI + 0.28;
    leftWing.add(tip);
  }
  group.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.38, 1.35, 0);
  const rwMain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.09), darkFeatherMat);
  rwMain.position.set(0.48, -0.05, 0);
  rwMain.rotation.z = -0.25;
  rightWing.add(rwMain);
  for (let i = 0; i < 4; i++) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 5), featherMat);
    tip.position.set(0.38 + i * 0.22, -0.32, 0);
    tip.rotation.z = Math.PI - 0.28;
    rightWing.add(tip);
  }
  group.add(rightWing);

  // Cabeza capaz de girar 360°
  const head = new THREE.Group();
  head.position.set(0, 1.88, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), featherMat);
  skull.scale.set(1.12, 0.92, 0.96);
  head.add(skull);

  // Penachos
  [-0.24, 0.24].forEach((x) => {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), darkFeatherMat);
    tuft.position.set(x, 0.28, 0.02);
    tuft.rotation.z = x < 0 ? 0.42 : -0.42;
    head.add(tuft);
  });

  // Pico curvo
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), beakMat);
  beak.position.set(0, -0.04, 0.36);
  beak.rotation.x = Math.PI * 0.68;
  head.add(beak);

  // Ojos amarillos enormes
  const yellowEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffeb3b,
    emissive: 0xffc107,
    emissiveIntensity: 3.0,
    roughness: 0.14,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090909 });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), yellowEyeMat);
  leftEye.position.set(-0.14, 0.08, 0.27);
  head.add(leftEye);
  const lPupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pupilMat);
  lPupil.position.set(-0.14, 0.08, 0.375);
  head.add(lPupil);

  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), yellowEyeMat);
  rightEye.position.set(0.14, 0.08, 0.27);
  head.add(rightEye);
  const rPupil = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pupilMat);
  rPupil.position.set(0.14, 0.08, 0.375);
  head.add(rPupil);

  group.add(head);

  return {
    group,
    head,
    leftEye,
    rightEye,
    leftWing,
    rightWing,
    setEyesLit: (lit, intensity = 3.0) => {
      yellowEyeMat.emissiveIntensity = lit ? intensity : 0;
    },
  };
}

/**
 * Enemigo Secreto: "El Cuidador"
 * Silueta alta y deformada con retazos de los tres animales y ojos blancos penetrantes.
 */
export function buildCuidadorModel(tex: ProceduralTextureSet): AnimatronicRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex.cuidadorPatch,
    roughness: 0.96,
    metalness: 0.05,
  });
  const shadowMat = new THREE.MeshStandardMaterial({
    color: 0x080707,
    roughness: 0.98,
    metalness: 0.0,
  });

  // Piernas muy altas y asimétricas
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.32, 7), shadowMat);
  legL.position.set(-0.2, 0.66, 0);
  group.add(legL);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 1.28, 7), bodyMat);
  legR.position.set(0.22, 0.64, 0.04);
  group.add(legR);

  // Silueta alargada con restos de los trajes
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 1.28, 9), bodyMat);
  torso.position.set(0, 1.82, 0);
  group.add(torso);
  const shoulderHump = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), shadowMat);
  shoulderHump.position.set(0.18, 2.32, -0.05);
  group.add(shoulderHump);

  // Resto de ala de Ulises colgada en la espalda
  const wingRemnant = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.08), bodyMat);
  wingRemnant.position.set(-0.46, 2.08, -0.22);
  wingRemnant.rotation.z = 0.7;
  group.add(wingRemnant);

  // Brazos desiguales colgando casi hasta el suelo
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 2.32, 0);
  const la = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.55, 6), shadowMat);
  la.position.y = -0.78;
  leftArm.add(la);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 2.26, 0);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 1.38, 6), bodyMat);
  ra.position.y = -0.68;
  rightArm.add(ra);
  group.add(rightArm);

  // Cabeza sin forma definida con ojos blancos puros
  const head = new THREE.Group();
  head.position.set(0, 2.66, 0.06);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), shadowMat);
  skull.scale.set(0.86, 1.35, 0.85);
  head.add(skull);

  // Oreja de perro rota y oreja de gato cosidas
  const dogEar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), bodyMat);
  dogEar.position.set(-0.22, 0.34, 0);
  dogEar.rotation.z = 0.6;
  head.add(dogEar);

  const whiteEyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), whiteEyeMat);
  leftEye.position.set(-0.095, 0.06, 0.24);
  head.add(leftEye);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), whiteEyeMat);
  rightEye.position.set(0.095, 0.06, 0.24);
  head.add(rightEye);

  group.add(head);

  return {
    group,
    head,
    leftEye,
    rightEye,
    leftArm,
    rightArm,
    setEyesLit: (lit) => {
      leftEye.visible = lit;
      rightEye.visible = lit;
    },
  };
}
