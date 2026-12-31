import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="pointer-events-auto flex items-center gap-2 px-3 py-2 text-xs text-red-200 border border-red-700/80 bg-red-950/60 hover:bg-red-900/70 hover:text-white transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span className="whitespace-nowrap">Instalar juego</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="pointer-events-auto flex items-center gap-2 px-3 py-2 text-xs text-zinc-200 border border-zinc-700/80 bg-black/75 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span className="whitespace-nowrap">Instalar</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pointer-events-auto">
            <div className="w-full max-w-sm border border-zinc-700 bg-zinc-950 p-5 text-zinc-200">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <h3 className="font-vhs text-2xl tracking-wider text-white">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-xs text-zinc-300 leading-relaxed">
                1. Pulsa el botón <strong>Compartir</strong> en Safari.<br />
                2. Selecciona <strong>Añadir a pantalla de inicio</strong>.<br />
                3. Ábrelo desde tu pantalla para jugar a pantalla completa.
              </p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-4 w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
