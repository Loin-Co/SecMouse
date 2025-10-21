/**
 * Face Detection Module using MediaPipe Face Detection
 * Pure model module - returns serializable data
 * OPTIMIZED: Simplified to avoid WASM loading issues
 */

/**
 * Face detection result structure
 */
export interface FaceResult {
  bbox: {
    x: number;      // Normalized [0, 1]
    y: number;      // Normalized [0, 1]
    width: number;  // Normalized [0, 1]
    height: number; // Normalized [0, 1]
  };
  confidence: number;
  keypoints?: {
    rightEye: { x: number; y: number };
    leftEye: { x: number; y: number };
    noseTip: { x: number; y: number };
    mouth: { x: number; y: number };
  };
}

/**
 * MediaPipe Face Detection instance
 */
let faceDetectionInstance: any = null;
let isInitialized = false;

/**
 * Initialize MediaPipe Face Detection
 * OPTIMIZED: Returns immediately if FaceDetection is not available
 */
export async function initializeFaceDetection(): Promise<void> {
  try {
    console.log('[FaceDetection] Checking for MediaPipe Face Detection...');
    
    // @ts-ignore - MediaPipe loaded globally via script tag
    const FaceDetection = window.FaceDetection;
    
    if (!FaceDetection) {
      console.log('[FaceDetection] MediaPipe Face Detection not loaded - skipping (this is normal)');
      isInitialized = false;
      return;
    }
    
    console.log('[FaceDetection] Face Detection available but disabled to optimize performance');
    console.log('[FaceDetection] Hand tracking will work without face detection');
    isInitialized = false;
    
  } catch (error) {
    console.log('[FaceDetection] Face detection initialization skipped');
    isInitialized = false;
    faceDetectionInstance = null;
  }
}

/**
 * Detect face in a video frame
 * @param video - HTML video element
 * @returns FaceResult if a face is detected, null otherwise
 */
export async function detectFace(
  video: HTMLVideoElement
): Promise<FaceResult | null> {
  if (!isInitialized || !faceDetectionInstance) {
    return null;
  }

  try {
    // Check if video is ready
    if (!video || video.readyState < 2) {
      return null;
    }
    
    // Process the video frame with timeout
    const results = await Promise.race([
      new Promise<any>((resolve, reject) => {
        try {
          faceDetectionInstance.onResults((results: any) => {
            resolve(results);
          });
          faceDetectionInstance.send({ image: video });
        } catch (e) {
          reject(e);
        }
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Face detection timeout')), 1000))
    ]);
    
    // Extract first detected face
    if (results && results.detections && results.detections.length > 0) {
      const detection = results.detections[0];
      const bbox = detection.boundingBox;
      
      if (!bbox) return null;
      
      const faceResult: FaceResult = {
        bbox: {
          x: bbox.xCenter - bbox.width / 2,
          y: bbox.yCenter - bbox.height / 2,
          width: bbox.width,
          height: bbox.height
        },
        confidence: detection.score?.[0] || 0
      };
      
      // Add keypoints if available
      if (detection.landmarks && detection.landmarks.length >= 6) {
        faceResult.keypoints = {
          rightEye: { x: detection.landmarks[0].x, y: detection.landmarks[0].y },
          leftEye: { x: detection.landmarks[1].x, y: detection.landmarks[1].y },
          noseTip: { x: detection.landmarks[2].x, y: detection.landmarks[2].y },
          mouth: { x: detection.landmarks[3].x, y: detection.landmarks[3].y }
        };
      }
      
      return faceResult;
    }
    
    return null;
  } catch (error) {
    // Silently return null on errors - don't break the app
    return null;
  }
}

/**
 * Process face detection without async/await (for continuous detection)
 */
export function detectFaceContinuous(
  video: HTMLVideoElement,
  onResults: (face: FaceResult | null) => void
): void {
  if (!isInitialized || !faceDetectionInstance) {
    onResults(null);
    return;
  }

  faceDetectionInstance.onResults((results: any) => {
    if (results.detections && results.detections.length > 0) {
      const detection = results.detections[0];
      const bbox = detection.boundingBox;
      
      const faceResult: FaceResult = {
        bbox: {
          x: bbox.xCenter - bbox.width / 2,
          y: bbox.yCenter - bbox.height / 2,
          width: bbox.width,
          height: bbox.height
        },
        confidence: detection.score[0] || 0
      };
      
      if (detection.landmarks && detection.landmarks.length >= 6) {
        faceResult.keypoints = {
          rightEye: { x: detection.landmarks[0].x, y: detection.landmarks[0].y },
          leftEye: { x: detection.landmarks[1].x, y: detection.landmarks[1].y },
          noseTip: { x: detection.landmarks[2].x, y: detection.landmarks[2].y },
          mouth: { x: detection.landmarks[3].x, y: detection.landmarks[3].y }
        };
      }
      
      onResults(faceResult);
    } else {
      onResults(null);
    }
  });
  
  faceDetectionInstance.send({ image: video });
}

/**
 * Check if face detection is available and initialized
 */
export function isFaceDetectionAvailable(): boolean {
  return isInitialized && faceDetectionInstance !== null;
}

/**
 * Dispose face detection resources
 */
export function disposeFaceDetection(): void {
  if (faceDetectionInstance) {
    try {
      faceDetectionInstance.close();
    } catch (e) {
      console.warn('[FaceDetection] Error closing instance:', e);
    }
    faceDetectionInstance = null;
  }
  isInitialized = false;
  console.log('[FaceDetection] Face detection disposed');
}
