import React from 'react';
import { CAMERAS, CameraId, HUDState } from '../types/game';
import { AlertTriangle, RotateCw, Volume2 } from 'lucide-react';

interface CameraMonitorProps {
  hud: HUDState;
  onSelectCamera: (id: CameraId) => void;
  onRebootCamera: () => void;
  onCloseMonitor: () => void;
}

export const CameraMonitor: React.FC<CameraMonitorProps> = ({
  hud,
  onSelectCamera,
  onRebootCamera,
  onCloseMonitor,
}) => {
  const activeDef = CAMERAS.find((c) => c.id === hud.activeCamera) ?? CAMERAS[0];
  const isFailed = hud.cameraFailed[hud.activeCamera];
  const isKitchen = activeDef.audioOnly;

  // Etiquetas discretas de qué se escucha/detecta en la cámara actual
  const presenceLabels: string[] = [];
  if (hud.locations.bruno === hud.activeCamera) presenceLabels.push('Bruno');
  if (hud.locations.luna === hud.activeCamera) presenceLabels.push('Luna (Quieta mientras la miras)');
  if (hud.locations.ulises === hud.activeCamera) presenceLabels.push('Ulises');

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {/* Marco fino CRT verde/gris */}
      <div className="absolute inset-3 sm:inset-5 border border-zinc-400/35" />

      {/* Encabezado de cámara */}
      <div className="absolute top-6 left-7 right-7 flex items-start justify-between">
        <div className="bg-black/75 border border-zinc-600/60 px-3 py-1.5">
          <div className="font-vhs text-2xl text-emerald-300 tracking-wider leading-none">
            {activeDef.code} · {activeDef.name}
          </div>
          {hud.noteWhisper && (
            <div className="text-xs text-red-400 mt-1">
              Nota en pared: “{hud.noteWhisper}”
            </div>
          )}
        </div>

        <div className="bg-black/75 border border-zinc-600/60 px-3 py-1.5 text-right">
          <div className="font-vhs text-xl text-zinc-200 tracking-wider">
            SISTEMA CCTV · 1994
          </div>
          {presenceLabels.length > 0 && !isFailed && !isKitchen && (
            <div className="text-xs text-amber-300 mt-0.5">
              En cuadro: {presenceLabels.join(' · ')}
            </div>
          )}
        </div>
      </div>

      {/* Advertencia de El Cuidador si lo miras en CAM 06 */}
      {hud.activeCamera === 'cam6' && hud.cuidadorInCam6 && !isFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="bg-black/80 border border-white/60 px-5 py-2 text-center">
            <div className="font-vhs text-3xl text-white tracking-widest">
              NO MIRES SUS OJOS
            </div>
            <div className="w-48 h-1.5 bg-zinc-800 mt-2">
              <div
                className="h-full bg-white transition-all duration-75"
                style={{ width: `${Math.round(hud.cuidadorStareProgress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Aviso si Bruno está en CAM 04 (avanza más rápido si lo ves ahí) */}
      {hud.activeCamera === 'cam4' && hud.locations.bruno === 'cam4' && !isFailed && (
        <div className="absolute top-24 left-7 bg-red-950/85 border border-red-600/80 px-3 py-1 text-xs text-red-200">
          Advertencia: Bruno te escucha y acelera si lo observas en el pasillo.
        </div>
      )}

      {/* Pantalla de Cocina (solo audio) */}
      {isKitchen && !isFailed && (
        <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center text-zinc-300 pointer-events-none">
          <Volume2 className="w-12 h-12 text-zinc-400 mb-3" />
          <div className="font-vhs text-4xl tracking-widest text-zinc-100">
            CÁMARA DESACTIVADA · SOLO AUDIO
          </div>
          <p className="text-xs text-zinc-500 mt-2">
            Cocina de Patitas Felices — Escuchando micrófono ambiental
          </p>
          <div className="mt-6 flex items-end gap-1.5 h-16">
            {Array.from({ length: 18 }).map((_, i) => {
              const active =
                hud.locations.bruno === 'cam3' || hud.kitchenNoiseLevel > 0.2;
              const h = active
                ? 14 + Math.abs(Math.sin(i * 1.9 + hud.hourProgress * 50)) * 46
                : 8 + (i % 3) * 4;
              return (
                <div
                  key={i}
                  className={`w-2 transition-all duration-100 ${
                    active ? 'bg-emerald-400' : 'bg-zinc-700'
                  }`}
                  style={{ height: `${h}px` }}
                />
              );
            })}
          </div>
          <div className="mt-4 text-xs text-emerald-300/90">
            {hud.locations.bruno === 'cam3'
              ? 'Actividad metálica detectada en la cocina.'
              : 'Silencio… solo el goteo del lavabo.'}
          </div>
        </div>
      )}

      {/* Falla de cámara */}
      {isFailed && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center pointer-events-auto">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-2" />
          <div className="font-vhs text-4xl tracking-widest text-red-400">
            SEÑAL PERDIDA
          </div>
          <p className="text-xs text-zinc-400 mt-1 mb-5">
            Falla de transmisión en {activeDef.name}
          </p>
          <button
            type="button"
            onClick={onRebootCamera}
            className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 border border-red-500 text-red-200 hover:bg-red-950/60 font-vhs text-2xl tracking-wider cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            <span>
              {hud.cameraRebootProgress > 0
                ? `REINICIANDO ${Math.round(hud.cameraRebootProgress * 100)}%`
                : 'REINICIAR CÁMARA'}
            </span>
          </button>
        </div>
      )}

      {/* Minimapa interactivo (esquina inferior derecha) */}
      <div className="absolute bottom-20 lg:bottom-8 right-6 lg:right-8 w-72 sm:w-80 lg:w-96 xl:w-[26rem] bg-black/82 border border-zinc-600/80 p-2.5 lg:p-3 pointer-events-auto">
        <div className="text-[10px] lg:text-xs text-zinc-400 tracking-widest mb-1.5 flex justify-between">
          <span>MAPA DEL REFUGIO</span>
          <span>TECLAS 1–8</span>
        </div>
        <div className="relative w-full h-36 lg:h-48 xl:h-52 border border-zinc-800 bg-zinc-950/90">
          {/* Oficina en el fondo */}
          <div
            className="absolute border border-amber-500/70 bg-amber-950/30 text-[9px] lg:text-[11px] text-amber-300 flex items-center justify-center"
            style={{ left: '38%', top: '78%', width: '24%', height: '18%' }}
          >
            OFICINA
          </div>

          {CAMERAS.map((cam, idx) => {
            const active = cam.id === hud.activeCamera;
            const failed = hud.cameraFailed[cam.id];
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                style={{
                  left: `${cam.mapX}%`,
                  top: `${cam.mapY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute px-1.5 lg:px-2 py-0.5 lg:py-1 text-[10px] lg:text-xs font-vhs tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-emerald-700 border-emerald-300 text-white z-10'
                    : failed
                      ? 'bg-red-950/90 border-red-600 text-red-300'
                      : 'bg-zinc-900 border-zinc-600 text-zinc-300 hover:border-white hover:text-white'
                }`}
              >
                {idx + 1}·{cam.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Botón rápido para bajar monitor */}
      <div className="absolute bottom-5 lg:bottom-8 left-1/2 -translate-x-1/2 pointer-events-auto">
        <button
          type="button"
          onClick={onCloseMonitor}
          className="px-6 lg:px-8 py-2 lg:py-2.5 bg-black/85 border border-emerald-400/70 text-emerald-200 hover:bg-emerald-950/60 font-vhs text-2xl lg:text-3xl tracking-widest cursor-pointer whitespace-nowrap"
        >
          BAJAR MONITOR [ESPACIO]
        </button>
      </div>
    </div>
  );
};
