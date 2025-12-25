
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CVState } from '../types';
import { GESTURE_THRESHOLDS } from '../constants';

export class CVService {
  private handLandmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement;
  private canvas: HTMLCanvasElement;
  private animationId: number | null = null;
  public onUpdate: ((state: CVState) => void) | null = null;

  constructor(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
    this.video = video;
    this.canvas = canvas;
  }

  async initialize() {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 1
    });

    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { width: 640, height: 480 } 
    });
    this.video.srcObject = stream;
    this.video.addEventListener("loadeddata", () => {
      this.predict();
    });
  }

  private predict = async () => {
    if (!this.handLandmarker) return;

    const results = this.handLandmarker.detectForVideo(this.video, performance.now());
    let state: CVState = {
      handDetected: false,
      palmPosition: { x: 0, y: 0 },
      gesture: 'NONE'
    };

    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks = results.landmarks[0];
      state.handDetected = true;
      
      // Palm position (Landmark 9 is middle finger mcp)
      state.palmPosition = {
        x: (landmarks[9].x - 0.5) * 2,
        y: (landmarks[9].y - 0.5) * 2
      };

      // Gesture detection
      const wrist = landmarks[0];
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const fingerTips = [landmarks[8], landmarks[12], landmarks[16], landmarks[20]];

      // Pinch: thumb and index tip distance
      const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y, thumbTip.z - indexTip.z);
      
      // Avg distance from fingertips to wrist
      const avgDist = fingerTips.reduce((acc, tip) => acc + Math.hypot(tip.x - wrist.x, tip.y - wrist.y), 0) / 4;

      if (pinchDist < GESTURE_THRESHOLDS.PINCH) {
        state.gesture = 'PINCH';
      } else if (avgDist < GESTURE_THRESHOLDS.FIST) {
        state.gesture = 'FIST';
      } else if (avgDist > GESTURE_THRESHOLDS.OPEN) {
        state.gesture = 'OPEN';
      }
    }

    if (this.onUpdate) this.onUpdate(state);
    this.animationId = requestAnimationFrame(this.predict);
  };

  dispose() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    const stream = this.video.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    this.handLandmarker?.close();
  }
}
