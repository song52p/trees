
import React, { useRef, useEffect } from 'react';
import { ThreeEngine } from '../services/ThreeEngine';
import { AppMode, CVState } from '../types';

interface ChristmasSceneProps {
  mode: AppMode;
  cvState: CVState;
}

export const ChristmasScene: React.FC<ChristmasSceneProps> = ({ mode, cvState }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ThreeEngine | null>(null);

  useEffect(() => {
    if (containerRef.current && !engineRef.current) {
      engineRef.current = new ThreeEngine(containerRef.current);
    }

    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setMode(mode);
    }
  }, [mode]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateCV(cvState);
    }
  }, [cvState]);

  return <div ref={containerRef} className="w-full h-full" />;
};
