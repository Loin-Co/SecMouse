/**
 * Hand Tracking Module using MediaPipe Hands
 * Pure model module - no DOM manipulation, returns serializable data
 */

import { Point3D } from './utils.js';

/**
 * Hand detection result structure
 */
export interface HandResult {
  landmarks: Point3D[]; // 21 hand landmarks in normalized coordinates [0, 1]
  handedness: 'Left' | 'Right';
  confidence: number;
}

/**
 * MediaPipe Hands instance (loaded dynamically)
 */
let handsInstance: any = null;
let cameraInstance: any = null;

/**
 * Initialize MediaPipe Hands detection
 * @param video - HTML video element for camera feed
 * @param onResults - Callback function to receive detection results
 * @param config - Optional configuration for MediaPipe Hands
 */
export async function initializeHands(
  video: HTMLVideoElement,
  onResults: (results: HandResult[]) => void,
  config?: {
    maxHands?: number;
    modelComplexity?: number;
    minDetectionConfidence?: number;
    minTrackingConfidence?: number;
  }
): Promise<void> {
  try {
    console.log('[HandTracking] ====================================');
    console.log('[HandTracking] initializeHands() CALLED');
    console.log('[HandTracking] Video element:', video);
    console.log('[HandTracking] Config:', config);
    console.log('[HandTracking] ====================================');
    
    // First, dispose any existing instances
    console.log('[HandTracking] STEP 0: Disposing any existing instances...');
    if (handsInstance || cameraInstance) {
      console.log('[HandTracking] Found existing instances, disposing...');
      disposeHands();
      // Give it a moment to clean up
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    console.log('[HandTracking] STEP 0: Complete ✓');
    
    console.log('[HandTracking] STEP A: Checking for MediaPipe globals');
    // Use MediaPipe modules loaded via CDN script tags in HTML
    // @ts-ignore - MediaPipe loaded globally via script tags
    const Hands = window.Hands;
    // @ts-ignore - MediaPipe Camera loaded globally
    const Camera = window.Camera;

    console.log('[HandTracking] window.Hands type:', typeof Hands);
    console.log('[HandTracking] window.Camera type:', typeof Camera);

    if (!Hands || !Camera) {
      throw new Error('MediaPipe not loaded. Ensure script tags are present in HTML.');
    }
    console.log('[HandTracking] STEP B: MediaPipe globals found ✓');

    // Create Hands instance
    console.log('[HandTracking] STEP C: Creating Hands instance...');
    handsInstance = new Hands({
      locateFile: (file: string) => {
        // Use unpkg CDN - better for WASM binary files
        console.log('[HandTracking] Locating file:', file);
        return `https://unpkg.com/@mediapipe/hands@0.4/${file}`;
      }
    });
    console.log('[HandTracking] STEP D: Hands instance created ✓');

    // Configure Hands options
    console.log('[HandTracking] STEP E: Configuring Hands options...');
    const options = {
      maxNumHands: config?.maxHands ?? 2,
      modelComplexity: config?.modelComplexity ?? 1,
      minDetectionConfidence: config?.minDetectionConfidence ?? 0.7,
      minTrackingConfidence: config?.minTrackingConfidence ?? 0.5,
      selfieMode: false // Disable selfie mode so CSS transform can handle mirroring
    };
    console.log('[HandTracking] Options:', options);
    handsInstance.setOptions(options);
    console.log('[HandTracking] STEP F: Options set ✓');

    // Set up results callback
    console.log('[HandTracking] STEP G: Setting up onResults callback...');
    handsInstance.onResults((results: any) => {
      const handResults: HandResult[] = [];

      // Process detected hands
      if (results.multiHandLandmarks && results.multiHandedness) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
          const landmarks = results.multiHandLandmarks[i];
          const handedness = results.multiHandedness[i];

          // Convert to our serializable format
          // Flip handedness because we're mirroring the video (selfieMode is off)
          const detectedHand = handedness.label as 'Left' | 'Right';
          const flippedHand = detectedHand === 'Left' ? 'Right' : 'Left';
          
          const hand: HandResult = {
            landmarks: landmarks.map((lm: any) => ({
              x: lm.x,
              y: lm.y,
              z: lm.z
            })),
            handedness: flippedHand,
            confidence: handedness.score
          };

          handResults.push(hand);
        }
      }

      // Call the callback with processed results
      onResults(handResults);
    });
    console.log('[HandTracking] STEP H: onResults callback set ✓');

    // Initialize camera
    console.log('[HandTracking] STEP I: Creating Camera instance...');
    console.log('[HandTracking] Video element passed to Camera:', video);
    cameraInstance = new Camera(video, {
      onFrame: async () => {
        if (handsInstance) {
          await handsInstance.send({ image: video });
        }
      },
      width: 1280,
      height: 720
    });
    console.log('[HandTracking] STEP J: Camera instance created ✓');

    // Start camera
    console.log('[HandTracking] STEP K: Starting camera...');
    await cameraInstance.start();
    console.log('[HandTracking] STEP L: Camera started ✓');
    console.log('[HandTracking] Video dimensions:', video.videoWidth, 'x', video.videoHeight);

    console.log('[HandTracking] ====================================');
    console.log('[HandTracking] ✓✓✓ INITIALIZATION COMPLETE ✓✓✓');
    console.log('[HandTracking] MediaPipe Hands is now active');
    console.log('[HandTracking] ====================================');
  } catch (error) {
    console.error('[HandTracking] ====================================');
    console.error('[HandTracking] ❌ INITIALIZATION FAILED');
    console.error('[HandTracking] Error:', error);
    console.error('[HandTracking] Error stack:', error instanceof Error ? error.stack : 'No stack');
    console.error('[HandTracking] ====================================');
    throw error;
  }
}

/**
 * Dispose of MediaPipe Hands resources
 * Call this when stopping detection to free memory
 */
export function disposeHands(): void {
  try {
    console.log('[HandTracking] Disposing resources...');
    
    // Stop camera first
    if (cameraInstance) {
      console.log('[HandTracking] Stopping camera...');
      try {
        cameraInstance.stop();
      } catch (e) {
        console.warn('[HandTracking] Camera stop error (ignored):', e);
      }
      cameraInstance = null;
      console.log('[HandTracking] Camera stopped and cleared');
    }

    // Then close hands instance
    if (handsInstance) {
      console.log('[HandTracking] Closing hands instance...');
      try {
        handsInstance.close();
      } catch (e) {
        console.warn('[HandTracking] Hands close error (ignored):', e);
      }
      handsInstance = null;
      console.log('[HandTracking] Hands instance closed and cleared');
    }

    console.log('[HandTracking] ✓ MediaPipe Hands fully disposed');
  } catch (error) {
    console.error('[HandTracking] Error disposing Hands:', error);
    // Force clear even on error
    handsInstance = null;
    cameraInstance = null;
  }
}

/**
 * Check if hands detection is currently active
 */
export function isHandsActive(): boolean {
  return handsInstance !== null && cameraInstance !== null;
}

/**
 * MediaPipe Hand Landmark indices (for reference)
 * These correspond to specific points on the hand:
 */
export enum HandLandmark {
  WRIST = 0,
  THUMB_CMC = 1,
  THUMB_MCP = 2,
  THUMB_IP = 3,
  THUMB_TIP = 4,
  INDEX_FINGER_MCP = 5,
  INDEX_FINGER_PIP = 6,
  INDEX_FINGER_DIP = 7,
  INDEX_FINGER_TIP = 8,
  MIDDLE_FINGER_MCP = 9,
  MIDDLE_FINGER_PIP = 10,
  MIDDLE_FINGER_DIP = 11,
  MIDDLE_FINGER_TIP = 12,
  RING_FINGER_MCP = 13,
  RING_FINGER_PIP = 14,
  RING_FINGER_DIP = 15,
  RING_FINGER_TIP = 16,
  PINKY_MCP = 17,
  PINKY_PIP = 18,
  PINKY_DIP = 19,
  PINKY_TIP = 20
}

/**
 * Get specific landmark from hand result
 */
export function getLandmark(hand: HandResult, landmark: HandLandmark): Point3D | null {
  if (hand.landmarks && hand.landmarks.length > landmark) {
    return hand.landmarks[landmark];
  }
  return null;
}

/**
 * Get the primary hand (right hand if available, otherwise left)
 */
export function getPrimaryHand(hands: HandResult[]): HandResult | null {
  if (hands.length === 0) return null;
  
  // Prefer right hand
  const rightHand = hands.find(h => h.handedness === 'Right');
  if (rightHand) return rightHand;
  
  // Fall back to left hand
  return hands[0];
}
