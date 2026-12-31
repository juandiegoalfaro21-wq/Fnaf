import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AchievementId,
  AnimatronicId,
  AnimatronicLocations,
  AudioCue,
  CAMERAS,
  CameraId,
  CustomDifficulty,
  GameOptions,
  GamePhase,
  HUDState,
  NIGHT_SCRIPTS,
  NightDifficulty,
} from '../types/game';
import { HorrorAudioEngine } from './audio';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { buildShelterWorld, ShelterWorld } from './world';

const HOUR_DURATION_SEC = 34; // ~3m24s por noche (rápido, tenso y rejugable)
const JUMPSCARE_DURATION_SEC = 1.15;

// Helpers reutilizables para evitar GC dentro del render loop
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.5, -2.5);

export interface EngineCallbacks {
  onHudUpdate: (hud: HUDState) => void;
  onUnlockAchievement: (id: AchievementId) => void;
  onNightComplete: (night: number, isCustom: boolean) => void;
  onContextLost?: () => void;
}

export class ShelterGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private world: ShelterWorld;
  private audio: HorrorAudioEngine;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  // Estado del juego
  private phase: GamePhase = 'title';
  private night = 1;
  private isCustomNight = false;
  private difficulty: NightDifficulty = NIGHT_SCRIPTS[1].difficulty;
  private options: GameOptions = {
    volume: 0.72,
    muted: false,
    vhsGrain: 0.55,
    lowResMode: false,
    showSubtitles: true,
  };

  private hour = 0;
  private hourTimer = 0;
  private battery = 100;
  private leftDoorClosed = false;
  private rightDoorClosed = false;
  private ventClosed = false;
  private leftLightOn = false;
  private rightLightOn = false;
  private leftLightBurned = false;
  private rightLightBurned = false;
  private leftLightHeat = 0;
  private rightLightHeat = 0;
  private monitorOpen = false;
  private activeCamera: CameraId = 'cam1';
  private cameraFailed: Record<CameraId, boolean> = {
    cam1: false,
    cam2: false,
    cam3: false,
    cam4: false,
    cam5: false,
    cam6: false,
    cam7: false,
    cam8: false,
  };
  private cameraRebootActive = false;
  private cameraRebootProgress = 0;

  private blackout = false;
  private blackoutTimer = 0;
  private powerOut = false;
  private powerOutDelay = 0;
  private ulisesBlackout = false;
  private ulisesBlackoutTimer = 0;
  private ulisesWindowTimer = 0;
  private ulisesWindowStares = 0;

  private locations: AnimatronicLocations = {
    bruno: 'cam1',
    luna: 'cam1',
    ulises: 'cam1',
    cuidador: 'hidden',
  };

  private brunoMoveTimer = 0;
  private brunoDoorPatience = 0;
  private lunaMoveTimer = 0;
  private lunaVentPatience = 0;
  private ulisesMoveTimer = 0;
  private cuidadorStareTimer = 0;
  private cuidadorCheckTimer = 0;
  private kitchenNoiseLevel = 0;
  private kitchenTimer = 0;
  private ceilingStepTimer = 0;
  private childLaughTimer = 0;

  private phoneRinging = false;
  private phoneActive = false;
  private phoneRingTimer = 0;
  private phoneLineIndex = 0;
  private phoneLineTimer = 0;

  private jumpscareBy: AnimatronicId | null = null;
  private jumpscareTimer = 0;
  private screenShake = 0;
  private activeCue: AudioCue | null = null;
  private cueCounter = 1;
  private cueTimer = 0;
  private noteWhisper: string | null = null;

  private lookTarget = 0; // -1..1
  private lookAngle = 0;
  private usedLightsThisNight = false;
  private usedCamerasThisNight = false;
  private titleFlashTimer = 0;
  private titleFlashActive = false;
  private lastWatchedLunaCam = false;
  private postCreditsTimer = 0;

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    audio: HorrorAudioEngine,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyResolution();

    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.imageRendering = this.options.lowResMode ? 'pixelated' : 'auto';

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040405);
    this.scene.fog = new THREE.FogExp2(0x040405, 0.095);

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.1, 120);
    this.camera.position.set(0, 1.56, 1.35);

    // Entorno PBR sutil para metales oxidados
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Iluminación fría/cálida muy contenida para atmósfera de terror
    const hemi = new THREE.HemisphereLight(0x28363c, 0x160f0c, 0.52);
    this.scene.add(hemi);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildShelterWorld(this.scene, this.textures);
    this.syncAnimatronicTransforms();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.handleResize();

    this.lastTime = performance.now();
    this.scheduleNextFrame();
    this.emitHud();
  }

  private applyResolution(): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
    } else {
      const dpr = window.devicePixelRatio || 1;
      const targetRatio = this.options.lowResMode
        ? Math.min(0.78, Math.max(0.62, 720 / Math.max(h, 720))) // Estilo VHS legible incluso en 1440p/4K
        : Math.min(dpr, 2.0);
      this.renderer.setPixelRatio(targetRatio);
    }
    this.renderer.setSize(w, h, false);
    if (this.renderer.domElement) {
      this.renderer.domElement.style.imageRendering = this.options.lowResMode
        ? 'pixelated'
        : 'auto';
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Ajustar FOV dinámicamente para pantallas muy anchas (21:9) o más cuadradas (4:3)
    if (aspect < 1.35) {
      this.camera.fov = Math.min(78, 62 + (1.35 - aspect) * 26);
    } else if (aspect > 1.9) {
      this.camera.fov = Math.max(52, 62 - (aspect - 1.9) * 14);
    } else {
      this.camera.fov = 62;
    }
    this.camera.updateProjectionMatrix();
    this.applyResolution();
  }

  public setOptions(opts: GameOptions): void {
    this.options = { ...opts };
    this.audio.setVolume(opts.volume);
    this.audio.setMuted(opts.muted);
    this.applyResolution();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === 'title') {
      this.audio.stopOfficeAmbience();
      this.audio.stopCarouselLoop();
      this.audio.startMusicBox();
      this.resetSceneForTitle();
    } else if (phase === 'ending_scene') {
      this.audio.stopOfficeAmbience();
      this.audio.stopCarouselLoop();
      this.audio.playChildLaughter(false);
      this.prepareEndingScene();
    } else if (phase === 'post_credits_scare') {
      this.postCreditsTimer = 0;
      this.audio.startOfficeAmbience();
      this.audio.updateAmbience({ fanOn: false, staticLevel: 0.42, purrLevel: 1.0 });
      this.audio.playJumpscare('luna');
    } else if (phase === 'paused') {
      this.audio.updateAmbience({ fanOn: false, staticLevel: 0, purrLevel: 0 });
    }
    this.emitHud();
  }

  private resetSceneForTitle(): void {
    this.monitorOpen = false;
    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.ventClosed = false;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.world.leftLight.intensity = 0;
    this.world.rightLight.intensity = 0;
    this.world.windowLight.intensity = 1.1;
    this.locations = {
      bruno: 'cam1',
      luna: 'cam1',
      ulises: 'cam1',
      cuidador: 'hidden',
    };
    // Mostrar las 3 figuras como siluetas en la penumbra del fondo
    this.world.bruno.setEyesLit(true, 1.4);
    this.world.luna.setEyesLit(true, 1.9);
    this.world.ulises.setEyesLit(true, 1.8);
    this.world.night4Notes.forEach((n) => (n.visible = false));
    this.titleFlashTimer = 3.2;
    this.titleFlashActive = false;
    this.syncAnimatronicTransforms();
  }

  private prepareEndingScene(): void {
    this.monitorOpen = false;
    this.locations = {
      bruno: 'cam1',
      luna: 'cam1',
      ulises: 'cam1',
      cuidador: 'hidden',
    };
    this.world.bruno.setEyesLit(false);
    this.world.luna.setEyesLit(false);
    this.world.ulises.setEyesLit(false);
    this.world.bruno.group.position.copy(this.world.spotAnchors.bruno.cam1.pos);
    this.world.bruno.group.rotation.y = 0;
    this.world.luna.group.position.copy(this.world.spotAnchors.luna.cam1.pos);
    this.world.luna.group.rotation.y = 0;
    this.world.ulises.group.position.copy(this.world.spotAnchors.ulises.cam1.pos);
    this.world.ulises.group.rotation.y = 0;
  }

  public startNight(nightNum: number, custom?: CustomDifficulty): void {
    this.audio.unlock();
    this.audio.stopMusicBox();

    this.night = nightNum;
    this.isCustomNight = Boolean(custom);
    const base = NIGHT_SCRIPTS[Math.min(6, Math.max(1, nightNum))].difficulty;
    this.difficulty = custom
      ? {
          bruno: custom.bruno,
          luna: custom.luna,
          ulises: custom.ulises,
          cuidador: custom.cuidador,
          batteryDrainMult: 1.0 + (custom.bruno + custom.luna + custom.ulises + custom.cuidador) / 140,
          startBattery: 100,
          blackoutChance: custom.cuidador >= 12 ? 0.01 : 0.002,
          cameraFailRate: 0.04 + (custom.luna + custom.ulises) / 400,
        }
      : { ...base };

    this.hour = 0;
    this.hourTimer = 0;
    this.battery = this.difficulty.startBattery;
    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.ventClosed = false;
    this.leftLightOn = false;
    this.rightLightOn = false;
    this.leftLightBurned = false;
    this.rightLightBurned = false;
    this.leftLightHeat = 0;
    this.rightLightHeat = 0;
    this.monitorOpen = false;
    this.activeCamera = 'cam1';
    Object.keys(this.cameraFailed).forEach((k) => {
      this.cameraFailed[k as CameraId] = false;
    });
    this.cameraRebootActive = false;
    this.cameraRebootProgress = 0;

    this.blackout = false;
    this.blackoutTimer = 0;
    this.powerOut = false;
    this.powerOutDelay = 0;
    this.ulisesBlackout = false;
    this.ulisesBlackoutTimer = 0;
    this.ulisesWindowTimer = 0;
    this.ulisesWindowStares = 0;

    this.locations = {
      bruno: 'cam1',
      luna: 'cam1',
      ulises: 'cam1',
      cuidador: 'hidden',
    };

    this.world.bruno.setEyesLit(true);
    this.world.luna.setEyesLit(true);
    this.world.ulises.setEyesLit(true);

    // Mostrar notas en las paredes en Noche 4, 5 y 6
    const showNotes = nightNum >= 4;
    this.world.night4Notes.forEach((n) => (n.visible = showNotes));

    this.brunoMoveTimer = 14 - this.difficulty.bruno * 0.42;
    this.brunoDoorPatience = 0;
    this.lunaMoveTimer = 16 - this.difficulty.luna * 0.45;
    this.lunaVentPatience = 0;
    this.ulisesMoveTimer = 12 - this.difficulty.ulises * 0.35;
    this.cuidadorStareTimer = 0;
    this.cuidadorCheckTimer = 6;
    this.kitchenNoiseLevel = 0;
    this.kitchenTimer = 4;
    this.ceilingStepTimer = 9;
    this.childLaughTimer = 12;

    this.usedLightsThisNight = false;
    this.usedCamerasThisNight = false;
    this.jumpscareBy = null;
    this.jumpscareTimer = 0;
    this.screenShake = 0;
    this.activeCue = null;
    this.noteWhisper = null;
    this.lookAngle = 0;
    this.lookTarget = 0;

    // Teléfono suena a las 12:00 AM
    const script = NIGHT_SCRIPTS[Math.min(6, Math.max(1, nightNum))];
    if (!custom && script.callLines.length > 0 && nightNum <= 5) {
      this.phoneRinging = true;
      this.phoneActive = false;
      this.phoneRingTimer = 2.6;
      this.phoneLineIndex = 0;
      this.phoneLineTimer = 0;
      this.audio.playPhoneRing();
    } else {
      this.phoneRinging = false;
      this.phoneActive = false;
    }

    if (nightNum === 4) {
      this.audio.playChildLaughter(true);
    }

    this.phase = 'playing';
    this.audio.startOfficeAmbience();
    this.audio.startCarouselLoop();
    this.syncAnimatronicTransforms();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public skipPhoneCall(): void {
    this.phoneRinging = false;
    this.phoneActive = false;
    this.emitHud();
  }

  public setLookInput(normalized: number): void {
    this.lookTarget = Math.max(-1, Math.min(1, normalized));
  }

  public toggleLeftDoor(): void {
    if (this.phase !== 'playing' || this.powerOut || this.blackout) return;
    this.leftDoorClosed = !this.leftDoorClosed;
    this.audio.playDoorSlam(this.leftDoorClosed);
    this.screenShake = Math.max(this.screenShake, 0.045);
    this.emitHud();
  }

  public toggleRightDoor(): void {
    if (this.phase !== 'playing' || this.powerOut || this.blackout) return;
    this.rightDoorClosed = !this.rightDoorClosed;
    this.audio.playDoorSlam(this.rightDoorClosed);
    this.screenShake = Math.max(this.screenShake, 0.045);
    this.emitHud();
  }

  public toggleVent(): void {
    if (this.phase !== 'playing' || this.powerOut) return;
    this.ventClosed = !this.ventClosed;
    this.audio.playVentClamp(this.ventClosed);
    this.emitHud();
  }

  public toggleLeftLight(): void {
    if (this.phase !== 'playing' || this.powerOut || this.blackout || this.ulisesBlackout) return;
    if (this.leftLightBurned) {
      this.audio.playLightBuzz(true);
      return;
    }
    this.leftLightOn = !this.leftLightOn;
    if (this.leftLightOn) {
      this.usedLightsThisNight = true;
      this.audio.playLightBuzz(false);
    }
    this.emitHud();
  }

  public toggleRightLight(): void {
    if (this.phase !== 'playing' || this.powerOut || this.blackout || this.ulisesBlackout) return;
    if (this.rightLightBurned) {
      this.audio.playLightBuzz(true);
      return;
    }
    this.rightLightOn = !this.rightLightOn;
    if (this.rightLightOn) {
      this.usedLightsThisNight = true;
      this.audio.playLightBuzz(false);
    }
    this.emitHud();
  }

  public toggleMonitor(): void {
    if (this.phase !== 'playing' || this.powerOut) return;
    if (this.ulisesBlackout && !this.monitorOpen) {
      this.audio.playCameraBlip();
      return;
    }
    const wasOpen = this.monitorOpen;
    this.monitorOpen = !this.monitorOpen;
    this.audio.playCameraBlip();

    if (this.monitorOpen) {
      this.usedCamerasThisNight = true;
      this.leftLightOn = false;
      this.rightLightOn = false;
    } else if (wasOpen) {
      // Comprobar la trampa de Ulises al bajar el monitor
      if (this.locations.ulises === 'window') {
        this.callbacks.onUnlockAchievement('ojos_ulises');
        // Si miras al frente (ventana), Ulises te paraliza / apaga luces o ataca
        if (Math.abs(this.lookAngle) < 0.42) {
          this.ulisesWindowStares++;
          if (this.ulisesWindowStares >= 2 || this.difficulty.ulises >= 15) {
            this.triggerJumpscare('ulises');
            return;
          }
          // Apaga las luces y las cámaras por unos segundos
          this.ulisesBlackout = true;
          this.ulisesBlackoutTimer = 5.2;
          this.leftLightOn = false;
          this.rightLightOn = false;
          this.audio.playUlisesHoot();
          this.audio.playPowerDown();
          this.pushCue('¡Ulises te miró! Luces y cámaras caídas', 'ulises', 3.4);
          this.screenShake = Math.max(this.screenShake, 0.14);
        } else {
          // Si giraste la mirada a tiempo, se retira con aleteo
          this.locations.ulises = 'cam8';
          this.audio.playUlisesHoot();
          this.pushCue('*aleteo alejándose*', 'ulises', 2.0);
        }
      }
      // Si Luna ya no está siendo observada, desaparece más rápido
      this.lastWatchedLunaCam = false;
    }
    this.emitHud();
  }

  public selectCamera(camId: CameraId): void {
    if (this.phase !== 'playing') return;
    if (!this.monitorOpen) {
      this.monitorOpen = true;
      this.usedCamerasThisNight = true;
    }
    this.activeCamera = camId;
    this.cuidadorStareTimer = 0;
    this.audio.playCameraBlip();

    // Si hay nota en esta cámara en Noche 4+, susurrar el texto
    const def = CAMERAS.find((c) => c.id === camId);
    this.noteWhisper = this.night >= 4 && def?.noteText ? def.noteText : null;
    this.emitHud();
  }

  public rebootActiveCamera(): void {
    if (!this.monitorOpen || !this.cameraFailed[this.activeCamera] || this.cameraRebootActive) {
      return;
    }
    this.cameraRebootActive = true;
    this.cameraRebootProgress = 0;
    this.audio.playCameraBlip();
    this.emitHud();
  }

  private pushCue(
    text: string,
    source: AudioCue['source'],
    duration = 2.4
  ): void {
    this.activeCue = {
      id: this.cueCounter++,
      text,
      source,
      timestamp: this.elapsed,
    };
    this.cueTimer = duration;
  }

  private computeUsageBars(): number {
    if (this.powerOut || this.blackout) return 1;
    let bars = 1;
    if (this.leftDoorClosed) bars++;
    if (this.rightDoorClosed) bars++;
    if (this.ventClosed) bars++;
    if (this.leftLightOn || this.rightLightOn) bars++;
    if (this.monitorOpen) bars++;
    return Math.min(5, bars);
  }

  private triggerJumpscare(who: AnimatronicId): void {
    if (this.phase === 'jumpscare') return;
    this.phase = 'jumpscare';
    this.jumpscareBy = who;
    this.jumpscareTimer = 0;
    this.monitorOpen = false;
    this.phoneActive = false;
    this.phoneRinging = false;
    this.screenShake = 0.25;
    this.audio.stopCarouselLoop();
    this.audio.playJumpscare(who);
    this.emitHud();
  }

  private triggerFreezeCuidador(): void {
    this.phase = 'frozen';
    this.audio.stopCarouselLoop();
    this.audio.updateAmbience({ fanOn: false, staticLevel: 0.7, purrLevel: 0 });
    this.audio.playFreezeGlitch();
    this.callbacks.onUnlockAchievement('cuidador_visto');
    this.emitHud();
  }

  private syncAnimatronicTransforms(): void {
    const setRig = (
      rig: { group: THREE.Group },
      anchor: { pos: THREE.Vector3; rotY: number; scale?: number }
    ) => {
      rig.group.position.copy(anchor.pos);
      rig.group.rotation.y = anchor.rotY;
      const s = anchor.scale ?? 1;
      rig.group.scale.set(s, s, s);
    };

    setRig(this.world.bruno, this.world.spotAnchors.bruno[this.locations.bruno]);
    setRig(this.world.luna, this.world.spotAnchors.luna[this.locations.luna]);
    setRig(this.world.ulises, this.world.spotAnchors.ulises[this.locations.ulises]);
    setRig(this.world.cuidador, this.world.spotAnchors.cuidador[this.locations.cuidador]);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    this.updateSceneAmbient(dt);

    if (this.phase === 'title') {
      this.updateTitleCamera(dt);
    } else if (this.phase === 'playing') {
      this.updateGameplay(dt);
    } else if (this.phase === 'jumpscare') {
      this.updateJumpscare(dt);
    } else if (this.phase === 'ending_scene') {
      this.updateEndingCamera();
    } else if (this.phase === 'post_credits_scare') {
      this.postCreditsTimer += dt;
      this.updatePostCreditsScare();
    }

    if (this.phase !== 'frozen') {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.12 && this.phase === 'playing') {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateSceneAmbient(dt: number): void {
    // Ventilador girando mientras haya energía
    if (!this.powerOut && !this.blackout) {
      this.world.officeFanBlades.rotation.z += dt * 16;
      this.world.officeFanHead.rotation.y = Math.sin(this.elapsed * 0.7) * 0.24;
    }

    // Vibración del teléfono cuando suena
    if (this.phoneRinging) {
      this.world.phoneGroup.rotation.z = Math.sin(this.elapsed * 55) * 0.06;
    } else {
      this.world.phoneGroup.rotation.z = 0;
    }

    // Parpadeo de ojo defectuoso de Bruno
    if (this.phase !== 'ending_scene') {
      const flicker = Math.sin(this.elapsed * 19) * Math.sin(this.elapsed * 7.3) > 0.35;
      this.world.bruno.setEyesLit(flicker, 2.5);
    }

    // Movimientos inquietantes sutiles
    if (this.locations.luna === 'vent') {
      this.world.luna.head.rotation.z = Math.sin(this.elapsed * 3.1) * 0.22;
      if (this.world.luna.tail) {
        this.world.luna.tail.rotation.y = Math.sin(this.elapsed * 2.4) * 0.3;
      }
    }
    if (this.locations.ulises === 'window') {
      // Ulises gira la cabeza lentamente 360° o te fija la mirada
      this.world.ulises.head.rotation.y =
        this.monitorOpen
          ? Math.sin(this.elapsed * 1.1) * 0.4
          : THREE.MathUtils.damp(this.world.ulises.head.rotation.y, 0, 5, dt);
    } else if (this.phase === 'playing') {
      this.world.ulises.head.rotation.y = this.elapsed * 0.45;
    }

    // Luces de emergencia rojas y verdes parpadeantes
    this.world.emergencyRedLights.forEach((l, i) => {
      l.intensity = 3.2 + Math.sin(this.elapsed * (3.2 + i * 0.8)) * 1.6;
    });
    this.world.emergencyGreenLights.forEach((l, i) => {
      l.intensity = 3.0 + Math.cos(this.elapsed * (2.6 + i * 0.9)) * 1.3;
    });

    // Animación física de puertas y compuerta
    const leftDoorTarget = this.leftDoorClosed ? 1.24 : 3.35;
    const rightDoorTarget = this.rightDoorClosed ? 1.24 : 3.35;
    const ventTarget = this.ventClosed ? -1.05 : -2.02;
    this.world.leftDoorMesh.position.y = THREE.MathUtils.damp(
      this.world.leftDoorMesh.position.y,
      leftDoorTarget,
      14,
      dt
    );
    this.world.rightDoorMesh.position.y = THREE.MathUtils.damp(
      this.world.rightDoorMesh.position.y,
      rightDoorTarget,
      14,
      dt
    );
    this.world.ventHatchMesh.position.z = THREE.MathUtils.damp(
      this.world.ventHatchMesh.position.z,
      ventTarget,
      12,
      dt
    );
  }

  private updateTitleCamera(dt: number): void {
    this.titleFlashTimer -= dt;
    if (this.titleFlashTimer <= 0) {
      this.titleFlashActive = !this.titleFlashActive;
      this.titleFlashTimer = this.titleFlashActive ? 0.14 : 2.8 + Math.random() * 2.5;
    }

    // En pantallas grandes/anchas, desplazar las siluetas ligeramente a la derecha
    // para que el título descanse sobre el espacio oscuro calmado de la izquierda
    const wideOffset = this.camera.aspect >= 1.45 ? -1.45 : 0;
    const sway = Math.sin(this.elapsed * 0.35) * 0.52;
    this.camera.position.set(
      wideOffset + sway,
      2.05,
      -26.0 + Math.cos(this.elapsed * 0.25) * 0.38
    );
    _targetLook.set(wideOffset * 0.7, 1.55, -32.2);
    this.camera.lookAt(_targetLook);

    if (this.titleFlashActive) {
      this.world.officeCeilingLight.intensity = 1.5;
      this.world.emergencyRedLights.forEach((l) => (l.intensity = 12));
    }
  }

  private updateEndingCamera(): void {
    this.camera.position.set(
      Math.sin(this.elapsed * 0.2) * 0.5,
      2.15,
      -26.2
    );
    _targetLook.set(0, 1.55, -32.2);
    this.camera.lookAt(_targetLook);
    this.world.emergencyRedLights.forEach((l) => (l.intensity = 1.2));
  }

  private updatePostCreditsScare(): void {
    this.world.cuidador.group.position.set(0, -0.45, 0.35);
    this.world.cuidador.group.rotation.y = 0;
    this.world.cuidador.setEyesLit(true);
    this.world.officeCeilingLight.intensity = 0.8 + Math.sin(this.elapsed * 60) * 0.6;
    this.camera.position.set(
      (Math.random() - 0.5) * 0.12,
      1.75 + (Math.random() - 0.5) * 0.12,
      1.35
    );
    _targetLook.set(0, 1.9, 0.2);
    this.camera.lookAt(_targetLook);
  }

  private updateJumpscare(dt: number): void {
    this.jumpscareTimer += dt;
    const who = this.jumpscareBy ?? 'bruno';
    const rig =
      who === 'bruno'
        ? this.world.bruno
        : who === 'luna'
          ? this.world.luna
          : who === 'ulises'
            ? this.world.ulises
            : this.world.cuidador;

    rig.setEyesLit(true, 4.5);
    rig.group.position.set(0, who === 'ulises' ? -0.15 : -0.55, 0.45);
    rig.group.rotation.y = 0;
    rig.group.scale.set(1.05, 1.05, 1.05);
    if (rig.jaw) {
      rig.jaw.rotation.x = 0.42 + Math.sin(this.elapsed * 45) * 0.15;
    }
    rig.head.rotation.z = Math.sin(this.elapsed * 55) * 0.14;

    this.world.officeCeilingLight.intensity = this.jumpscareTimer % 0.11 < 0.055 ? 8.5 : 1.0;
    this.camera.position.set(
      (Math.random() - 0.5) * 0.16,
      1.52 + (Math.random() - 0.5) * 0.16,
      1.25
    );
    _targetLook.set(0, 1.56, 0.25);
    this.camera.lookAt(_targetLook);

    if (this.jumpscareTimer >= JUMPSCARE_DURATION_SEC) {
      this.phase = 'game_over';
      this.audio.updateAmbience({ fanOn: false, staticLevel: 0.15, purrLevel: 0 });
      this.emitHud();
    }
  }

  private updateGameplay(dt: number): void {
    // 1. Reloj de 12:00 AM a 6:00 AM
    this.hourTimer += dt;
    if (this.hourTimer >= HOUR_DURATION_SEC) {
      this.hourTimer = 0;
      this.hour++;
      if (this.hour >= 6) {
        this.handleVictory6AM();
        return;
      }
      if (this.hour === 3 && this.difficulty.ulises > 0) {
        this.audio.playUlisesHoot();
        this.pushCue('*uuu-uuu*... Ulises se ha activado', 'ulises', 3.0);
      }
    }

    // 2. Llamada de teléfono a las 12:00 AM
    if (this.phoneRinging) {
      this.phoneRingTimer -= dt;
      if (this.phoneRingTimer <= 0) {
        this.phoneRinging = false;
        this.phoneActive = true;
        this.phoneLineIndex = 0;
        this.phoneLineTimer = 4.6;
        this.audio.playPhoneVoicePulse(this.night >= 2);
        this.emitHud();
      }
    } else if (this.phoneActive) {
      this.phoneLineTimer -= dt;
      if (this.phoneLineTimer <= 0) {
        const script = NIGHT_SCRIPTS[Math.min(6, Math.max(1, this.night))];
        this.phoneLineIndex++;
        if (this.phoneLineIndex >= script.callLines.length) {
          this.phoneActive = false;
          if (script.isCutWithScream) {
            this.audio.playJumpscare('ulises');
            this.screenShake = 0.14;
          }
        } else {
          this.phoneLineTimer = 4.6;
          this.audio.playPhoneVoicePulse(this.night >= 2);
        }
        this.emitHud();
      }
    }

    // 3. Batería y consumo de recursos
    if (!this.powerOut) {
      const bars = this.computeUsageBars();
      const drainPerSec = (0.14 + (bars - 1) * 0.24) * this.difficulty.batteryDrainMult;
      this.battery = Math.max(0, this.battery - drainPerSec * dt);
      if (this.battery <= 0) {
        this.powerOut = true;
        this.powerOutDelay = 4.5 + Math.random() * 2.5;
        this.leftDoorClosed = false;
        this.rightDoorClosed = false;
        this.ventClosed = false;
        this.leftLightOn = false;
        this.rightLightOn = false;
        this.monitorOpen = false;
        this.audio.playPowerDown();
        this.audio.stopCarouselLoop();
        this.pushCue('¡Energía agotada!', 'ambiente', 3.5);
      }
    } else {
      this.powerOutDelay -= dt;
      if (this.powerOutDelay <= 0) {
        this.triggerJumpscare(Math.random() > 0.5 ? 'bruno' : 'cuidador');
        return;
      }
    }

    // 4. Calor de luces (si las usas mucho, se funden)
    if (this.leftLightOn) {
      this.leftLightHeat = Math.min(100, this.leftLightHeat + dt * 24);
      if (this.leftLightHeat >= 100) {
        this.leftLightBurned = true;
        this.leftLightOn = false;
        this.audio.playLightBuzz(true);
        this.pushCue('¡La luz izquierda se fundió!', 'ambiente', 2.4);
      }
    } else {
      this.leftLightHeat = Math.max(0, this.leftLightHeat - dt * 10);
    }

    if (this.rightLightOn) {
      this.rightLightHeat = Math.min(100, this.rightLightHeat + dt * 24);
      if (this.rightLightHeat >= 100) {
        this.rightLightBurned = true;
        this.rightLightOn = false;
        this.audio.playLightBuzz(true);
        this.pushCue('¡La luz derecha se fundió!', 'ambiente', 2.4);
      }
    } else {
      this.rightLightHeat = Math.max(0, this.rightLightHeat - dt * 10);
    }

    // 5. Apagones aleatorios (Noche 5+) y recuperación de Ulises
    if (this.ulisesBlackout) {
      this.ulisesBlackoutTimer -= dt;
      if (this.ulisesBlackoutTimer <= 0) {
        this.ulisesBlackout = false;
        this.locations.ulises = 'cam8';
        this.syncAnimatronicTransforms();
      }
    }

    if (this.blackout) {
      this.blackoutTimer -= dt;
      if (this.blackoutTimer <= 0) {
        this.blackout = false;
      }
    } else if (!this.powerOut && this.difficulty.blackoutChance > 0) {
      if (Math.random() < this.difficulty.blackoutChance * dt) {
        this.blackout = true;
        this.blackoutTimer = 3.2;
        this.leftLightOn = false;
        this.rightLightOn = false;
        this.audio.playPowerDown();
        this.pushCue('Apagón temporal…', 'ambiente', 2.4);
      }
    }

    // 6. Fallas y reinicio de cámaras
    if (this.cameraRebootActive) {
      this.cameraRebootProgress += dt * 0.45;
      if (this.cameraRebootProgress >= 1) {
        this.cameraRebootActive = false;
        this.cameraRebootProgress = 0;
        this.cameraFailed[this.activeCamera] = false;
        this.audio.playCameraBlip();
      }
    } else if (this.monitorOpen && !this.cameraFailed[this.activeCamera]) {
      if (Math.random() < this.difficulty.cameraFailRate * dt * 0.35) {
        this.cameraFailed[this.activeCamera] = true;
        this.audio.playLightBuzz(true);
      }
    }

    // 7. Sonidos ambientales (pasos en el techo Noche 3+, risas Noche 4+, cocina)
    if (this.night >= 3) {
      this.ceilingStepTimer -= dt;
      if (this.ceilingStepTimer <= 0) {
        this.ceilingStepTimer = 9 + Math.random() * 11;
        this.audio.playMetallicStep(false);
        this.pushCue('*pasos en el techo*', 'ambiente', 2.0);
      }
    }
    if (this.night >= 4) {
      this.childLaughTimer -= dt;
      if (this.childLaughTimer <= 0) {
        this.childLaughTimer = 18 + Math.random() * 16;
        this.audio.playChildLaughter(true);
      }
    }

    this.kitchenTimer -= dt;
    if (this.kitchenTimer <= 0) {
      this.kitchenTimer = 2.6 + Math.random() * 3.5;
      if (this.locations.bruno === 'cam3' || (this.monitorOpen && this.activeCamera === 'cam3')) {
        this.kitchenNoiseLevel = Math.min(1, 0.55 + Math.random() * 0.45);
        this.audio.playKitchenClang();
      } else {
        this.kitchenNoiseLevel *= 0.4;
      }
    } else {
      this.kitchenNoiseLevel = Math.max(0, this.kitchenNoiseLevel - dt * 0.25);
    }

    // 8. IA de los Animatrónicos
    this.updateBrunoAI(dt);
    this.updateLunaAI(dt);
    this.updateUlisesAI(dt);
    this.updateCuidadorAI(dt);

    // 9. Cue fade
    if (this.cueTimer > 0) {
      this.cueTimer -= dt;
      if (this.cueTimer <= 0) this.activeCue = null;
    }

    // 10. Audio continuo dinámico
    const purrLevel =
      this.locations.luna === 'vent'
        ? 1.0
        : this.locations.luna === 'cam5'
          ? 0.42
          : 0.0;
    const staticLevel =
      this.monitorOpen
        ? this.cameraFailed[this.activeCamera]
          ? 0.85
          : 0.22
        : this.ulisesBlackout
          ? 0.5
          : 0.05;
    this.audio.updateAmbience({
      fanOn: !this.powerOut && !this.blackout,
      staticLevel,
      purrLevel,
    });

    // 11. Cámara e iluminación de la oficina
    this.updateLightingAndCamera(dt);
    this.syncAnimatronicTransforms();
  }

  private updateBrunoAI(dt: number): void {
    if (this.difficulty.bruno <= 0) return;
    // "Si lo ves en la cámara del pasillo, avanza más rápido."
    const watchingInHall =
      this.monitorOpen && this.activeCamera === 'cam4' && this.locations.bruno === 'cam4';
    const speedFactor = watchingInHall ? 2.35 : 1.0;

    if (this.locations.bruno === 'door_left') {
      this.brunoDoorPatience += dt;
      if (this.leftDoorClosed) {
        if (this.brunoDoorPatience >= 3.2) {
          // Retrocede tras golpear la puerta cerrada
          this.audio.playDoorSlam(true);
          this.screenShake = Math.max(this.screenShake, 0.09);
          this.locations.bruno = 'cam2';
          this.brunoDoorPatience = 0;
          this.brunoMoveTimer = 11 - this.difficulty.bruno * 0.35;
          this.pushCue('*golpe en la puerta izquierda*', 'bruno', 2.2);
        }
      } else {
        const killTime = Math.max(3.4, 7.6 - this.difficulty.bruno * 0.2);
        if (this.brunoDoorPatience >= killTime) {
          this.triggerJumpscare('bruno');
        }
      }
      return;
    }

    this.brunoMoveTimer -= dt * speedFactor;
    if (this.brunoMoveTimer <= 0) {
      const route: AnimatronicLocations['bruno'][] = [
        'cam1',
        'cam2',
        'cam3',
        'cam4',
        'door_left',
      ];
      const idx = route.indexOf(this.locations.bruno);
      const next = route[Math.min(route.length - 1, idx + 1)];
      this.locations.bruno = next;
      this.brunoMoveTimer = Math.max(3.4, 13.5 - this.difficulty.bruno * 0.48);

      if (next === 'cam4' || next === 'door_left') {
        this.audio.playBrunoPanting();
        this.pushCue('*jadeo y arañazos a la izquierda*', 'bruno', 2.8);
      } else if (next === 'cam3') {
        this.audio.playKitchenClang();
      } else {
        this.audio.playMetallicStep(true);
      }
    }
  }

  private updateLunaAI(dt: number): void {
    if (this.difficulty.luna <= 0) return;

    // "Si dejas la cámara fija en ella, se queda quieta."
    const isBeingWatched =
      this.monitorOpen &&
      !this.cameraFailed[this.activeCamera] &&
      this.locations.luna === this.activeCamera;

    if (isBeingWatched) {
      this.lastWatchedLunaCam = true;
      return;
    }

    if (this.locations.luna === 'vent') {
      this.lunaVentPatience += dt;
      if (this.ventClosed) {
        if (this.lunaVentPatience >= 3.0) {
          this.audio.playVentClamp(true);
          this.locations.luna = 'cam6';
          this.lunaVentPatience = 0;
          this.lunaMoveTimer = 14 - this.difficulty.luna * 0.4;
          this.pushCue('*Luna se arrastra lejos del ducto*', 'luna', 2.2);
        }
      } else {
        const killTime = Math.max(3.6, 8.2 - this.difficulty.luna * 0.22);
        if (this.lunaVentPatience >= killTime) {
          this.triggerJumpscare('luna');
        }
      }
      return;
    }

    const stealthBoost = this.lastWatchedLunaCam ? 1.35 : 1.0;
    this.lunaMoveTimer -= dt * stealthBoost;
    if (this.lunaMoveTimer <= 0) {
      this.lastWatchedLunaCam = false;
      const route: AnimatronicLocations['luna'][] = [
        'cam1',
        'cam6',
        'cam2',
        'cam5',
        'vent',
      ];
      const idx = route.indexOf(this.locations.luna);
      const next = route[Math.min(route.length - 1, idx + 1)];
      this.locations.luna = next;
      this.lunaMoveTimer = Math.max(3.8, 15.0 - this.difficulty.luna * 0.5);

      if (next === 'vent') {
        this.pushCue('*ronroneo grave en el ducto*', 'luna', 3.2);
      } else if (next === 'cam5') {
        this.pushCue('*ronroneo lejano a la derecha*', 'luna', 2.4);
      }
    }
  }

  private updateUlisesAI(dt: number): void {
    if (this.difficulty.ulises <= 0) return;
    // "Solo se activa después de las 3:00 AM." (En Noche Extra / nivel 20 también desde las 2 AM)
    const minHour = this.difficulty.ulises >= 20 ? 2 : 3;
    if (this.hour < minHour) return;
    if (this.ulisesBlackout) return;

    if (this.locations.ulises === 'window') {
      this.ulisesWindowTimer += dt;
      // Si el jugador no lo mira por mucho rato, eventualmente se retira solo
      if (this.ulisesWindowTimer > 14 && this.monitorOpen) {
        this.locations.ulises = 'cam8';
        this.ulisesWindowTimer = 0;
        this.audio.playUlisesHoot();
      }
      return;
    }

    this.ulisesMoveTimer -= dt;
    if (this.ulisesMoveTimer <= 0) {
      const route: AnimatronicLocations['ulises'][] = [
        'cam1',
        'cam8',
        'cam5',
        'window',
      ];
      const idx = route.indexOf(this.locations.ulises);
      const next = route[Math.min(route.length - 1, idx + 1)];
      this.locations.ulises = next;
      this.ulisesWindowTimer = 0;
      this.ulisesMoveTimer = Math.max(4.5, 13.0 - this.difficulty.ulises * 0.35);

      if (next === 'window') {
        this.audio.playUlisesHoot();
        this.pushCue('*uuu-uuu*... algo observa la ventana', 'ulises', 3.2);
      }
    }
  }

  private updateCuidadorAI(dt: number): void {
    if (this.difficulty.cuidador <= 0) {
      this.locations.cuidador = 'hidden';
      return;
    }
    // "Solo aparece si tienes poca batería."
    const lowBattery = this.battery <= 42;
    if (!lowBattery) {
      this.locations.cuidador = 'hidden';
      this.cuidadorStareTimer = 0;
      return;
    }

    this.cuidadorCheckTimer -= dt;
    if (this.cuidadorCheckTimer <= 0) {
      this.cuidadorCheckTimer = 6.5;
      const roll = Math.random();
      if (roll < 0.38) {
        this.locations.cuidador = 'cam6';
      } else if (roll < 0.72) {
        this.locations.cuidador = 'cam4';
      } else {
        this.locations.cuidador = 'hidden';
      }
    }

    // "Si miras sus ojos blancos en la cámara 6, el juego se congela."
    if (
      this.monitorOpen &&
      !this.cameraFailed.cam6 &&
      this.activeCamera === 'cam6' &&
      this.locations.cuidador === 'cam6'
    ) {
      this.cuidadorStareTimer += dt;
      if (this.cuidadorStareTimer >= 1.15) {
        this.triggerFreezeCuidador();
      }
    } else {
      this.cuidadorStareTimer = Math.max(0, this.cuidadorStareTimer - dt * 1.5);
    }
  }

  private updateLightingAndCamera(dt: number): void {
    // Luz de oficina y puertas
    if (this.powerOut || this.blackout || this.ulisesBlackout) {
      this.world.officeCeilingLight.intensity = this.powerOut ? 0.12 : 0.28;
      this.world.leftLight.intensity = 0;
      this.world.rightLight.intensity = 0;
      this.world.windowLight.intensity = this.locations.ulises === 'window' ? 1.4 : 0.0;
    } else {
      this.world.officeCeilingLight.intensity =
        3.6 + Math.sin(this.elapsed * 23) * (this.battery < 25 ? 1.1 : 0.15);
      this.world.leftLight.intensity = this.leftLightOn
        ? 9.5 + (Math.random() - 0.5) * 1.4
        : 0;
      this.world.rightLight.intensity = this.rightLightOn
        ? 9.5 + (Math.random() - 0.5) * 1.4
        : 0;
      this.world.windowLight.intensity =
        this.locations.ulises === 'window' && (this.leftLightOn || this.rightLightOn)
          ? 4.2
          : this.locations.ulises === 'window'
            ? 1.5
            : 0.4;
    }

    // Color de pantalla CRT del escritorio
    this.world.monitorScreenMat.color.setHex(
      this.powerOut || this.ulisesBlackout ? 0x050806 : 0x1e4a2b
    );

    if (this.monitorOpen && this.activeCamera !== 'cam3') {
      const preset = this.world.cameraPresets[this.activeCamera];
      const pan = Math.sin(this.elapsed * 0.45) * 0.42;
      _targetPos.copy(preset.pos);
      _targetPos.x += pan * 0.2;
      _targetLook.copy(preset.look);
      _targetLook.x += pan;
      this.camera.position.copy(_targetPos);
      this.camera.lookAt(_targetLook);
    } else {
      this.lookAngle = THREE.MathUtils.damp(this.lookAngle, this.lookTarget, 7.5, dt);
      const sx = (Math.random() - 0.5) * this.screenShake;
      const sy = (Math.random() - 0.5) * this.screenShake;
      this.screenShake = Math.max(0, this.screenShake - dt * 0.35);

      this.camera.position.set(
        this.world.officeBasePos.x + this.lookAngle * 0.28 + sx,
        this.world.officeBasePos.y + sy,
        this.world.officeBasePos.z
      );
      _targetLook.set(this.lookAngle * 3.1, 1.42, -2.5);
      _currentLook.lerp(_targetLook, Math.min(1, dt * 10));
      this.camera.lookAt(_currentLook);
    }
  }

  private handleVictory6AM(): void {
    this.phase = 'victory_6am';
    this.monitorOpen = false;
    this.audio.stopCarouselLoop();
    this.audio.updateAmbience({ fanOn: false, staticLevel: 0, purrLevel: 0 });
    this.audio.play6AMBells();

    if (!this.usedLightsThisNight) {
      this.callbacks.onUnlockAchievement('sin_luces');
    }
    if (!this.usedCamerasThisNight) {
      this.callbacks.onUnlockAchievement('sin_camaras');
    }
    if (this.night === 5 && !this.isCustomNight) {
      this.callbacks.onUnlockAchievement('superviviente_5');
    }
    if (this.night === 6 && !this.isCustomNight) {
      this.callbacks.onUnlockAchievement('noche_extra');
    }

    this.callbacks.onNightComplete(this.night, this.isCustomNight);
    this.emitHud();
  }

  public emitHud(): void {
    const script = NIGHT_SCRIPTS[Math.min(6, Math.max(1, this.night))];
    this.callbacks.onHudUpdate({
      phase: this.phase,
      night: this.night,
      nightTitle: this.isCustomNight ? 'Modo Personalizado' : script.title,
      nightSubtitle: this.isCustomNight ? 'Ajuste manual (0–20)' : script.subtitle,
      isCustomNight: this.isCustomNight,
      hour: this.hour,
      hourProgress: Math.min(1, this.hourTimer / HOUR_DURATION_SEC),
      battery: Math.round(this.battery),
      usageBars: this.computeUsageBars(),
      leftDoorClosed: this.leftDoorClosed,
      rightDoorClosed: this.rightDoorClosed,
      ventClosed: this.ventClosed,
      leftLightOn: this.leftLightOn,
      rightLightOn: this.rightLightOn,
      leftLightBurned: this.leftLightBurned,
      rightLightBurned: this.rightLightBurned,
      leftLightHeat: Math.round(this.leftLightHeat),
      rightLightHeat: Math.round(this.rightLightHeat),
      monitorOpen: this.monitorOpen,
      activeCamera: this.activeCamera,
      cameraFailed: { ...this.cameraFailed },
      cameraRebootProgress: this.cameraRebootProgress,
      blackout: this.blackout,
      powerOut: this.powerOut,
      ulisesWindowActive: this.locations.ulises === 'window',
      ulisesBlackout: this.ulisesBlackout,
      brunoAtDoor: this.locations.bruno === 'door_left',
      lunaAtVent: this.locations.luna === 'vent',
      cuidadorInCam6: this.locations.cuidador === 'cam6',
      cuidadorInHall: this.locations.cuidador === 'cam4',
      cuidadorStareProgress: Math.min(1, this.cuidadorStareTimer / 1.15),
      locations: { ...this.locations },
      kitchenNoiseLevel: this.kitchenNoiseLevel,
      phoneRinging: this.phoneRinging,
      phoneActive: this.phoneActive,
      phoneLineIndex: this.phoneLineIndex,
      phoneLines: script.callLines,
      jumpscareBy: this.jumpscareBy,
      activeCue: this.activeCue,
      lookAngle: this.lookAngle,
      usedLightsThisNight: this.usedLightsThisNight,
      usedCamerasThisNight: this.usedCamerasThisNight,
      noteWhisper: this.noteWhisper,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
