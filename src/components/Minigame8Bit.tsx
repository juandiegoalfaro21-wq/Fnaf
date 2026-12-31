import React, { useEffect, useRef, useState } from 'react';
import { HorrorAudioEngine } from '../game/audio';

interface Minigame8BitProps {
  nightCompleted: number; // 1..4
  audio: HorrorAudioEngine;
  onFinish: () => void;
}

interface MiniConfig {
  title: string;
  subtitle: string;
  loreEnd: string;
  accent: string;
  collectColor: string;
}

const MINI_CONFIGS: Record<number, MiniConfig> = {
  1: {
    title: 'EL CUMPLEAÑOS · 1993',
    subtitle: 'Recoge los 3 globos y encuentra la puerta.',
    loreEnd: 'Bruno guarda al niño que quería volver a casa.',
    accent: '#b45309',
    collectColor: '#f59e0b',
  },
  2: {
    title: 'EL ESCONDITE · SALA DE CUENTOS',
    subtitle: 'Encuentra los 3 cuentos antes de que llegue la sombra.',
    loreEnd: 'Luna guarda a la niña que se escondió y nadie encontró.',
    accent: '#65a30d',
    collectColor: '#84cc16',
  },
  3: {
    title: 'TESTIGO EN LAS LUCES',
    subtitle: 'Recoge los 3 recuerdos detrás del escenario.',
    loreEnd: 'Ulises guarda al niño que vio todo, pero no pudo hablar.',
    accent: '#ca8a04',
    collectColor: '#facc15',
  },
  4: {
    title: 'LO QUE QUEDÓ DEL REFUGIO',
    subtitle: 'Recoge las 3 placas oxidadas de las jaulas vacías.',
    loreEnd: 'El Cuidador fue el dueño. Intentó ocultar el crimen en los trajes.',
    accent: '#dc2626',
    collectColor: '#ef4444',
  },
};

export const Minigame8Bit: React.FC<Minigame8BitProps> = ({
  nightCompleted,
  audio,
  onFinish,
}) => {
  const cfg = MINI_CONFIGS[nightCompleted] ?? MINI_CONFIGS[1];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [collected, setCollected] = useState(0);
  const [finishedLore, setFinishedLore] = useState(false);

  const stateRef = useRef({
    px: 64,
    py: 120,
    keys: new Set<string>(),
    items: [
      { x: 112, y: 68, taken: false },
      { x: 212, y: 162, taken: false },
      { x: 268, y: 74, taken: false },
    ],
    shadowX: 280,
    shadowY: 120,
    done: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        stateRef.current.keys.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => stateRef.current.keys.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;

    const loop = () => {
      const st = stateRef.current;
      if (!st.done) {
        const speed = 2.0;
        if (st.keys.has('arrowleft') || st.keys.has('a')) st.px -= speed;
        if (st.keys.has('arrowright') || st.keys.has('d')) st.px += speed;
        if (st.keys.has('arrowup') || st.keys.has('w')) st.py -= speed;
        if (st.keys.has('arrowdown') || st.keys.has('s')) st.py += speed;

        st.px = Math.max(20, Math.min(300, st.px));
        st.py = Math.max(28, Math.min(184, st.py));

        // Sombra acechante lenta
        const dx = st.px - st.shadowX;
        const dy = st.py - st.shadowY;
        const dist = Math.hypot(dx, dy) || 1;
        st.shadowX += (dx / dist) * 0.25;
        st.shadowY += (dy / dist) * 0.25;

        // Comprobar recolección
        let takenCount = 0;
        st.items.forEach((it) => {
          if (!it.taken && Math.hypot(st.px - it.x, st.py - it.y) < 16) {
            it.taken = true;
            audio.play8BitTone(580 + takenCount * 120, 0.1, 'square');
          }
          if (it.taken) takenCount++;
        });
        setCollected(takenCount);

        if (takenCount === 3) {
          st.done = true;
          audio.play8BitTone(180, 0.35, 'sawtooth');
          setFinishedLore(true);
        }
      }

      // Dibujar escenario 8-bit
      ctx.fillStyle = '#070709';
      ctx.fillRect(0, 0, 320, 200);

      // Piso cuadriculado pixelado
      for (let y = 24; y < 192; y += 16) {
        for (let x = 16; x < 304; x += 16) {
          ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#111216' : '#181920';
          ctx.fillRect(x, y, 16, 16);
        }
      }

      // Borde de sala
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 22, 292, 170);

      // Objetos de historia (3)
      st.items.forEach((it) => {
        if (!it.taken) {
          ctx.fillStyle = cfg.collectColor;
          ctx.fillRect(it.x - 5, it.y - 5, 10, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(it.x - 2, it.y - 2, 3, 3);
        }
      });

      // Sombra de "El Cuidador"
      ctx.fillStyle = '#201524';
      ctx.fillRect(st.shadowX - 7, st.shadowY - 12, 14, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(st.shadowX - 4, st.shadowY - 8, 2, 2);
      ctx.fillRect(st.shadowX + 2, st.shadowY - 8, 2, 2);

      // Niño protagonista (8-bit)
      ctx.fillStyle = '#d4d4d8';
      ctx.fillRect(st.px - 5, st.py - 10, 10, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(st.px - 5, st.py - 2, 10, 8);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(st.px - 3, st.py - 8, 2, 2);
      ctx.fillRect(st.px + 1, st.py - 8, 2, 2);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [audio, cfg]);

  return (
    <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center p-6 text-center">
      <div className="font-vhs text-3xl sm:text-4xl tracking-widest text-zinc-100">
        {cfg.title}
      </div>
      <p className="text-xs text-zinc-400 mt-1 mb-4">
        {cfg.subtitle} · Recogidos: <span className="tabular-nums text-white">{collected}/3</span>
      </p>

      <div className="border-2 border-zinc-700 bg-black p-1">
        <canvas
          ref={canvasRef}
          width={320}
          height={200}
          className="w-[min(92vw,840px)] max-h-[65vh] aspect-[16/10]"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      {!finishedLore ? (
        <div className="mt-4 flex items-center gap-4 text-xs text-zinc-500">
          <span>Controles: Flechas / WASD</span>
          <button
            type="button"
            onClick={onFinish}
            className="underline text-zinc-400 hover:text-white cursor-pointer"
          >
            Saltar minijuego
          </button>
        </div>
      ) : (
        <div className="mt-6 max-w-md space-y-4">
          <p className="font-vhs text-2xl sm:text-3xl text-red-400 tracking-wide">
            “{cfg.loreEnd}”
          </p>
          <button
            type="button"
            onClick={onFinish}
            className="px-6 py-2.5 bg-zinc-900 border border-zinc-400 text-white hover:bg-zinc-800 font-vhs text-2xl tracking-widest cursor-pointer"
          >
            CONTINUAR A LA SIGUIENTE NOCHE
          </button>
        </div>
      )}
    </div>
  );
};
