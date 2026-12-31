import React, { useEffect, useState } from 'react';
import {
  ACHIEVEMENTS,
  CustomDifficulty,
  GameOptions,
  SaveData,
} from '../types/game';
import { Award, Lock, Play, Settings, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  save: SaveData;
  onNewGame: () => void;
  onContinue: (night: number) => void;
  onStartExtra: () => void;
  onStartCustom: (diff: CustomDifficulty) => void;
  onUpdateOptions: (opts: GameOptions) => void;
}

type ModalKind = 'none' | 'continue' | 'options' | 'custom' | 'achievements';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  onNewGame,
  onContinue,
  onStartExtra,
  onStartCustom,
  onUpdateOptions,
}) => {
  const [modal, setModal] = useState<ModalKind>('none');
  const [customDiff, setCustomDiff] = useState<CustomDifficulty>({
    bruno: 8,
    luna: 8,
    ulises: 6,
    cuidador: 4,
  });
  const [flashFace, setFlashFace] = useState<null | 'bruno' | 'luna' | 'ulises'>(null);

  // Cada pocos segundos parpadea la pantalla y aparece el rostro con ojos brillantes
  useEffect(() => {
    const id = window.setInterval(() => {
      const roll = Math.random();
      if (roll < 0.42) {
        const faces: Array<'bruno' | 'luna' | 'ulises'> = ['bruno', 'luna', 'ulises'];
        setFlashFace(faces[Math.floor(Math.random() * faces.length)]);
        window.setTimeout(() => setFlashFace(null), 150);
      }
    }, 3800);
    return () => window.clearInterval(id);
  }, []);

  const eyeColor =
    flashFace === 'luna'
      ? '#76ff03'
      : flashFace === 'ulises'
        ? '#ffd600'
        : '#ff8f00';

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-20 pointer-events-none">
      {/* Flash fugaz de ojos brillantes en la pantalla de inicio */}
      {flashFace && (
        <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center bg-black/55">
          <div className="flex flex-col items-center gap-6 animate-jumpscare">
            <div className="flex items-center gap-16">
              <div
                className="w-10 h-10 rounded-full"
                style={{
                  backgroundColor: eyeColor,
                  boxShadow: `0 0 42px ${eyeColor}, 0 0 90px ${eyeColor}`,
                }}
              />
              <div
                className="w-10 h-10 rounded-full"
                style={{
                  backgroundColor: eyeColor,
                  boxShadow: `0 0 42px ${eyeColor}, 0 0 90px ${eyeColor}`,
                }}
              />
            </div>
            {flashFace === 'luna' && (
              <div className="w-48 h-3 border-b-4 border-zinc-200 rounded-b-full opacity-85" />
            )}
          </div>
        </div>
      )}

      {/* Encabezado VHS minimalista */}
      <div className="flex items-start justify-between relative z-20">
        <div className="text-xs tracking-[0.28em] text-zinc-400 font-vhs text-lg">
          REC · 1994
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() =>
              onUpdateOptions({ ...save.options, muted: !save.options.muted })
            }
            className="pointer-events-auto flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 border border-zinc-700/80 bg-black/75 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
            aria-label={save.options.muted ? 'Activar audio' : 'Silenciar audio'}
          >
            {save.options.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="whitespace-nowrap">{save.options.muted ? 'Audio apagado' : 'Audio'}</span>
          </button>
        </div>
      </div>

      {/* Título principal y menú (lado izquierdo sobre espacio calmado) */}
      <div className="relative z-20 max-w-xl xl:max-w-2xl my-auto">
        <div className="animate-vhs-flicker">
          <h1
            className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold uppercase tracking-tight text-zinc-100 leading-[0.94]"
            style={{ textShadow: '3px 0 rgba(220,38,38,0.45), -2px 0 rgba(34,197,94,0.3)' }}
          >
            Noches en el Refugio
          </h1>
          <p className="font-vhs text-3xl sm:text-4xl lg:text-5xl text-red-500 mt-2 tracking-wider">
            “Patitas Felices”
          </p>
        </div>

        <nav className="mt-8 lg:mt-12 flex flex-col items-start gap-3 lg:gap-3.5 pointer-events-auto">
          <button
            type="button"
            onClick={onNewGame}
            className="group flex items-center gap-3 text-xl md:text-2xl font-vhs tracking-widest text-white hover:text-red-400 transition-colors cursor-pointer py-1"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>NUEVO JUEGO</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('continue')}
            className="group flex items-center gap-3 text-xl md:text-2xl font-vhs tracking-widest text-zinc-200 hover:text-amber-300 transition-colors cursor-pointer py-1"
          >
            <span className="w-5 text-center">▶</span>
            <span>
              CONTINUAR <span className="text-zinc-500 text-lg">(Noche {save.currentNight})</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (save.extraNightUnlocked) onStartExtra();
            }}
            disabled={!save.extraNightUnlocked}
            className={`group flex items-center gap-3 text-xl md:text-2xl font-vhs tracking-widest transition-colors py-1 ${
              save.extraNightUnlocked
                ? 'text-red-400 hover:text-red-300 cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            {save.extraNightUnlocked ? (
              <span className="w-5 text-center">▶</span>
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>NOCHE EXTRA</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('custom')}
            className="group flex items-center gap-3 text-lg md:text-xl font-vhs tracking-widest text-zinc-300 hover:text-emerald-300 transition-colors cursor-pointer py-1"
          >
            <Sliders className="w-4 h-4" />
            <span>MODO PERSONALIZADO</span>
          </button>

          <div className="flex items-center gap-6 mt-1">
            <button
              type="button"
              onClick={() => setModal('options')}
              className="flex items-center gap-2 text-lg font-vhs tracking-widest text-zinc-400 hover:text-white transition-colors cursor-pointer py-1"
            >
              <Settings className="w-4 h-4" />
              <span>OPCIONES</span>
            </button>
            <button
              type="button"
              onClick={() => setModal('achievements')}
              className="flex items-center gap-2 text-lg font-vhs tracking-widest text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer py-1"
            >
              <Award className="w-4 h-4" />
              <span>LOGROS ({save.achievements.length}/{ACHIEVEMENTS.length})</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Línea única de controles al pie */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
        <span>Daniel Reyes · Turno 12:00 AM – 6:00 AM</span>
        <span>A/D Puertas · Q/E Luces · W Ducto · Espacio Monitor · 1–8 Cámaras</span>
      </div>

      {/* Modales internos (sin backdrop-blur sobre WebGL) */}
      {modal !== 'none' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4 pointer-events-auto">
          <div className="w-full max-w-md lg:max-w-lg border border-zinc-700 bg-zinc-950 p-6 lg:p-7 text-zinc-200">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <h2 className="font-vhs text-2xl tracking-widest uppercase text-white">
                {modal === 'continue' && 'Seleccionar Noche'}
                {modal === 'options' && 'Opciones VHS'}
                {modal === 'custom' && 'Modo Personalizado (0–20)'}
                {modal === 'achievements' && 'Logros del Refugio'}
              </h2>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modal === 'continue' && (
              <div className="mt-5 grid grid-cols-1 gap-2.5">
                {[1, 2, 3, 4, 5].map((n) => {
                  const locked = n > save.unlockedNight;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        setModal('none');
                        onContinue(n);
                      }}
                      className={`flex items-center justify-between px-4 py-3 border text-left transition-colors ${
                        locked
                          ? 'border-zinc-800 text-zinc-600 cursor-not-allowed'
                          : 'border-zinc-700 text-zinc-100 hover:border-red-500 hover:bg-red-950/25 cursor-pointer'
                      }`}
                    >
                      <span className="font-vhs text-2xl tracking-wider">
                        Noche {n} · 12:00 AM
                      </span>
                      {locked ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <span className="text-xs text-zinc-400">Iniciar</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {modal === 'options' && (
              <div className="mt-5 space-y-5 text-sm">
                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Volumen general</span>
                    <span className="tabular-nums text-zinc-400">
                      {Math.round(save.options.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.options.volume}
                    onChange={(e) =>
                      onUpdateOptions({
                        ...save.options,
                        volume: Number(e.target.value),
                      })
                    }
                    className="w-full accent-red-500"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span>Grano y estática VHS</span>
                    <span className="tabular-nums text-zinc-400">
                      {Math.round(save.options.vhsGrain * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.options.vhsGrain}
                    onChange={(e) =>
                      onUpdateOptions({
                        ...save.options,
                        vhsGrain: Number(e.target.value),
                      })
                    }
                    className="w-full accent-red-500"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <span>Resolución retro 3D (estilo VHS)</span>
                  <input
                    type="checkbox"
                    checked={save.options.lowResMode}
                    onChange={(e) =>
                      onUpdateOptions({
                        ...save.options,
                        lowResMode: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-red-500"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <span>Subtítulos y pistas de sonido</span>
                  <input
                    type="checkbox"
                    checked={save.options.showSubtitles}
                    onChange={(e) =>
                      onUpdateOptions({
                        ...save.options,
                        showSubtitles: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-red-500"
                  />
                </label>
              </div>
            )}

            {modal === 'custom' && (
              <div className="mt-5 space-y-4 text-sm">
                {(
                  [
                    { key: 'bruno', label: 'Bruno (Perro Guardián)' },
                    { key: 'luna', label: 'Luna (Gata Sombra)' },
                    { key: 'ulises', label: 'Ulises (Búho Vigía)' },
                    { key: 'cuidador', label: 'El Cuidador (Secreto)' },
                  ] as const
                ).map(({ key, label }) => (
                  <label key={key} className="block">
                    <div className="flex justify-between mb-1">
                      <span>{label}</span>
                      <span className="tabular-nums font-bold text-red-400">
                        {customDiff[key]} / 20
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={1}
                      value={customDiff[key]}
                      onChange={(e) =>
                        setCustomDiff((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-red-500"
                    />
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    onStartCustom(customDiff);
                  }}
                  className="w-full mt-2 py-3 bg-red-800 hover:bg-red-700 text-white font-vhs text-2xl tracking-widest cursor-pointer transition-colors"
                >
                  INICIAR NOCHE PERSONALIZADA
                </button>
              </div>
            )}

            {modal === 'achievements' && (
              <div className="mt-4 space-y-3 max-h-80 overflow-y-auto pr-1">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = save.achievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-3 border ${
                        unlocked
                          ? 'border-amber-600/70 bg-amber-950/20'
                          : 'border-zinc-800 bg-zinc-900/40 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-semibold">
                        <span className={unlocked ? 'text-amber-300' : 'text-zinc-400'}>
                          {ach.title}
                        </span>
                        <span className="text-xs font-normal text-zinc-500">
                          {unlocked ? 'Desbloqueado' : 'Bloqueado'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">{ach.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
