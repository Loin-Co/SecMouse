/**
 * Utility functions for SecMouse application
 * Pure helper functions with no side effects
 */

/**
 * 3D Point structure for landmarks
 */
export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * 2D Point structure for screen coordinates
 */
export interface Point2D {
  x: number;
  y: number;
}

/**
 * Exponential Moving Average (EMA) Smoother
 * Reduces jitter in pointer movement
 */
export class EMAFilter {
  private currentX: number | null = null;
  private currentY: number | null = null;
  private alpha: number;

  /**
   * @param alpha - Smoothing factor (0-1). Lower = smoother but slower response
   */
  constructor(alpha: number = 0.3) {
    this.alpha = Math.max(0, Math.min(1, alpha));
  }

  /**
   * Apply EMA smoothing to a point
   */
  filter(x: number, y: number): Point2D {
    if (this.currentX === null || this.currentY === null) {
      this.currentX = x;
      this.currentY = y;
    } else {
      this.currentX = this.alpha * x + (1 - this.alpha) * this.currentX;
      this.currentY = this.alpha * y + (1 - this.alpha) * this.currentY;
    }
    return { x: this.currentX, y: this.currentY };
  }

  /**
   * Reset the filter
   */
  reset(): void {
    this.currentX = null;
    this.currentY = null;
  }

  /**
   * Update smoothing factor
   */
  setAlpha(alpha: number): void {
    this.alpha = Math.max(0, Math.min(1, alpha));
  }
}

/**
 * Map normalized coordinates (0-1) to screen coordinates
 * @param normalizedX - X coordinate in range [0, 1]
 * @param normalizedY - Y coordinate in range [0, 1]
 * @param screenWidth - Target screen width
 * @param screenHeight - Target screen height
 * @param marginX - Horizontal margin ratio (0-1) to add sensitivity padding
 * @param marginY - Vertical margin ratio (0-1) to add sensitivity padding
 */
export function mapNormalizedToScreen(
  normalizedX: number,
  normalizedY: number,
  screenWidth: number,
  screenHeight: number,
  marginX: number = 0.1,
  marginY: number = 0.1
): Point2D {
  // Apply margin to expand the effective range
  const expandedX = (normalizedX - 0.5) * (1 + marginX * 2) + 0.5;
  const expandedY = (normalizedY - 0.5) * (1 + marginY * 2) + 0.5;

  // Clamp to valid range
  const clampedX = Math.max(0, Math.min(1, expandedX));
  const clampedY = Math.max(0, Math.min(1, expandedY));

  return {
    x: clampedX * screenWidth,
    y: clampedY * screenHeight
  };
}

/**
 * Calculate Euclidean distance between two 2D points
 */
export function distance2D(p1: Point2D, p2: Point2D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate Euclidean distance between two 3D points
 */
export function distance3D(p1: Point3D, p2: Point3D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * FPS (Frames Per Second) tracker
 */
export class FPSTracker {
  private frameTimes: number[] = [];
  private maxSamples: number;

  /**
   * @param maxSamples - Number of frames to average over
   */
  constructor(maxSamples: number = 30) {
    this.maxSamples = maxSamples;
  }

  /**
   * Record a frame timestamp
   */
  tick(): void {
    const now = performance.now();
    this.frameTimes.push(now);

    // Keep only recent samples
    if (this.frameTimes.length > this.maxSamples) {
      this.frameTimes.shift();
    }
  }

  /**
   * Get current FPS
   */
  getFPS(): number {
    if (this.frameTimes.length < 2) {
      return 0;
    }

    const totalTime = this.frameTimes[this.frameTimes.length - 1] - this.frameTimes[0];
    const avgFrameTime = totalTime / (this.frameTimes.length - 1);

    return avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
  }

  /**
   * Reset the tracker
   */
  reset(): void {
    this.frameTimes = [];
  }
}

/**
 * Format timestamp for debug messages
 */
export function formatTimestamp(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${ms}`;
}

/**
 * Debounce helper for limiting function call frequency
 */
export class Debouncer {
  private lastTime: number = 0;
  private delay: number;

  /**
   * @param delayMs - Minimum milliseconds between allowed calls
   */
  constructor(delayMs: number) {
    this.delay = delayMs;
  }

  /**
   * Check if enough time has passed since last call
   */
  canExecute(): boolean {
    const now = performance.now();
    if (now - this.lastTime >= this.delay) {
      this.lastTime = now;
      return true;
    }
    return false;
  }

  /**
   * Reset the debouncer
   */
  reset(): void {
    this.lastTime = 0;
  }

  /**
   * Update delay
   */
  setDelay(delayMs: number): void {
    this.delay = delayMs;
  }
}

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linear interpolation
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/**
 * Log levels for categorized logging
 */
export enum LogLevel {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error'
}

/**
 * Format log message with timestamp and level
 */
export function formatLogMessage(message: string, level: LogLevel = LogLevel.INFO): string {
  const timestamp = formatTimestamp();
  return `[${timestamp}] ${message}`;
}
