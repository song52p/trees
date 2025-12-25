
import { Vector3, Euler, Texture } from 'three';

export enum AppMode {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  FOCUS = 'FOCUS'
}

export interface ParticleData {
  id: string;
  type: 'BOX' | 'SPHERE' | 'CANDY' | 'PHOTO';
  targetPosition: Vector3;
  targetRotation: Euler;
  targetScale: Vector3;
  randomVelocity: Vector3;
  texture?: Texture;
}

export interface CVState {
  handDetected: boolean;
  palmPosition: { x: number, y: number };
  gesture: 'PINCH' | 'FIST' | 'OPEN' | 'NONE';
}
