/**
 * Face Presence Verification Module using MediaPipe Face Detection
 * Runs in parallel with hand tracking to verify user presence
 * Pure model module - returns serializable data
 * OPTIMIZED: Non-blocking, won't interfere with hand tracking
 */

/**
 * Face presence result structure
 */
export interface FacePresenceResult {
  hasFace: boolean;
  bbox?: {
    x: number;      // Normalized [0, 1]
    y: number;      // Normalized [0, 1]
    w: number;      // Normalized [0, 1]
    h: number;      // Normalized [0, 1]
  };
  confidence: number;
}

/**
 * MediaPipe Face Detection instance
 */
let faceDetector: any = null;
let isInitialized = false;
let resultsCallback: ((result: FacePresenceResult) => void) | null = null;
let isProcessing = false;

/**
 * Initialize MediaPipe Face Detection for presence verification
 * @param video - HTML video element (shared with hand tracking)
 * @param onResults - Callback for face detection results
 */
export async function initializeFaceDetector(
  video: HTMLVideoElement,
  onResults: (result: FacePresenceResult) => void
): Promise<void> {
  try {
    console.log('[FacePresence] Initializing face presence detector...');
    
    // @ts-ignore - MediaPipe loaded globally via script tag
    const FaceDetection = window.FaceDetection;
    
    if (!FaceDetection) {
      console.log('[FacePresence] MediaPipe Face Detection not available - skipping');
      onResults({ hasFace: true, confidence: 1.0 }); // Default to allowing hand control
      return;
    }
    
    // Store callback
    resultsCallback = onResults;
    
    // Create Face Detection instance with local files
    faceDetector = new FaceDetection({
      locateFile: (file: string) => {
        // Use local node_modules path served by Electron
        return `../node_modules/@mediapipe/face_detection/${file}`;
      }
    });
    
    // Configure for presence detection (fast, low confidence threshold)
    await faceDetector.setOptions({
      model: 'short',  // 'short' for faces within 2 meters
      minDetectionConfidence: 0.5  // Lower threshold for presence check
    });
    
    // Set up results handler
    faceDetector.onResults((results: any) => {
      handleFaceResults(results);
      isProcessing = false;
    });
    
    // Wait for initialization
    await new Promise(resolve => setTimeout(resolve, 200));
    
    isInitialized = true;
    console.log('[FacePresence] ✓ Face presence detector initialized');
    
    // Start with face verified by default
    onResults({ hasFace: true, confidence: 1.0 });
    
  } catch (error) {
    console.warn('[FacePresence] Could not initialize (non-critical):', error);
    isInitialized = false;
    faceDetector = null;
    // Default to allowing hand control if face detection fails
    onResults({ hasFace: true, confidence: 1.0 });
  }
}

/**
 * Process face detection results
 */
function handleFaceResults(results: any): void {
  if (!resultsCallback) return;
  
  try {
    // Check if face detected
    if (results && results.detections && results.detections.length > 0) {
      const detection = results.detections[0];
      const bbox = detection.boundingBox;
      
      if (!bbox) {
        resultsCallback({ hasFace: false, confidence: 0 });
        return;
      }
      
      // Extract bounding box
      const faceResult: FacePresenceResult = {
        hasFace: true,
        bbox: {
          x: bbox.xCenter - bbox.width / 2,
          y: bbox.yCenter - bbox.height / 2,
          w: bbox.width,
          h: bbox.height
        },
        confidence: detection.score?.[0] || 0
      };
      
      resultsCallback(faceResult);
    } else {
      // No face detected
      resultsCallback({ hasFace: false, confidence: 0 });
    }
  } catch (error) {
    console.error('[FacePresence] Error processing results:', error);
    resultsCallback({ hasFace: false, confidence: 0 });
  }
}

/**
 * Send video frame for face detection
 * Call this in the same loop as hand tracking (throttled to avoid blocking)
 */
export async function detectFacePresence(video: HTMLVideoElement): Promise<void> {
  if (!isInitialized || !faceDetector || !video || isProcessing) {
    return;
  }
  
  try {
    // Check if video is ready
    if (video.readyState < 2) {
      return;
    }
    
    // Mark as processing to avoid concurrent calls
    isProcessing = true;
    
    // Send frame for detection (non-blocking)
    await faceDetector.send({ image: video });
  } catch (error) {
    // Silently ignore errors to not break hand tracking
    isProcessing = false;
  }
}

/**
 * Check if face presence detector is available
 */
export function isFacePresenceAvailable(): boolean {
  return isInitialized && faceDetector !== null;
}

/**
 * Dispose face detector and clean up resources
 */
export function disposeFaceDetector(): void {
  if (faceDetector) {
    try {
      console.log('[FacePresence] Disposing face detector...');
      faceDetector.close();
      faceDetector = null;
    } catch (error) {
      console.warn('[FacePresence] Error disposing:', error);
    }
  }
  
  isInitialized = false;
  resultsCallback = null;
  console.log('[FacePresence] ✓ Face detector disposed');
}
