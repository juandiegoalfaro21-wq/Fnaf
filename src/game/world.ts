import * as THREE from 'three';
import { CameraId } from '../types/game';
import {
  AnimatronicRig,
  buildBrunoModel,
  buildCuidadorModel,
  buildLunaModel,
  buildUlisesModel,
} from './models';
import { ProceduralTextureSet } from './textures';

export interface CameraPreset {
  pos: THREE.Vector3;
  look: THREE.Vector3;
}

export interface ShelterWorld {
  officeFanBlades: THREE.Group;
  officeFanHead: THREE.Group;
  leftDoorMesh: THREE.Mesh;
  rightDoorMesh: THREE.Mesh;
  ventHatchMesh: THREE.Mesh;
  leftLight: THREE.PointLight;
  rightLight: THREE.PointLight;
  officeCeilingLight: THREE.PointLight;
  windowLight: THREE.PointLight;
  emergencyRedLights: THREE.PointLight[];
  emergencyGreenLights: THREE.PointLight[];
  phoneGroup: THREE.Group;
  monitorScreenMat: THREE.MeshBasicMaterial;
  night4Notes: THREE.Mesh[];
  bruno: AnimatronicRig;
  luna: AnimatronicRig;
  ulises: AnimatronicRig;
  cuidador: AnimatronicRig;
  cameraPresets: Record<CameraId, CameraPreset>;
  officeBasePos: THREE.Vector3;
  spotAnchors: {
    bruno: Record<string, { pos: THREE.Vector3; rotY: number; scale?: number }>;
    luna: Record<string, { pos: THREE.Vector3; rotY: number; scale?: number }>;
    ulises: Record<string, { pos: THREE.Vector3; rotY: number; scale?: number }>;
    cuidador: Record<string, { pos: THREE.Vector3; rotY: number; scale?: number }>;
  };
}

function makeRoomBox(
  scene: THREE.Scene,
  cx: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  floorMat: THREE.Material,
  wallMat: THREE.Material,
  ceilMat: THREE.Material
) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, h, cz);
  scene.add(ceil);

  // Paredes (back, front, left, right)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
  back.position.set(cx, h / 2, cz - d / 2);
  scene.add(back);

  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
  front.rotation.y = Math.PI;
  front.position.set(cx, h / 2, cz + d / 2);
  scene.add(front);

  const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(cx - w / 2, h / 2, cz);
  scene.add(left);

  const right = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(cx + w / 2, h / 2, cz);
  scene.add(right);
}

export function buildShelterWorld(
  scene: THREE.Scene,
  tex: ProceduralTextureSet
): ShelterWorld {
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.floorTile,
    roughness: 0.78,
    metalness: 0.08,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.wallPeeling,
    roughness: 0.9,
    metalness: 0.05,
  });
  const ceilMat = new THREE.MeshStandardMaterial({
    color: 0x181819,
    roughness: 0.95,
    metalness: 0.04,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    map: tex.rustMetal,
    roughness: 0.48,
    metalness: 0.76,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x202326,
    roughness: 0.42,
    metalness: 0.82,
  });
  const deskMat = new THREE.MeshStandardMaterial({
    map: tex.deskWood,
    roughness: 0.68,
    metalness: 0.08,
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    map: tex.stageCurtain,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const emergencyRedLights: THREE.PointLight[] = [];
  const emergencyGreenLights: THREE.PointLight[] = [];
  const night4Notes: THREE.Mesh[] = [];

  // =====================================================================
  // 1. LA OFICINA DEL VIGILANTE (en origen 0, 0, 0)
  // =====================================================================
  const officeFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.8), floorMat);
  officeFloor.rotation.x = -Math.PI / 2;
  officeFloor.receiveShadow = true;
  scene.add(officeFloor);

  const officeCeil = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.8), ceilMat);
  officeCeil.rotation.x = Math.PI / 2;
  officeCeil.position.y = 3.2;
  scene.add(officeCeil);

  // Pared frontal con ventana grande para vigilar a Ulises
  const frontWallBottom = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.18), wallMat);
  frontWallBottom.position.set(0, 0.575, -2.35);
  scene.add(frontWallBottom);
  const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.72, 0.18), wallMat);
  frontWallTop.position.set(0, 2.84, -2.35);
  scene.add(frontWallTop);
  const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.18), wallMat);
  frontWallL.position.set(-2.05, 1.82, -2.35);
  scene.add(frontWallL);
  const frontWallR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.18), wallMat);
  frontWallR.position.set(2.05, 1.82, -2.35);
  scene.add(frontWallR);

  // Marco y vidrio sutil de la ventana
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.35),
    new THREE.MeshStandardMaterial({
      color: 0x3b4d54,
      transparent: true,
      opacity: 0.16,
      roughness: 0.15,
      metalness: 0.5,
      depthWrite: false,
    })
  );
  winGlass.position.set(0, 1.82, -2.34);
  scene.add(winGlass);

  // Alcoba oscura detrás de la ventana (donde se asoma Ulises)
  const alcoveBack = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0d0f11, roughness: 0.96 })
  );
  alcoveBack.position.set(0, 1.6, -4.4);
  scene.add(alcoveBack);
  const alcoveFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), floorMat);
  alcoveFloor.rotation.x = -Math.PI / 2;
  alcoveFloor.position.set(0, 0, -3.35);
  scene.add(alcoveFloor);

  // Paredes laterales con aberturas para puertas izquierda y derecha
  const makeSideWall = (x: number) => {
    const segFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 1.3), wallMat);
    segFront.position.set(x, 1.6, -1.7);
    scene.add(segFront);
    const segBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 1.7), wallMat);
    segBack.position.set(x, 1.6, 1.55);
    scene.add(segBack);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 1.75), wallMat);
    lintel.position.set(x, 2.84, -0.2);
    scene.add(lintel);
  };
  makeSideWall(-2.75);
  makeSideWall(2.75);

  // Pared trasera de la oficina
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 0.18), wallMat);
  backWall.position.set(0, 1.6, 2.35);
  scene.add(backWall);

  // Puertas metálicas corredizas (abiertas arriba en y=2.55, cerradas en y=1.24)
  const leftDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 1.68), metalMat);
  leftDoorMesh.position.set(-2.72, 3.35, -0.2);
  scene.add(leftDoorMesh);

  const rightDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 1.68), metalMat);
  rightDoorMesh.position.set(2.72, 3.35, -0.2);
  scene.add(rightDoorMesh);

  // Marcos de puerta y alcobas exteriores izquierda/derecha
  const makeOuterHallStub = (sign: number) => {
    const stubFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.4), floorMat);
    stubFloor.rotation.x = -Math.PI / 2;
    stubFloor.position.set(sign * 4.35, 0, -0.2);
    scene.add(stubFloor);
    const stubBack = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), wallMat);
    stubBack.position.set(sign * 4.35, 1.6, -1.85);
    scene.add(stubBack);
    const stubSide = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), wallMat);
    stubSide.rotation.y = sign < 0 ? Math.PI / 2 : -Math.PI / 2;
    stubSide.position.set(sign * 5.9, 1.6, -0.2);
    scene.add(stubSide);
  };
  makeOuterHallStub(-1);
  makeOuterHallStub(1);

  // Ducto de ventilación en el techo + compuerta deslizable
  const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 1.1), darkMetalMat);
  ventFrame.position.set(0, 3.08, -1.05);
  scene.add(ventFrame);
  const ventVoid = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.88),
    new THREE.MeshBasicMaterial({ color: 0x020303 })
  );
  ventVoid.rotation.x = Math.PI / 2;
  ventVoid.position.set(0, 2.94, -1.05);
  scene.add(ventVoid);
  const ventHatchMesh = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.92), metalMat);
  ventHatchMesh.position.set(0, 2.96, -2.02); // Abierta = deslizada hacia el frente
  scene.add(ventHatchMesh);

  // Póster retro en la pared izquierda
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 1.02),
    new THREE.MeshStandardMaterial({ map: tex.poster1993, roughness: 0.85 })
  );
  poster.position.set(-2.05, 1.85, -2.24);
  scene.add(poster);

  // Escritorio de seguridad
  const deskGroup = new THREE.Group();
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 1.05), deskMat);
  deskTop.position.set(0, 0.88, -1.68);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);
  [-1.25, 1.25].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.9), darkMetalMat);
    leg.position.set(lx, 0.44, -1.68);
    deskGroup.add(leg);
  });
  scene.add(deskGroup);

  // Monitor CRT en el escritorio
  const crtBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.48), darkMetalMat);
  crtBody.position.set(-0.78, 1.19, -1.62);
  crtBody.rotation.y = 0.28;
  scene.add(crtBody);
  const monitorScreenMat = new THREE.MeshBasicMaterial({ color: 0x163822 });
  const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.38), monitorScreenMat);
  crtScreen.position.set(-0.71, 1.2, -1.37);
  crtScreen.rotation.y = 0.28;
  scene.add(crtScreen);

  // Ventilador giratorio de escritorio
  const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 12), darkMetalMat);
  fanBase.position.set(0.05, 0.97, -1.52);
  scene.add(fanBase);
  const fanStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.28, 8), darkMetalMat);
  fanStem.position.set(0.05, 1.12, -1.52);
  scene.add(fanStem);
  const officeFanHead = new THREE.Group();
  officeFanHead.position.set(0.05, 1.28, -1.52);
  const fanMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), darkMetalMat);
  fanMotor.rotation.x = Math.PI / 2;
  officeFanHead.add(fanMotor);
  const fanCage = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.015, 6, 16),
    metalMat
  );
  fanCage.position.z = 0.09;
  officeFanHead.add(fanCage);
  const officeFanBlades = new THREE.Group();
  officeFanBlades.position.z = 0.1;
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.012), metalMat);
    const angle = (i * Math.PI) / 2;
    blade.position.set(Math.cos(angle) * 0.1, Math.sin(angle) * 0.1, 0);
    blade.rotation.z = angle + 0.35;
    officeFanBlades.add(blade);
  }
  officeFanHead.add(officeFanBlades);
  scene.add(officeFanHead);

  // Teléfono antiguo sobre el escritorio
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.84, 0.95, -1.54);
  phoneGroup.rotation.y = -0.32;
  const phBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.1, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x3a201c, roughness: 0.55 })
  );
  phoneGroup.add(phBase);
  const phHandset = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.32, 8),
    new THREE.MeshStandardMaterial({ color: 0x4d2a24, roughness: 0.45 })
  );
  phHandset.rotation.z = Math.PI / 2;
  phHandset.position.set(0, 0.08, -0.02);
  phoneGroup.add(phHandset);
  const phDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0xc2b8a3, roughness: 0.4 })
  );
  phDial.rotation.x = 0.3;
  phDial.position.set(0, 0.06, 0.05);
  phoneGroup.add(phDial);
  scene.add(phoneGroup);

  // Luces de la oficina y puertas
  const officeCeilingLight = new THREE.PointLight(0xd9e0c8, 4.2, 9.5, 1.5);
  officeCeilingLight.position.set(0, 2.85, -0.3);
  officeCeilingLight.castShadow = true;
  scene.add(officeCeilingLight);

  const leftLight = new THREE.PointLight(0xffcf88, 0, 7.5, 1.4);
  leftLight.position.set(-3.45, 2.1, -0.2);
  scene.add(leftLight);

  const rightLight = new THREE.PointLight(0xffcf88, 0, 7.5, 1.4);
  rightLight.position.set(3.45, 2.1, -0.2);
  scene.add(rightLight);

  const windowLight = new THREE.PointLight(0xaad4d8, 0, 6.2, 1.5);
  windowLight.position.set(0, 2.0, -3.15);
  scene.add(windowLight);

  // =====================================================================
  // 2. SALAS DE LAS 8 CÁMARAS (espaciadas para evitar cruces visuales)
  // =====================================================================

  // CAM 01: Escenario principal (x=0, z=-30)
  makeRoomBox(scene, 0, -30, 10, 4.5, 8, floorMat, wallMat, ceilMat);
  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.55, 3.6), deskMat);
  stageDeck.position.set(0, 0.275, -32.2);
  scene.add(stageDeck);
  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), curtainMat);
  curtainL.position.set(-3.8, 2.2, -33.7);
  scene.add(curtainL);
  const curtainR = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), curtainMat);
  curtainR.position.set(3.8, 2.2, -33.7);
  scene.add(curtainR);
  const stageBackCurtain = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.2), curtainMat);
  stageBackCurtain.position.set(0, 2.1, -33.9);
  scene.add(stageBackCurtain);
  const stageSpot = new THREE.PointLight(0xff8e5a, 7.5, 14, 1.4);
  stageSpot.position.set(0, 3.9, -29.8);
  scene.add(stageSpot);
  const stageRed = new THREE.PointLight(0xff2a2a, 2.6, 10, 1.5);
  stageRed.position.set(-3.2, 3.4, -31.0);
  scene.add(stageRed);
  emergencyRedLights.push(stageRed);

  // CAM 02: Comedor (x=28, z=-30)
  makeRoomBox(scene, 28, -30, 10, 4.2, 10, floorMat, wallMat, ceilMat);
  for (let i = -1; i <= 1; i++) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.2), deskMat);
    tbl.position.set(28 + i * 2.8, 0.85, -30 + (i % 2) * 1.4);
    scene.add(tbl);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 0.85, 8), darkMetalMat);
    base.position.set(28 + i * 2.8, 0.425, -30 + (i % 2) * 1.4);
    scene.add(base);
    // Silla caída
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.45), metalMat);
    chair.position.set(28 + i * 2.8 + 0.5, 0.3, -28.8 + (i % 2) * 1.2);
    if (i === 0) chair.rotation.z = 1.2;
    scene.add(chair);
  }
  const diningLight = new THREE.PointLight(0x88ff9e, 5.2, 13, 1.4);
  diningLight.position.set(28, 3.5, -29.5);
  scene.add(diningLight);
  emergencyGreenLights.push(diningLight);

  // CAM 04: Pasillo izquierdo (x=-28, z=-30)
  makeRoomBox(scene, -28, -30, 4.4, 3.8, 12, floorMat, wallMat, ceilMat);
  const leftHallLight = new THREE.PointLight(0xff3030, 5.8, 12, 1.4);
  leftHallLight.position.set(-28, 3.1, -29.5);
  scene.add(leftHallLight);
  emergencyRedLights.push(leftHallLight);
  const noteL = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.9),
    new THREE.MeshBasicMaterial({ map: tex.noteLeft })
  );
  noteL.position.set(-28, 1.85, -35.85);
  noteL.visible = false;
  scene.add(noteL);
  night4Notes.push(noteL);

  // CAM 05: Pasillo derecho (x=-28, z=0)
  makeRoomBox(scene, -28, 0, 4.4, 3.8, 12, floorMat, wallMat, ceilMat);
  const rightHallLight = new THREE.PointLight(0x4dff79, 5.0, 12, 1.4);
  rightHallLight.position.set(-28, 3.1, -1.0);
  scene.add(rightHallLight);
  emergencyGreenLights.push(rightHallLight);
  const noteR = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.9),
    new THREE.MeshBasicMaterial({ map: tex.noteRight })
  );
  noteR.position.set(-28, 1.85, -5.85);
  noteR.visible = false;
  scene.add(noteR);
  night4Notes.push(noteR);

  // CAM 06: Sala de cuentos (x=28, z=0) — Luna & El Cuidador
  makeRoomBox(scene, 28, 0, 8.5, 4.0, 8.5, floorMat, wallMat, ceilMat);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.6), deskMat);
  shelf.position.set(28, 1.2, -3.7);
  scene.add(shelf);
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 18),
    new THREE.MeshStandardMaterial({ color: 0x3b1f27, roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(28, 0.02, -0.4);
  scene.add(rug);
  const storyLight = new THREE.PointLight(0xff4a3d, 5.0, 12, 1.4);
  storyLight.position.set(28, 3.2, 0.6);
  scene.add(storyLight);
  emergencyRedLights.push(storyLight);

  // CAM 07: Cuarto de servicio (x=28, z=28)
  makeRoomBox(scene, 28, 28, 7.5, 3.8, 7.5, floorMat, wallMat, ceilMat);
  const breaker = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.3), metalMat);
  breaker.position.set(25.2, 1.6, 25.0);
  scene.add(breaker);
  const servShelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.7), metalMat);
  servShelf.position.set(29.8, 1.0, 25.0);
  scene.add(servShelf);
  const noteS = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.9),
    new THREE.MeshBasicMaterial({ map: tex.noteService })
  );
  noteS.position.set(28, 2.0, 24.38);
  noteS.visible = false;
  scene.add(noteS);
  night4Notes.push(noteS);
  const servLight = new THREE.PointLight(0xffaa66, 4.8, 11, 1.5);
  servLight.position.set(28, 3.2, 28);
  scene.add(servLight);

  // CAM 08: Refugio de animales — jaulas vacías (x=-28, z=28)
  makeRoomBox(scene, -28, 28, 10, 4.0, 9, floorMat, wallMat, ceilMat);
  const cageMat = new THREE.MeshStandardMaterial({
    map: tex.cageBars,
    transparent: true,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.72,
  });
  for (let i = -1; i <= 1; i++) {
    const cx = -28 + i * 2.7;
    const cageFront = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.1), cageMat);
    cageFront.position.set(cx, 1.05, 25.4);
    cageFront.rotation.y = i === 0 ? 0.55 : 0; // Puerta de jaula entreabierta
    scene.add(cageFront);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.08, 10), metalMat);
    bowl.position.set(cx, 0.04, 24.6);
    scene.add(bowl);
  }
  const shelterLight = new THREE.PointLight(0x9bc4b5, 5.2, 13, 1.4);
  shelterLight.position.set(-28, 3.4, 28.5);
  scene.add(shelterLight);
  emergencyGreenLights.push(shelterLight);

  // =====================================================================
  // 3. ANIMATRÓNICOS
  // =====================================================================
  const bruno = buildBrunoModel(tex);
  const luna = buildLunaModel(tex);
  const ulises = buildUlisesModel(tex);
  const cuidador = buildCuidadorModel(tex);
  scene.add(bruno.group, luna.group, ulises.group, cuidador.group);

  const cameraPresets: Record<CameraId, CameraPreset> = {
    cam1: {
      pos: new THREE.Vector3(0, 2.4, -26.5),
      look: new THREE.Vector3(0, 1.65, -32.2),
    },
    cam2: {
      pos: new THREE.Vector3(28, 2.5, -25.4),
      look: new THREE.Vector3(28, 1.15, -31.5),
    },
    cam3: {
      pos: new THREE.Vector3(0, 2.4, -26.5), // Solo audio
      look: new THREE.Vector3(0, 1.65, -32.2),
    },
    cam4: {
      pos: new THREE.Vector3(-28, 2.15, -24.5),
      look: new THREE.Vector3(-28, 1.35, -33.5),
    },
    cam5: {
      pos: new THREE.Vector3(-28, 2.15, 5.5),
      look: new THREE.Vector3(-28, 1.35, -3.5),
    },
    cam6: {
      pos: new THREE.Vector3(28, 2.2, 3.6),
      look: new THREE.Vector3(28, 1.4, -2.5),
    },
    cam7: {
      pos: new THREE.Vector3(28, 2.2, 31.2),
      look: new THREE.Vector3(28, 1.3, 25.0),
    },
    cam8: {
      pos: new THREE.Vector3(-28, 2.2, 31.6),
      look: new THREE.Vector3(-28, 1.25, 25.0),
    },
  };

  const spotAnchors = {
    bruno: {
      cam1: { pos: new THREE.Vector3(0, 0.55, -31.9), rotY: 0 },
      cam2: { pos: new THREE.Vector3(26.2, 0, -30.5), rotY: 0.4 },
      cam3: { pos: new THREE.Vector3(0, -40, 0), rotY: 0 },
      cam4: { pos: new THREE.Vector3(-28, 0, -29.8), rotY: 0.1 },
      door_left: { pos: new THREE.Vector3(-3.65, 0, -0.2), rotY: Math.PI / 2 },
      office: { pos: new THREE.Vector3(0, 0, -1.0), rotY: 0 },
    },
    luna: {
      cam1: { pos: new THREE.Vector3(-2.1, 0.55, -32.2), rotY: 0.2 },
      cam6: { pos: new THREE.Vector3(27.8, 0, -1.2), rotY: 0.15 },
      cam2: { pos: new THREE.Vector3(29.8, 0, -29.4), rotY: -0.4 },
      cam5: { pos: new THREE.Vector3(-28, 0, -1.6), rotY: 0.05 },
      vent: { pos: new THREE.Vector3(0, 2.1, -1.1), rotY: 0, scale: 0.72 },
      office: { pos: new THREE.Vector3(0, 0, -0.9), rotY: 0 },
    },
    ulises: {
      cam1: { pos: new THREE.Vector3(2.1, 0.55, -32.2), rotY: -0.22 },
      cam8: { pos: new THREE.Vector3(-28, 0, 26.8), rotY: 0.1 },
      cam5: { pos: new THREE.Vector3(-28.4, 0, -2.5), rotY: 0.15 },
      window: { pos: new THREE.Vector3(0, -0.22, -3.15), rotY: 0, scale: 1.05 },
      office: { pos: new THREE.Vector3(0, 0, -0.9), rotY: 0 },
    },
    cuidador: {
      hidden: { pos: new THREE.Vector3(0, -40, 0), rotY: 0 },
      cam4: { pos: new THREE.Vector3(-28, 0, -34.2), rotY: 0 },
      cam6: { pos: new THREE.Vector3(28.2, 0, -2.2), rotY: 0.08 },
    },
  };

  return {
    officeFanBlades,
    officeFanHead,
    leftDoorMesh,
    rightDoorMesh,
    ventHatchMesh,
    leftLight,
    rightLight,
    officeCeilingLight,
    windowLight,
    emergencyRedLights,
    emergencyGreenLights,
    phoneGroup,
    monitorScreenMat,
    night4Notes,
    bruno,
    luna,
    ulises,
    cuidador,
    cameraPresets,
    officeBasePos: new THREE.Vector3(0, 1.56, 1.35),
    spotAnchors,
  };
}
