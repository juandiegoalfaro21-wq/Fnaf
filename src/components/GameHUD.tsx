import React from 'react';
import { HUDState } from '../types/game';
import {
  BatteryCharging,
  DoorClosed,
  DoorOpen,
  Lightbulb,
  Monitor,
  Pause,
  Phone,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';

interface GameHUDProps {
  hud: HUDState;
  muted: boolean;
  showSubtitles: boolean;
  onToggleLeftDoor: () => void;
  onToggleRightDoor: () => void;
  onToggleLeftLight: () => void;
  onToggleRightLight: () => void;
  onToggleVent: () => void;
  onToggleMonitor: () => void;
  onSkipPhone: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  showSubtitles,
  onToggleLeftDoor,
  onToggleRightDoor,
  onToggleLeftLight,
  onToggleRightLight,
  onToggleVent,
  onToggleMonitor,
  onSkipPhone,
  onToggleMute,
  onPause,
}) => {
  const hourLabel = hud.hour === 0 ? '12:00 AM' : `${hud.hour}:00 AM`;
  const usageColor = (bar: number) => {
    if (bar >= 4) return 'bg-red-500';
    if (bar === 3) return 'bg-amber-400';
    return 'bg-emerald-400';
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none">
      {/* Superior Izquierda: Reloj y Noche */}
      <div className="absolute top-4 left-5 lg:top-6 lg:left-8 flex flex-col gap-0.5">
        <div className="font-vhs text-4xl lg:text-5xl leading-none text-white tabular-nums tracking-wider">
          {hourLabel}
        </div>
        <div className="text-xs lg:text-sm text-zinc-400 tracking-wider">
          {hud.nightTitle} · {hud.nightSubtitle}
        </div>
      </div>

      {/* Superior Derecha: Batería, Consumo y Controles */}
      <div className="absolute top-4 right-5 lg:top-6 lg:right-8 flex items-start gap-4 lg:gap-6">
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5 font-vhs text-3xl lg:text-4xl leading-none tabular-nums text-white">
            <BatteryCharging
              className={`w-5 h-5 ${
                hud.battery <= 20
                  ? 'text-red-500'
                  : hud.battery <= 42
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            />
            <span>{hud.battery}%</span>
          </div>
          <div className="flex items-center justify-end gap-1 mt-1.5">
            <span className="text-[10px] text-zinc-500 mr-1">USO</span>
            {[1, 2, 3, 4, 5].map((b) => (
              <div
                key={b}
                className={`w-2.5 h-3 border border-zinc-700 ${
                  b <= hud.usageBars ? usageColor(b) : 'bg-zinc-900'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 bg-black/75 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="p-2 bg-black/75 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
            aria-label="Pausar"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Teléfono / Transcripción de la llamada de las 12:00 AM */}
      {(hud.phoneRinging || hud.phoneActive) && showSubtitles && (
        <div className="absolute top-18 left-1/2 -translate-x-1/2 w-[min(92vw,580px)] bg-black/86 border border-zinc-700 px-4 py-2.5 pointer-events-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <Phone className="w-3.5 h-3.5" />
              <span>
                {hud.phoneRinging
                  ? 'Teléfono sonando (12:00 AM)...'
                  : 'Grabación telefónica'}
              </span>
            </div>
            <button
              type="button"
              onClick={onSkipPhone}
              className="text-[11px] text-zinc-400 hover:text-white cursor-pointer underline"
            >
              Omitir llamada
            </button>
          </div>
          {hud.phoneActive && (
            <p className="text-sm text-zinc-100 mt-1.5 leading-snug">
              {hud.phoneLines[hud.phoneLineIndex]}
            </p>
          )}
        </div>
      )}

      {/* Pistas sonoras breves (para juego accesible / silencioso) */}
      {hud.activeCue && showSubtitles && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-black/80 border border-zinc-700/80 px-3.5 py-1 text-xs text-amber-200 tracking-wide">
          {hud.activeCue.text}
        </div>
      )}

      {/* Advertencias críticas en oficina */}
      {!hud.monitorOpen && hud.ulisesBlackout && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/85 border border-yellow-500/80 px-4 py-2 font-vhs text-2xl text-yellow-300 tracking-wider">
          ULISES APAGÓ LAS LUCES Y CÁMARAS…
        </div>
      )}

      {/* Controles laterales de oficina (ocultos cuando el monitor está abierto) */}
      {!hud.monitorOpen && (
        <>
          {/* Panel Izquierdo: Puerta + Luz */}
          <div className="absolute left-3 sm:left-5 lg:left-8 top-1/2 -translate-y-1/2 flex flex-col gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onToggleLeftDoor}
              className={`flex flex-col items-center justify-center w-20 lg:w-24 xl:w-28 py-2.5 lg:py-3.5 border text-xs cursor-pointer transition-colors ${
                hud.leftDoorClosed
                  ? 'bg-red-900/90 border-red-400 text-white'
                  : 'bg-black/80 border-zinc-600 text-zinc-200 hover:border-white'
              }`}
            >
              {hud.leftDoorClosed ? (
                <DoorClosed className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              ) : (
                <DoorOpen className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              )}
              <span className="font-vhs text-lg lg:text-2xl leading-none">PUERTA I</span>
              <span className="text-[10px] lg:text-xs text-zinc-400 mt-0.5">[A]</span>
            </button>

            <button
              type="button"
              onClick={onToggleLeftLight}
              disabled={hud.leftLightBurned}
              className={`flex flex-col items-center justify-center w-20 lg:w-24 xl:w-28 py-2.5 lg:py-3.5 border text-xs transition-colors ${
                hud.leftLightBurned
                  ? 'bg-zinc-950 border-zinc-800 text-zinc-600 cursor-not-allowed'
                  : hud.leftLightOn
                    ? 'bg-amber-700/90 border-amber-300 text-white cursor-pointer'
                    : 'bg-black/80 border-zinc-600 text-zinc-200 hover:border-amber-300 cursor-pointer'
              }`}
            >
              <Lightbulb className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              <span className="font-vhs text-lg lg:text-2xl leading-none">
                {hud.leftLightBurned ? 'FUNDIDA' : 'LUZ I'}
              </span>
              {!hud.leftLightBurned && (
                <span className="text-[10px] lg:text-xs text-zinc-400 mt-0.5 tabular-nums">
                  [Q] {hud.leftLightHeat}%
                </span>
              )}
            </button>
          </div>

          {/* Panel Derecho: Puerta + Luz */}
          <div className="absolute right-3 sm:right-5 lg:right-8 top-1/2 -translate-y-1/2 flex flex-col gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onToggleRightDoor}
              className={`flex flex-col items-center justify-center w-20 lg:w-24 xl:w-28 py-2.5 lg:py-3.5 border text-xs cursor-pointer transition-colors ${
                hud.rightDoorClosed
                  ? 'bg-red-900/90 border-red-400 text-white'
                  : 'bg-black/80 border-zinc-600 text-zinc-200 hover:border-white'
              }`}
            >
              {hud.rightDoorClosed ? (
                <DoorClosed className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              ) : (
                <DoorOpen className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              )}
              <span className="font-vhs text-lg lg:text-2xl leading-none">PUERTA D</span>
              <span className="text-[10px] lg:text-xs text-zinc-400 mt-0.5">[D]</span>
            </button>

            <button
              type="button"
              onClick={onToggleRightLight}
              disabled={hud.rightLightBurned}
              className={`flex flex-col items-center justify-center w-20 lg:w-24 xl:w-28 py-2.5 lg:py-3.5 border text-xs transition-colors ${
                hud.rightLightBurned
                  ? 'bg-zinc-950 border-zinc-800 text-zinc-600 cursor-not-allowed'
                  : hud.rightLightOn
                    ? 'bg-amber-700/90 border-amber-300 text-white cursor-pointer'
                    : 'bg-black/80 border-zinc-600 text-zinc-200 hover:border-amber-300 cursor-pointer'
              }`}
            >
              <Lightbulb className="w-5 h-5 lg:w-6 lg:h-6 mb-1" />
              <span className="font-vhs text-lg lg:text-2xl leading-none">
                {hud.rightLightBurned ? 'FUNDIDA' : 'LUZ D'}
              </span>
              {!hud.rightLightBurned && (
                <span className="text-[10px] lg:text-xs text-zinc-400 mt-0.5 tabular-nums">
                  [E] {hud.rightLightHeat}%
                </span>
              )}
            </button>
          </div>

          {/* Barra Inferior Central: Ducto (Compuerta) + Monitor */}
          <div className="absolute bottom-5 lg:bottom-7 left-1/2 -translate-x-1/2 flex items-center gap-3 lg:gap-4 pointer-events-auto">
            <button
              type="button"
              onClick={onToggleVent}
              className={`flex items-center gap-2 px-4 lg:px-6 py-2 lg:py-2.5 border font-vhs text-2xl lg:text-3xl tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                hud.ventClosed
                  ? 'bg-emerald-900/90 border-emerald-400 text-white'
                  : 'bg-black/82 border-zinc-600 text-zinc-200 hover:border-emerald-300'
              }`}
            >
              <Wind className="w-5 h-5" />
              <span>{hud.ventClosed ? 'DUCTO CERRADO [W]' : 'CERRAR DUCTO [W]'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMonitor}
              className="flex items-center gap-2 px-5 lg:px-7 py-2 lg:py-2.5 bg-black/85 border border-zinc-400 text-white hover:bg-zinc-900 font-vhs text-2xl lg:text-3xl tracking-wider cursor-pointer transition-colors whitespace-nowrap"
            >
              <Monitor className="w-5 h-5" />
              <span>MONITOR [ESPACIO]</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
