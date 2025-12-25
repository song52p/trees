
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChristmasScene } from './components/ChristmasScene';
import { OverlayUI } from './components/OverlayUI';
import { MusicPlayer } from './components/MusicPlayer';
import { CVService } from './services/CVService';
import { AppMode, CVState } from './types';

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [uiHidden, setUiHidden] = useState(false);
  const [mode, setMode] = useState<AppMode>(AppMode.TREE);
  const [cvState, setCvState] = useState<CVState>({
    handDetected: false,
    palmPosition: { x: 0, y: 0 },
    gesture: 'NONE'
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cvServiceRef = useRef<CVService | null>(null);

  // Keyboard shortcut H to toggle UI
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') {
        setUiHidden(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initialize CV
  useEffect(() => {
    const initCV = async () => {
      if (videoRef.current && canvasRef.current) {
        cvServiceRef.current = new CVService(videoRef.current, canvasRef.current);
        await cvServiceRef.current.initialize();
        
        cvServiceRef.current.onUpdate = (state) => {
          setCvState(state);
          // Auto-switch modes based on gestures
          if (state.gesture === 'FIST') setMode(AppMode.TREE);
          if (state.gesture === 'OPEN') setMode(AppMode.SCATTER);
          if (state.gesture === 'PINCH') setMode(AppMode.FOCUS);
        };

        setLoading(false);
      }
    };

    initCV();
    return () => {
      cvServiceRef.current?.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Three.js Canvas */}
      <ChristmasScene mode={mode} cvState={cvState} />

      {/* MediaPipe Webcam Elements (Hidden) */}
      <div className="fixed bottom-4 right-4 opacity-0 pointer-events-none w-[160px] h-[120px]">
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover rounded shadow-lg border border-[#d4af37]" />
        <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full" />
      </div>

      {/* UI Overlay */}
      <div className={`transition-opacity duration-500 ${uiHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <OverlayUI 
          mode={mode} 
          setMode={setMode} 
          cvState={cvState}
        />
        <MusicPlayer />
      </div>

      {/* Loading Screen */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center transition-opacity duration-1000">
          <div className="w-10 h-10 border-t-2 border-[#d4af37] rounded-full animate-spin mb-4 shadow-[0_0_15px_#d4af37]" />
          <h2 className="text-[#d4af37] text-xl tracking-[0.2em] animate-pulse">LOADING HOLIDAY MAGIC</h2>
        </div>
      )}

      {/* Hint UI */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 text-[#fceea7]/50 text-sm italic z-40 pointer-events-none">
        Press 'H' to Hide Controls
      </div>
    </div>
  );
};

export default App;
