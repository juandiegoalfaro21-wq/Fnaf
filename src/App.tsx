import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ACHIEVEMENTS,
  AchievementId,
  CAMERAS,
  CustomDifficulty,
  GameOptions,
  HUDState,
  NIGHT_SCRIPTS,
  SaveData,
} from './types/game';
import { HorrorAudioEngine } from './game/audio';
import { ShelterGameEngine } from './game/engine';
import { loadSaveData, persistSaveData, unlockAchievement } from './game/storage';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { CameraMonitor } from './components/CameraMonitor';
import { Minigame8Bit } from './components/Minigame8Bit';
import { CreditsScreen, EndingScene } from './components/EndingCredits';
import { AlertTriangle, Award, Play, RotateCcw, Home } from 'lucide-react';

const INITIAL_HUD: HUDState = {
  phase: 'title',
  night: 1,
  nightTitle: 'Noche 1',
  nightSubtitle: 'Bienvenido',
  isCustomNight: false,
  hour: 0,
  hourProgress: 0,
  battery: 100,
  usageBars: 1,
  leftDoorClosed: false,
  rightDoorClosed: false,
  ventClosed: false,
  leftLightOn: false,
  rightLightOn: false,
  leftLightBurned: false,
  rightLightBurned: false,
  leftLightHeat: 0,
  rightLightHeat: 0,
  monitorOpen: false,
  activeCamera: 'cam1',
  cameraFailed: {
    cam1: false,
    cam2: false,
    cam3: false,
    cam4: false,
    cam5: false,
    cam6: false,
    cam7: false,
    cam8: false,
  },
  cameraRebootProgress: 0,
  blackout: false,
  powerOut: false,
  ulisesWindowActive: false,
  ulisesBlackout: false,
  brunoAtDoor: false,
  lunaAtVent: false,
  cuidadorInCam6: false,
  cuidadorInHall: false,
  cuidadorStareProgress: 0,
  locations: {
    bruno: 'cam1',
    luna: 'cam1',
    ulises: 'cam1',
    cuidador: 'hidden',
  },
  kitchenNoiseLevel: 0,
  phoneRinging: false,
  phoneActive: false,
  phoneLineIndex: 0,
  phoneLines: [],
  jumpscareBy: null,
  activeCue: null,
  lookAngle: 0,
  usedLightsThisNight: false,
  usedCamerasThisNight: false,
  noteWhisper: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ShelterGameEngine | null>(null);
  const audioRef = useRef<HorrorAudioEngine | null>(null);
  const saveRef = useRef<SaveData>(loadSaveData());

  const [save, setSave] = useState<SaveData>(saveRef.current);
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [introText, setIntroText] = useState<{ title: string; subtitle: string } | null>(null);
  const [toastAchievement, setToastAchievement] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const pendingLaunchRef = useRef<{ night: number; custom?: CustomDifficulty } | null>(null);

  const showAchievementToast = useCallback((id: AchievementId) => {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    setToastAchievement(def.title);
    window.setTimeout(() => setToastAchievement(null), 3800);
  }, []);

  const handleUnlockAchievement = useCallback(
    (id: AchievementId) => {
      const { next, unlockedNow } = unlockAchievement(saveRef.current, id);
      if (unlockedNow) {
        saveRef.current = next;
        setSave(next);
        showAchievementToast(id);
      }
    },
    [showAchievementToast]
  );

  const handleNightComplete = useCallback((night: number, isCustom: boolean) => {
    if (isCustom) return;
    const prev = saveRef.current;
    const nextUnlocked = Math.min(5, Math.max(prev.unlockedNight, night + 1));
    const nextCurrent = night < 5 ? night + 1 : 5;
    const next: SaveData = {
      ...prev,
      unlockedNight: nextUnlocked,
      currentNight: nextCurrent,
      extraNightUnlocked: prev.extraNightUnlocked || night >= 5,
      completedGame: prev.completedGame || night >= 5,
    };
    saveRef.current = next;
    setSave(next);
    persistSaveData(next);
  }, []);

  // Montar el motor 3D una única vez (evita recrear WebGL con re-renders)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const audio = new HorrorAudioEngine();
    audio.setVolume(saveRef.current.options.volume);
    audio.setMuted(saveRef.current.options.muted);
    audioRef.current = audio;

    const engine = new ShelterGameEngine(container, audio, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onUnlockAchievement: handleUnlockAchievement,
      onNightComplete: handleNightComplete,
      onContextLost: () => setContextLost(true),
    });
    engine.setOptions(saveRef.current.options);
    engine.setPhase('title');
    engineRef.current = engine;

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, [handleNightComplete, handleUnlockAchievement]);

  // Movimiento panorámico de cabeza en la oficina con el ratón
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!engineRef.current || hud.phase !== 'playing' || hud.monitorOpen) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      engineRef.current.setLookInput(nx);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [hud.phase, hud.monitorOpen]);

  // Controles de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const k = e.key.toLowerCase();

      if (k === 'm') {
        const nextOpts: GameOptions = {
          ...saveRef.current.options,
          muted: !saveRef.current.options.muted,
        };
        const nextSave = { ...saveRef.current, options: nextOpts };
        saveRef.current = nextSave;
        setSave(nextSave);
        persistSaveData(nextSave);
        engine.setOptions(nextOpts);
        return;
      }

      if (hud.phase === 'playing') {
        if (k === 'escape') {
          engine.setPhase('paused');
        } else if (k === 'a') {
          engine.toggleLeftDoor();
        } else if (k === 'd') {
          engine.toggleRightDoor();
        } else if (k === 'q') {
          engine.toggleLeftLight();
        } else if (k === 'e') {
          engine.toggleRightLight();
        } else if (k === 'w') {
          engine.toggleVent();
        } else if (k === ' ' || k === 's') {
          e.preventDefault();
          engine.toggleMonitor();
        } else if (/^[1-8]$/.test(k)) {
          const cam = CAMERAS[Number(k) - 1];
          if (cam) engine.selectCamera(cam.id);
        }
      } else if (hud.phase === 'paused' && k === 'escape') {
        engine.resumeGame();
      } else if (hud.phase === 'title' && e.key === 'Enter') {
        launchNightWithIntro(saveRef.current.currentNight);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleUpdateOptions = useCallback((opts: GameOptions) => {
    const next: SaveData = { ...saveRef.current, options: opts };
    saveRef.current = next;
    setSave(next);
    persistSaveData(next);
    engineRef.current?.setOptions(opts);
  }, []);

  const launchNightWithIntro = useCallback((nightNum: number, custom?: CustomDifficulty) => {
    audioRef.current?.unlock();
    audioRef.current?.stopMusicBox();
    pendingLaunchRef.current = { night: nightNum, custom };
    const script = NIGHT_SCRIPTS[Math.min(6, Math.max(1, nightNum))];
    setIntroText({
      title: custom ? 'Modo Personalizado' : `${script.title}. 12:00 AM`,
      subtitle: custom ? 'Ajuste manual (0–20)' : script.subtitle,
    });
    engineRef.current?.setPhase('night_intro');
    window.setTimeout(() => {
      setIntroText(null);
      const pending = pendingLaunchRef.current;
      if (pending && engineRef.current) {
        engineRef.current.startNight(pending.night, pending.custom);
      }
    }, 2400);
  }, []);

  const handleNewGame = () => {
    const next: SaveData = { ...saveRef.current, currentNight: 1 };
    saveRef.current = next;
    setSave(next);
    persistSaveData(next);
    launchNightWithIntro(1);
  };

  const handleReturnTitle = () => {
    engineRef.current?.setPhase('title');
  };

  const handleVictoryContinue = () => {
    if (hud.isCustomNight) {
      handleReturnTitle();
      return;
    }
    if (hud.night >= 1 && hud.night <= 4) {
      engineRef.current?.setPhase('minigame');
    } else if (hud.night === 5) {
      engineRef.current?.setPhase('ending_scene');
    } else {
      handleReturnTitle();
    }
  };

  const handleMinigameDone = () => {
    const nextNight = Math.min(5, hud.night + 1);
    launchNightWithIntro(nextNight);
  };

  const grainOpacity = save.options.vhsGrain;

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {/* Contenedor aislado del Canvas WebGL 3D */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Capas atmosféricas VHS (sin backdrop-filter) */}
      <div className="fixed inset-0 z-10 pointer-events-none vhs-scanlines opacity-55" />
      <div
        className="fixed inset-0 z-10 pointer-events-none vhs-noise-layer"
        style={{ opacity: grainOpacity * 0.48 }}
      />
      <div className="fixed inset-0 z-10 pointer-events-none vhs-vignette" />
      <div
        className="fixed left-0 right-0 h-16 z-10 pointer-events-none animate-vhs-roll bg-white/[0.03]"
        style={{ opacity: grainOpacity }}
      />

      {/* Aviso de WebGL perdido */}
      {contextLost && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 text-center">
          <AlertTriangle className="w-10 h-10 text-red-500 mb-3" />
          <p className="text-zinc-200">Se perdió el contexto gráfico 3D. Recarga la página para continuar.</p>
        </div>
      )}

      {/* Notificación breve de logro */}
      {toastAchievement && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-zinc-950 border border-amber-500 px-4 py-2 text-amber-200 text-xs pointer-events-none">
          <Award className="w-4 h-4 text-amber-400" />
          <span>Logro desbloqueado: {toastAchievement}</span>
        </div>
      )}

      {/* Pantalla de Inicio */}
      {hud.phase === 'title' && (
        <TitleScreen
          save={save}
          onNewGame={handleNewGame}
          onContinue={(n) => launchNightWithIntro(n)}
          onStartExtra={() => launchNightWithIntro(6)}
          onStartCustom={(diff) => launchNightWithIntro(5, diff)}
          onUpdateOptions={handleUpdateOptions}
        />
      )}

      {/* Transición de inicio de noche ("Noche X. 12:00 AM") */}
      {hud.phase === 'night_intro' && introText && (
        <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center text-center px-6">
          <div className="font-vhs text-5xl sm:text-7xl text-white tracking-widest animate-vhs-flicker">
            {introText.title}
          </div>
          <div className="font-vhs text-2xl sm:text-3xl text-zinc-400 mt-2 tracking-wider">
            {introText.subtitle}
          </div>
        </div>
      )}

      {/* Gameplay HUD */}
      {hud.phase === 'playing' && (
        <>
          <GameHUD
            hud={hud}
            muted={save.options.muted}
            showSubtitles={save.options.showSubtitles}
            onToggleLeftDoor={() => engineRef.current?.toggleLeftDoor()}
            onToggleRightDoor={() => engineRef.current?.toggleRightDoor()}
            onToggleLeftLight={() => engineRef.current?.toggleLeftLight()}
            onToggleRightLight={() => engineRef.current?.toggleRightLight()}
            onToggleVent={() => engineRef.current?.toggleVent()}
            onToggleMonitor={() => engineRef.current?.toggleMonitor()}
            onSkipPhone={() => engineRef.current?.skipPhoneCall()}
            onToggleMute={() =>
              handleUpdateOptions({ ...save.options, muted: !save.options.muted })
            }
            onPause={() => engineRef.current?.setPhase('paused')}
          />

          {hud.monitorOpen && (
            <CameraMonitor
              hud={hud}
              onSelectCamera={(id) => engineRef.current?.selectCamera(id)}
              onRebootCamera={() => engineRef.current?.rebootActiveCamera()}
              onCloseMonitor={() => engineRef.current?.toggleMonitor()}
            />
          )}
        </>
      )}

      {/* Parpadeo de Jumpscare */}
      {hud.phase === 'jumpscare' && (
        <div className="fixed inset-0 z-30 pointer-events-none bg-red-600/20 animate-jumpscare flex items-end justify-center pb-14">
          <div className="font-vhs text-5xl text-white tracking-widest uppercase">
            {hud.jumpscareBy === 'bruno' && '¡BRUNO!'}
            {hud.jumpscareBy === 'luna' && '¡LUNA!'}
            {hud.jumpscareBy === 'ulises' && '¡ULISES!'}
            {hud.jumpscareBy === 'cuidador' && 'EL CUIDADOR'}
          </div>
        </div>
      )}

      {/* Congelación secreta de El Cuidador en CAM 06 */}
      {hud.phase === 'frozen' && (
        <div className="fixed inset-0 z-40 bg-black/82 flex flex-col items-center justify-center p-6 text-center">
          <div className="font-vhs text-5xl sm:text-7xl text-white tracking-[0.25em]">
            CONGELADO
          </div>
          <p className="text-sm text-zinc-400 mt-3 max-w-md">
            Miraste los ojos blancos de El Cuidador en la Cámara 6. El sistema no responde.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <button
              type="button"
              onClick={() => launchNightWithIntro(hud.night)}
              className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 border border-white text-white font-vhs text-2xl tracking-wider cursor-pointer hover:bg-zinc-800"
            >
              <RotateCcw className="w-4 h-4" />
              <span>REINICIAR NOCHE</span>
            </button>
            <button
              type="button"
              onClick={handleReturnTitle}
              className="flex items-center gap-2 px-5 py-2.5 border border-zinc-700 text-zinc-300 font-vhs text-2xl tracking-wider cursor-pointer hover:text-white"
            >
              <Home className="w-4 h-4" />
              <span>INICIO</span>
            </button>
          </div>
        </div>
      )}

      {/* Pausa */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-40 bg-black/82 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="font-vhs text-6xl text-white tracking-widest">PAUSA</h2>
          <p className="text-xs text-zinc-400 mt-1 mb-8">
            {hud.nightTitle} · {hud.hour === 0 ? '12:00 AM' : `${hud.hour}:00 AM`}
          </p>
          <div className="flex flex-col gap-3 w-64">
            <button
              type="button"
              onClick={() => engineRef.current?.resumeGame()}
              className="flex items-center justify-center gap-2 py-3 bg-zinc-100 text-black font-vhs text-2xl tracking-widest hover:bg-white cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>REANUDAR</span>
            </button>
            <button
              type="button"
              onClick={() => launchNightWithIntro(hud.night)}
              className="flex items-center justify-center gap-2 py-2.5 border border-zinc-600 text-zinc-200 font-vhs text-2xl tracking-widest hover:border-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>REINTENTAR</span>
            </button>
            <button
              type="button"
              onClick={handleReturnTitle}
              className="flex items-center justify-center gap-2 py-2.5 border border-zinc-800 text-zinc-400 font-vhs text-2xl tracking-widest hover:text-white cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>MENÚ PRINCIPAL</span>
            </button>
          </div>
        </div>
      )}

      {/* Game Over */}
      {hud.phase === 'game_over' && (
        <div className="fixed inset-0 z-40 bg-black/92 flex flex-col items-center justify-center p-6 text-center">
          <h2 className="font-display text-6xl sm:text-7xl font-bold text-red-600 tracking-widest">
            GAME OVER
          </h2>
          <p className="font-vhs text-2xl text-zinc-300 mt-3 tracking-wider">
            {hud.jumpscareBy === 'bruno' && 'Bruno entró por la puerta izquierda.'}
            {hud.jumpscareBy === 'luna' && 'Luna descendió por el ducto de ventilación.'}
            {hud.jumpscareBy === 'ulises' && 'Miraste a los ojos de Ulises en la ventana.'}
            {hud.jumpscareBy === 'cuidador' && 'Se acabó la energía. El Cuidador te encontró.'}
          </p>
          <div className="mt-8 flex items-center gap-4">
            <button
              type="button"
              onClick={() => launchNightWithIntro(hud.night)}
              className="flex items-center gap-2 px-6 py-3 bg-red-800 hover:bg-red-700 text-white font-vhs text-2xl tracking-widest cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>REINTENTAR</span>
            </button>
            <button
              type="button"
              onClick={handleReturnTitle}
              className="flex items-center gap-2 px-5 py-3 border border-zinc-700 text-zinc-300 hover:text-white font-vhs text-2xl tracking-widest cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>INICIO</span>
            </button>
          </div>
        </div>
      )}

      {/* Victoria 6:00 AM */}
      {hud.phase === 'victory_6am' && (
        <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center p-6 text-center">
          <div className="font-vhs text-8xl sm:text-9xl text-zinc-100 tracking-widest tabular-nums">
            6:00 AM
          </div>
          <p className="font-vhs text-3xl text-emerald-400 mt-2 tracking-wider">
            {hud.nightTitle} completada
          </p>
          <p className="text-xs text-zinc-400 mt-4">
            Sobreviviste otro turno en Patitas Felices.
          </p>
          <button
            type="button"
            onClick={handleVictoryContinue}
            className="mt-8 px-8 py-3 bg-zinc-100 text-black font-vhs text-2xl tracking-widest hover:bg-white cursor-pointer"
          >
            {hud.isCustomNight
              ? 'VOLVER AL MENÚ'
              : hud.night === 5
                ? 'VER FINAL'
                : hud.night <= 4
                  ? 'CONTINUAR'
                  : 'VOLVER AL MENÚ'}
          </button>
        </div>
      )}

      {/* Minijuegos en 8 bits entre noches */}
      {hud.phase === 'minigame' && audioRef.current && (
        <Minigame8Bit
          nightCompleted={hud.night}
          audio={audioRef.current}
          onFinish={handleMinigameDone}
        />
      )}

      {/* Escena final de Noche 5 */}
      {hud.phase === 'ending_scene' && (
        <EndingScene
          onProceedToCredits={() => engineRef.current?.setPhase('credits')}
        />
      )}

      {/* Créditos con lore */}
      {hud.phase === 'credits' && (
        <CreditsScreen
          onTriggerPostCreditsScare={() =>
            engineRef.current?.setPhase('post_credits_scare')
          }
        />
      )}

      {/* Último susto tras los créditos */}
      {hud.phase === 'post_credits_scare' && (
        <div className="fixed inset-0 z-50 bg-black/45 flex flex-col items-center justify-end pb-16 pointer-events-auto animate-jumpscare">
          <p className="font-vhs text-3xl text-red-400 tracking-widest">
            *ronroneo grave en la oscuridad*
          </p>
          <button
            type="button"
            onClick={handleReturnTitle}
            className="mt-5 px-6 py-2.5 border border-zinc-400 bg-black/90 text-white font-vhs text-2xl tracking-widest cursor-pointer hover:bg-zinc-900"
          >
            VOLVER AL INICIO
          </button>
        </div>
      )}
    </div>
  );
}
