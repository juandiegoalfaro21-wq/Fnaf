import React, { useEffect } from 'react';

interface EndingSceneProps {
  onProceedToCredits: () => void;
}

export const EndingScene: React.FC<EndingSceneProps> = ({ onProceedToCredits }) => {
  useEffect(() => {
    const id = window.setTimeout(onProceedToCredits, 6200);
    return () => window.clearTimeout(id);
  }, [onProceedToCredits]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-end pb-16 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-auto">
      <h2 className="font-vhs text-4xl sm:text-6xl text-zinc-100 tracking-widest text-center px-6">
        “Gracias por encontrarnos.”
      </h2>
      <p className="text-xs text-zinc-400 mt-3">
        Las luces de sus ojos se apagan sobre el escenario.
      </p>
      <button
        type="button"
        onClick={onProceedToCredits}
        className="mt-6 px-5 py-2 border border-zinc-600 text-zinc-200 hover:text-white hover:border-white text-xs tracking-widest cursor-pointer"
      >
        Ver créditos
      </button>
    </div>
  );
};

interface CreditsProps {
  onTriggerPostCreditsScare: () => void;
}

export const CreditsScreen: React.FC<CreditsProps> = ({
  onTriggerPostCreditsScare,
}) => {
  useEffect(() => {
    const id = window.setTimeout(onTriggerPostCreditsScare, 18000);
    return () => window.clearTimeout(id);
  }, [onTriggerPostCreditsScare]);

  return (
    <div className="fixed inset-0 z-40 bg-black overflow-hidden flex flex-col items-center">
      <div className="animate-credits text-center max-w-lg px-6 space-y-10 font-vhs">
        <div>
          <h2 className="text-5xl text-white tracking-widest">
            NOCHES EN EL REFUGIO
          </h2>
          <p className="text-3xl text-red-500 mt-1">“Patitas Felices”</p>
        </div>

        <div className="space-y-2 text-2xl text-zinc-300">
          <p className="text-zinc-500 text-xl">ARCHIVO POLICIAL · 1993–1994</p>
          <p>En 1993 desaparecieron tres niños durante una fiesta.</p>
          <p>La policía nunca encontró los cuerpos.</p>
          <p>El local cerró un año después.</p>
        </div>

        <div className="space-y-2 text-2xl text-zinc-200">
          <p>Bruno — El niño que quería volver a casa</p>
          <p>Luna — La niña que se escondió y nadie encontró</p>
          <p>Ulises — El niño que vio todo y no pudo hablar</p>
          <p className="text-red-400">El Cuidador — El dueño del refugio</p>
        </div>

        <div className="space-y-2 text-2xl text-zinc-400">
          <p>Protagonista: Daniel Reyes</p>
          <p>Turno completado: 12:00 AM – 6:00 AM</p>
          <p>Noche Extra desbloqueada</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onTriggerPostCreditsScare}
        className="fixed bottom-6 right-6 z-50 px-4 py-2 border border-zinc-700 bg-black/80 text-xs text-zinc-400 hover:text-white cursor-pointer"
      >
        Continuar
      </button>
    </div>
  );
};
