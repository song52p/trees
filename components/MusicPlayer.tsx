
import React, { useState, useRef } from 'react';

export const MusicPlayer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="fixed top-8 left-8 z-50 flex items-center gap-3 pointer-events-auto">
      <audio 
        ref={audioRef} 
        loop 
        src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" // Fallback royalty free
        // Note: Real "Last Christmas" link should be used if permitted by rights
      />
      <button 
        onClick={toggleMusic}
        className="w-10 h-10 border border-[#d4af37]/40 flex items-center justify-center rounded-full hover:bg-[#d4af37]/10 transition-colors"
      >
        {isPlaying ? (
          <div className="flex gap-1 items-center">
             <div className="w-1 h-3 bg-[#d4af37]" />
             <div className="w-1 h-3 bg-[#d4af37]" />
          </div>
        ) : (
          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-[#d4af37] border-b-[6px] border-b-transparent ml-1" />
        )}
      </button>
      <span className="text-[10px] text-[#fceea7]/40 uppercase tracking-widest font-mono">Last Christmas</span>
    </div>
  );
};
