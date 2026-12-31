import * as THREE from 'three';

export interface ProceduralTextureSet {
  floorTile: THREE.CanvasTexture;
  wallPeeling: THREE.CanvasTexture;
  stageCurtain: THREE.CanvasTexture;
  rustMetal: THREE.CanvasTexture;
  brunoFur: THREE.CanvasTexture;
  lunaFur: THREE.CanvasTexture;
  ulisesFeathers: THREE.CanvasTexture;
  cuidadorPatch: THREE.CanvasTexture;
  deskWood: THREE.CanvasTexture;
  poster1993: THREE.CanvasTexture;
  noteLeft: THREE.CanvasTexture;
  noteRight: THREE.CanvasTexture;
  noteService: THREE.CanvasTexture;
  cageBars: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w = 256, h = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function addGrime(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 450, alpha = 0.22) {
  for (let i = 0; i < amount; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 5;
    ctx.fillStyle = `rgba(12, 10, 8, ${Math.random() * alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Piso ajedrezado sucio de 1994
  const [floorC, fCtx] = makeCanvas(256, 256);
  const sq = 64;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const dark = (x + y) % 2 === 0;
      fCtx.fillStyle = dark ? '#1a1a1c' : '#585249';
      fCtx.fillRect(x * sq, y * sq, sq, sq);
      fCtx.strokeStyle = 'rgba(0,0,0,0.45)';
      fCtx.lineWidth = 2;
      fCtx.strokeRect(x * sq, y * sq, sq, sq);
    }
  }
  addGrime(fCtx, 256, 256, 650, 0.25);
  const floorTile = track(finalizeTexture(floorC, aniso, 5, 5));

  // 2. Pared descascarada verde/gris institucional
  const [wallC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#2d312e';
  wCtx.fillRect(0, 0, 256, 256);
  wCtx.fillStyle = '#201e1c';
  wCtx.fillRect(0, 155, 256, 101);
  // Franja decorativa gastada de los 90
  wCtx.fillStyle = '#4e2524';
  wCtx.fillRect(0, 146, 256, 10);
  wCtx.fillStyle = '#3c4c40';
  wCtx.fillRect(0, 138, 256, 8);
  // Manchas de humedad
  for (let i = 0; i < 16; i++) {
    const x = Math.random() * 256;
    wCtx.fillStyle = 'rgba(10,12,8,0.28)';
    wCtx.fillRect(x, 0, 4 + Math.random() * 14, 40 + Math.random() * 120);
  }
  addGrime(wCtx, 256, 256, 700, 0.22);
  const wallPeeling = track(finalizeTexture(wallC, aniso, 2, 1));

  // 3. Cortina roja gastada del escenario
  const [curtC, cCtx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin((x / 256) * Math.PI * 12) * 0.5 + 0.5;
    const r = Math.floor(42 + wave * 64);
    const g = Math.floor(10 + wave * 12);
    const b = Math.floor(12 + wave * 14);
    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(x, 0, 2, 256);
  }
  addGrime(cCtx, 256, 256, 400, 0.2);
  const stageCurtain = track(finalizeTexture(curtC, aniso, 2, 1));

  // 4. Metal oxidado para puertas y ducto
  const [metalC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#2d3033';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    mCtx.fillStyle = '#212427';
    mCtx.fillRect(0, y, 256, 6);
    mCtx.fillStyle = '#3b3f44';
    mCtx.fillRect(0, y + 6, 256, 3);
  }
  // Óxido
  for (let i = 0; i < 180; i++) {
    mCtx.fillStyle = `rgba(98, 42, 18, ${0.15 + Math.random() * 0.25})`;
    mCtx.beginPath();
    mCtx.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 10, 0, Math.PI * 2);
    mCtx.fill();
  }
  addGrime(mCtx, 256, 256, 350, 0.18);
  const rustMetal = track(finalizeTexture(metalC, aniso, 1, 1));

  // 5. Pelaje gastado de Bruno (perro marrón)
  const [brC, brCtx] = makeCanvas(128, 128);
  brCtx.fillStyle = '#4e331f';
  brCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    brCtx.fillStyle = i % 3 === 0 ? '#66432a' : i % 3 === 1 ? '#362213' : '#26170b';
    brCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 5 + Math.random() * 6);
  }
  addGrime(brCtx, 128, 128, 220, 0.22);
  const brunoFur = track(finalizeTexture(brC, aniso));

  // 6. Pelaje negro de Luna (gata sombra)
  const [luC, luCtx] = makeCanvas(128, 128);
  luCtx.fillStyle = '#111216';
  luCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    luCtx.fillStyle = i % 2 === 0 ? '#1b1d24' : '#09090c';
    luCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 6);
  }
  const lunaFur = track(finalizeTexture(luC, aniso));

  // 7. Plumas grises de Ulises (búho)
  const [ulC, ulCtx] = makeCanvas(128, 128);
  ulCtx.fillStyle = '#4d5054';
  ulCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 12) {
    for (let x = 0; x < 128; x += 16) {
      ulCtx.strokeStyle = y % 24 === 0 ? '#666a70' : '#313438';
      ulCtx.lineWidth = 2;
      ulCtx.beginPath();
      ulCtx.arc(x + ((y / 12) % 2) * 8, y, 7, 0, Math.PI);
      ulCtx.stroke();
    }
  }
  addGrime(ulCtx, 128, 128, 180, 0.2);
  const ulisesFeathers = track(finalizeTexture(ulC, aniso));

  // 8. Retazos del Cuidador (mezcla de los tres trajes)
  const [cuC, cuCtx] = makeCanvas(128, 128);
  cuCtx.fillStyle = '#161311';
  cuCtx.fillRect(0, 0, 128, 128);
  const patches = ['#4e331f', '#14161b', '#4d5054', '#2e1a14'];
  for (let i = 0; i < 20; i++) {
    cuCtx.fillStyle = patches[i % patches.length];
    const x = Math.random() * 100;
    const y = Math.random() * 100;
    cuCtx.fillRect(x, y, 22 + Math.random() * 24, 18 + Math.random() * 24);
    cuCtx.strokeStyle = '#090707';
    cuCtx.lineWidth = 1.5;
    cuCtx.strokeRect(x, y, 22, 18);
  }
  const cuidadorPatch = track(finalizeTexture(cuC, aniso));

  // 9. Madera del escritorio de la oficina
  const [dC, dCtx] = makeCanvas(256, 128);
  dCtx.fillStyle = '#33261d';
  dCtx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 3) {
    dCtx.fillStyle = `rgba(20,12,8,${Math.random() * 0.25})`;
    dCtx.fillRect(0, y, 256, 1.5);
  }
  // Marca de taza de café vieja
  dCtx.strokeStyle = 'rgba(18,10,6,0.55)';
  dCtx.lineWidth = 3;
  dCtx.beginPath();
  dCtx.arc(190, 56, 16, 0, Math.PI * 2);
  dCtx.stroke();
  const deskWood = track(finalizeTexture(dC, aniso));

  // 10. Póster retro "Patitas Felices 1993"
  const [pC, pCtx] = makeCanvas(256, 320);
  pCtx.fillStyle = '#251e19';
  pCtx.fillRect(0, 0, 256, 320);
  pCtx.strokeStyle = '#7c2d23';
  pCtx.lineWidth = 8;
  pCtx.strokeRect(10, 10, 236, 300);
  pCtx.fillStyle = '#d6c3a5';
  pCtx.font = 'bold 28px serif';
  pCtx.textAlign = 'center';
  pCtx.fillText('PATITAS', 128, 62);
  pCtx.fillText('FELICES', 128, 94);
  pCtx.fillStyle = '#8b2f26';
  pCtx.font = 'bold 18px monospace';
  pCtx.fillText('REFUGIO 1993', 128, 126);
  // Siluetas de los tres personajes
  pCtx.fillStyle = '#0e0c0c';
  pCtx.beginPath();
  pCtx.arc(128, 205, 34, 0, Math.PI * 2); // Bruno
  pCtx.fill();
  pCtx.beginPath();
  pCtx.arc(70, 218, 24, 0, Math.PI * 2); // Luna
  pCtx.fill();
  pCtx.beginPath();
  pCtx.arc(186, 214, 26, 0, Math.PI * 2); // Ulises
  pCtx.fill();
  pCtx.fillStyle = '#84cc16';
  pCtx.fillRect(62, 212, 4, 4);
  pCtx.fillRect(74, 212, 4, 4);
  pCtx.fillStyle = '#facc15';
  pCtx.fillRect(177, 208, 5, 5);
  pCtx.fillRect(189, 208, 5, 5);
  pCtx.fillStyle = '#b45309';
  pCtx.fillRect(116, 198, 6, 6);
  pCtx.fillStyle = '#a1988a';
  pCtx.font = '14px monospace';
  pCtx.fillText('¡REAPERTURA!', 128, 286);
  addGrime(pCtx, 256, 320, 320, 0.25);
  const poster1993 = track(finalizeTexture(pC, aniso));

  // 11. Notas en las paredes (Noche 4+)
  const makeNote = (text: string) => {
    const [nc, nctx] = makeCanvas(256, 128);
    nctx.fillStyle = 'rgba(22, 18, 16, 0.92)';
    nctx.fillRect(0, 0, 256, 128);
    nctx.strokeStyle = '#571b1b';
    nctx.lineWidth = 4;
    nctx.strokeRect(4, 4, 248, 120);
    nctx.fillStyle = '#b91c1c';
    nctx.font = 'bold 26px monospace';
    nctx.textAlign = 'center';
    const words = text.split(' ');
    const mid = Math.ceil(words.length / 2);
    nctx.fillText(words.slice(0, mid).join(' '), 128, 52);
    nctx.fillText(words.slice(mid).join(' '), 128, 92);
    addGrime(nctx, 256, 128, 120, 0.25);
    return track(finalizeTexture(nc, aniso));
  };

  const noteLeft = makeNote('Ellos nunca se fueron.');
  const noteRight = makeNote('No eran animales.');
  const noteService = makeNote('Fueron niños.');

  // 12. Rejas oxidadas del refugio (CAM 08)
  const [cgC, cgCtx] = makeCanvas(256, 256);
  cgCtx.clearRect(0, 0, 256, 256);
  cgCtx.fillStyle = '#333638';
  for (let x = 12; x < 256; x += 28) {
    cgCtx.fillRect(x, 0, 6, 256);
  }
  cgCtx.fillRect(0, 20, 256, 8);
  cgCtx.fillRect(0, 124, 256, 6);
  cgCtx.fillRect(0, 232, 256, 10);
  const cageBars = track(finalizeTexture(cgC, aniso, 1, 1));

  return {
    floorTile,
    wallPeeling,
    stageCurtain,
    rustMetal,
    brunoFur,
    lunaFur,
    ulisesFeathers,
    cuidadorPatch,
    deskWood,
    poster1993,
    noteLeft,
    noteRight,
    noteService,
    cageBars,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
