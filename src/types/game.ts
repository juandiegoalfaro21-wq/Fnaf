export type GamePhase =
  | 'title'
  | 'night_intro'
  | 'playing'
  | 'paused'
  | 'jumpscare'
  | 'frozen'
  | 'game_over'
  | 'victory_6am'
  | 'minigame'
  | 'ending_scene'
  | 'credits'
  | 'post_credits_scare';

export type AnimatronicId = 'bruno' | 'luna' | 'ulises' | 'cuidador';

export type CameraId =
  | 'cam1'
  | 'cam2'
  | 'cam3'
  | 'cam4'
  | 'cam5'
  | 'cam6'
  | 'cam7'
  | 'cam8';

export interface CameraDef {
  id: CameraId;
  code: string;
  name: string;
  shortName: string;
  audioOnly?: boolean;
  mapX: number; // % en el minimapa
  mapY: number;
  noteText?: string; // Nota que aparece en Noche 4+
}

export const CAMERAS: CameraDef[] = [
  {
    id: 'cam1',
    code: 'CAM 01',
    name: 'Escenario principal',
    shortName: 'ESCENARIO',
    mapX: 50,
    mapY: 13,
  },
  {
    id: 'cam2',
    code: 'CAM 02',
    name: 'Comedor',
    shortName: 'COMEDOR',
    mapX: 50,
    mapY: 36,
  },
  {
    id: 'cam3',
    code: 'CAM 03',
    name: 'Cocina (Solo audio)',
    shortName: 'COCINA',
    audioOnly: true,
    mapX: 83,
    mapY: 42,
  },
  {
    id: 'cam4',
    code: 'CAM 04',
    name: 'Pasillo izquierdo',
    shortName: 'PAS. IZQ',
    mapX: 28,
    mapY: 64,
    noteText: 'Ellos nunca se fueron.',
  },
  {
    id: 'cam5',
    code: 'CAM 05',
    name: 'Pasillo derecho',
    shortName: 'PAS. DER',
    mapX: 72,
    mapY: 64,
    noteText: 'No eran animales.',
  },
  {
    id: 'cam6',
    code: 'CAM 06',
    name: 'Sala de cuentos',
    shortName: 'CUENTOS',
    mapX: 17,
    mapY: 36,
  },
  {
    id: 'cam7',
    code: 'CAM 07',
    name: 'Cuarto de servicio',
    shortName: 'SERVICIO',
    mapX: 16,
    mapY: 82,
    noteText: 'Fueron niños.',
  },
  {
    id: 'cam8',
    code: 'CAM 08',
    name: 'Refugio de animales',
    shortName: 'REFUGIO',
    mapX: 84,
    mapY: 16,
  },
];

export interface NightDifficulty {
  bruno: number; // 0..20
  luna: number; // 0..20
  ulises: number; // 0..20
  cuidador: number; // 0..20
  batteryDrainMult: number;
  startBattery: number;
  blackoutChance: number;
  cameraFailRate: number;
}

export interface NightScript {
  night: number;
  title: string;
  subtitle: string;
  callLines: string[];
  isChildTape?: boolean;
  isCutWithScream?: boolean;
  difficulty: NightDifficulty;
}

export const NIGHT_SCRIPTS: Record<number, NightScript> = {
  1: {
    night: 1,
    title: 'Noche 1',
    subtitle: 'Bienvenido',
    callLines: [
      'Hola, hola. Bienvenido a tu primer día en Patitas Felices.',
      'Seguro que te preguntas qué hacer. Es fácil: mira las cámaras y no dejes que nadie entre.',
      'Los animales a veces se mueven un poquito de noche… es normal, ¿sabes? Sus motores se atascan.',
      'Pero no te preocupes por eso. Solo cierra las puertas. Buena suerte.',
    ],
    difficulty: {
      bruno: 5,
      luna: 0,
      ulises: 0,
      cuidador: 0,
      batteryDrainMult: 0.85,
      startBattery: 100,
      blackoutChance: 0,
      cameraFailRate: 0.015,
    },
  },
  2: {
    night: 2,
    title: 'Noche 2',
    subtitle: 'Algo se mueve',
    callLines: [
      'Eh… hola otra vez.',
      'Ya habrás notado que Luna se mueve más de lo normal.',
      'Bueno… no la pierdas de vista.',
      'Y si oyes un ronroneo, cierra el ducto. No preguntes por qué.',
    ],
    difficulty: {
      bruno: 8,
      luna: 7,
      ulises: 0,
      cuidador: 0,
      batteryDrainMult: 0.98,
      startBattery: 100,
      blackoutChance: 0,
      cameraFailRate: 0.03,
    },
  },
  3: {
    night: 3,
    title: 'Noche 3',
    subtitle: 'Los ojos en la ventana',
    callLines: [
      'Si estás oyendo esto… yo… no debí… dejar la ventana sin cubrir.',
      'Ulises… no mires sus ojos.',
      'Usa la luz solo cuando sea necesario.',
      'Estoy… estoy tratando de…',
    ],
    isCutWithScream: true,
    difficulty: {
      bruno: 11,
      luna: 10,
      ulises: 9,
      cuidador: 0,
      batteryDrainMult: 1.08,
      startBattery: 100,
      blackoutChance: 0.004,
      cameraFailRate: 0.055,
    },
  },
  4: {
    night: 4,
    title: 'Noche 4',
    subtitle: 'Lo que quedó del refugio',
    callLines: [
      '[Cinta encontrada: risas infantiles distorsionadas]',
      'Nota en pared — Pasillo izquierdo: “Ellos nunca se fueron.”',
      'Nota en pared — Cuarto de servicio: “Fueron niños.”',
      'Nota en pared — Pasillo derecho: “No eran animales.”',
    ],
    isChildTape: true,
    difficulty: {
      bruno: 14,
      luna: 13,
      ulises: 12,
      cuidador: 10,
      batteryDrainMult: 1.18,
      startBattery: 100,
      blackoutChance: 0.008,
      cameraFailRate: 0.075,
    },
  },
  5: {
    night: 5,
    title: 'Noche 5',
    subtitle: 'Última guardia',
    callLines: [
      'Si llegaste hasta aquí… escucha.',
      'Este lugar no era un refugio para animales. Era un refugio para niños que nadie reclamó.',
      'Y la compañía… los guardó dentro de los trajes.',
      'Ellos solo quieren salir. Pero si los dejas salir… ya no podrás irte tú.',
    ],
    difficulty: {
      bruno: 16,
      luna: 16,
      ulises: 15,
      cuidador: 14,
      batteryDrainMult: 1.32,
      startBattery: 100,
      blackoutChance: 0.014,
      cameraFailRate: 0.095,
    },
  },
  6: {
    night: 6,
    title: 'Noche Extra',
    subtitle: '20 / 20 / 20 / 20',
    callLines: [
      'Todos los sistemas fallan. La batería está dañada.',
      'No hay grabaciones. Solo ellos.',
    ],
    difficulty: {
      bruno: 20,
      luna: 20,
      ulises: 20,
      cuidador: 20,
      batteryDrainMult: 1.45,
      startBattery: 82,
      blackoutChance: 0.02,
      cameraFailRate: 0.12,
    },
  },
};

export interface CustomDifficulty {
  bruno: number;
  luna: number;
  ulises: number;
  cuidador: number;
}

export type AchievementId =
  | 'sin_luces'
  | 'sin_camaras'
  | 'ojos_ulises'
  | 'superviviente_5'
  | 'noche_extra'
  | 'cuidador_visto';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'sin_luces',
    title: 'Sobrevive sin usar luces',
    desc: 'Termina una noche entera sin encender las luces de la oficina.',
  },
  {
    id: 'sin_camaras',
    title: 'Noche sin cámaras',
    desc: 'Sobrevive hasta las 6:00 AM sin abrir el monitor ni una vez.',
  },
  {
    id: 'ojos_ulises',
    title: 'Mira a Ulises a los ojos',
    desc: 'Baja el monitor mientras Ulises te observa desde la ventana.',
  },
  {
    id: 'superviviente_5',
    title: 'Última guardia',
    desc: 'Sobrevive la Noche 5 y descubre la verdad del refugio.',
  },
  {
    id: 'noche_extra',
    title: 'Pesadilla 20/20',
    desc: 'Completa la Noche Extra con todos al nivel máximo.',
  },
  {
    id: 'cuidador_visto',
    title: 'El Cuidador',
    desc: 'Encuentra sus ojos blancos en la Cámara 6.',
  },
];

export interface GameOptions {
  volume: number; // 0..1
  muted: boolean;
  vhsGrain: number; // 0..1
  lowResMode: boolean;
  showSubtitles: boolean;
}

export interface SaveData {
  unlockedNight: number; // 1..5
  currentNight: number; // 1..5
  extraNightUnlocked: boolean;
  completedGame: boolean;
  achievements: AchievementId[];
  options: GameOptions;
}

export interface AudioCue {
  id: number;
  text: string;
  source: AnimatronicId | 'ambiente' | 'cocina';
  timestamp: number;
}

export interface AnimatronicLocations {
  bruno: 'cam1' | 'cam2' | 'cam3' | 'cam4' | 'door_left' | 'office';
  luna: 'cam1' | 'cam6' | 'cam2' | 'cam5' | 'vent' | 'office';
  ulises: 'cam1' | 'cam8' | 'cam5' | 'window' | 'office';
  cuidador: 'hidden' | 'cam4' | 'cam6';
}

export interface HUDState {
  phase: GamePhase;
  night: number;
  nightTitle: string;
  nightSubtitle: string;
  isCustomNight: boolean;
  hour: number; // 0 = 12 AM, 1..5 = 1..5 AM, 6 = 6 AM
  hourProgress: number; // 0..1
  battery: number; // 0..100
  usageBars: number; // 1..5
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  ventClosed: boolean;
  leftLightOn: boolean;
  rightLightOn: boolean;
  leftLightBurned: boolean;
  rightLightBurned: boolean;
  leftLightHeat: number; // 0..100
  rightLightHeat: number; // 0..100
  monitorOpen: boolean;
  activeCamera: CameraId;
  cameraFailed: Record<CameraId, boolean>;
  cameraRebootProgress: number; // 0..1
  blackout: boolean;
  powerOut: boolean;
  ulisesWindowActive: boolean;
  ulisesBlackout: boolean;
  brunoAtDoor: boolean;
  lunaAtVent: boolean;
  cuidadorInCam6: boolean;
  cuidadorInHall: boolean;
  cuidadorStareProgress: number; // 0..1
  locations: AnimatronicLocations;
  kitchenNoiseLevel: number; // 0..1
  phoneRinging: boolean;
  phoneActive: boolean;
  phoneLineIndex: number;
  phoneLines: string[];
  jumpscareBy: AnimatronicId | null;
  activeCue: AudioCue | null;
  lookAngle: number; // -1..1
  usedLightsThisNight: boolean;
  usedCamerasThisNight: boolean;
  noteWhisper: string | null;
}
