
import React from 'react';
import * as THREE from 'three';
import { AppMode, CVState } from '../types';

interface OverlayUIProps {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  cvState: CVState;
}

export const OverlayUI: React.FC<OverlayUIProps> = ({ mode, setMode, cvState }) => {
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        new THREE.TextureLoader().load(ev.target.result as string, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          window.dispatchEvent(new CustomEvent('ADD_PHOTO', { detail: { texture: t } }));
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-between py-16 px-8 select-none">
      {/* Title */}
      <div className="text-center mt-4">
        <h1 className="text-6xl md:text-8xl font-bold title-gradient tracking-tighter">
          Merry Christmas
        </h1>
        <p className="text-[#fceea7] text-sm md:text-lg tracking-[0.4em] mt-4 font-light opacity-60">
          A CELESTIAL ODYSSEY
        </p>
      </div>

      {/* Main Controls (Upload Wrapper) */}
      <div className="flex flex-col items-center gap-8 pointer-events-auto">
        <div className="flex gap-4 mb-2">
            {[AppMode.TREE, AppMode.SCATTER, AppMode.FOCUS].map((m) => (
                <button 
                    key={m}
                    onClick={() => setMode(m)}
                    className={`px-6 py-1.5 border border-[#d4af37]/40 rounded-full text-[10px] tracking-[0.2em] transition-all hover:bg-[#d4af37]/10 ${mode === m ? 'bg-[#d4af37] text-black border-transparent' : 'text-[#d4af37]'}`}
                >
                    {m}
                </button>
            ))}
        </div>

        <div className="upload-wrapper flex flex-col items-center gap-4">
          <label className="cursor-pointer group">
            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            <div className="px-12 py-5 frosted-glass rounded-full transition-all duration-500 transform group-hover:scale-105 group-hover:border-[#d4af37] shadow-[0_0_30px_rgba(212,175,55,0.1)]">
              <span className="text-[#fceea7] font-bold tracking-[0.25em] text-lg">ADD MEMORIES</span>
            </div>
          </label>
          <p className="text-[#fceea7]/40 text-[10px] tracking-widest mt-2 uppercase">
            Press 'H' to Hide Controls
          </p>
        </div>
      </div>

      {/* CV Status */}
      <div className="absolute bottom-8 right-8 text-right opacity-40">
        <div className="flex items-center justify-end gap-2 mb-1">
            <div className={`w-1.5 h-1.5 rounded-full ${cvState.handDetected ? 'bg-[#d4af37] animate-pulse' : 'bg-red-900'}`} />
            <span className="text-[#d4af37] text-[10px] font-mono tracking-tighter">SENSORS: {cvState.handDetected ? 'LOCKED' : 'SEARCHING'}</span>
        </div>
        <p className="text-[#fceea7] text-[10px] font-mono uppercase tracking-tighter">
          INTENT: {cvState.gesture}
        </p>
      </div>
    </div>
  );
};
