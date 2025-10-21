/**
 * Global type definitions for SecMouse application
 */

/**
 * Electron API exposed via preload script
 */
interface ElectronAPI {
  sendMouseMove: (x: number, y: number) => void;
  sendMouseClick: (button: 'left' | 'right') => void;
  onConfigUpdate: (callback: (config: AppConfig) => void) => void;
}

/**
 * Application configuration structure
 */
interface AppConfig {
  detection?: {
    maxHands?: number;
    modelComplexity?: number;
    minDetectionConfidence?: number;
    minTrackingConfidence?: number;
  };
  pointer?: {
    smoothingAlpha?: number;
    screenMarginX?: number;
    screenMarginY?: number;
    velocityClickThreshold?: number;
  };
  gesture?: {
    pinchDistanceThreshold?: number;
    clickDebounceMs?: number;
    twoFingerMinDistance?: number;
  };
  ui?: {
    fpsUpdateIntervalMs?: number;
    overlayStrokeWidth?: number;
    pointerRadius?: number;
  };
  nativeMouse?: {
    enabled?: boolean;
    useRobotjs?: boolean;
  };
}

/**
 * MediaPipe global objects (loaded via CDN script tags)
 */
declare class Hands {
  constructor(config: any);
  setOptions(options: any): void;
  onResults(callback: (results: any) => void): void;
  send(data: any): Promise<void>;
  close(): void;
}

declare class Camera {
  constructor(video: HTMLVideoElement, config: any);
  start(): Promise<void>;
  stop(): void;
}

/**
 * Extend Window interface to include Electron API and MediaPipe
 */
declare global {
  interface Window {
    electronAPI: ElectronAPI;
    Hands: typeof Hands;
    Camera: typeof Camera;
  }
}

export {};
