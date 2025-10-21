/**
 * Face Detection Module (Optional)
 * Uses OpenCV.js for basic face detection with Haar cascades
 * Pure model module - returns serializable data
 */

/**
 * Face detection result structure
 */
export interface FaceResult {
  bbox: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  confidence: number;
}

/**
 * OpenCV.js instance (loaded globally)
 */
declare const cv: any;

let isOpenCVReady = false;
let classifier: any = null;

/**
 * Initialize OpenCV.js and load Haar cascade
 * Note: OpenCV.js must be loaded via script tag in HTML
 */
export async function initializeFaceDetection(): Promise<void> {
  try {
    // Wait for OpenCV.js to be ready
    if (typeof cv === 'undefined') {
      console.warn('[FaceDetection] OpenCV.js not loaded. Face detection disabled.');
      return;
    }

    // Wait for OpenCV to fully initialize
    await new Promise<void>((resolve) => {
      if (cv.getBuildInformation) {
        resolve();
      } else {
        cv.onRuntimeInitialized = () => resolve();
      }
    });

    // Load Haar cascade classifier for face detection
    // This would typically be loaded from a file
    // For now, we'll create a placeholder that can be extended
    classifier = new cv.CascadeClassifier();
    
    // In a real implementation, you would load the cascade file:
    // await classifier.load('haarcascade_frontalface_default.xml');
    
    isOpenCVReady = true;
    console.log('[FaceDetection] OpenCV.js initialized');
  } catch (error) {
    console.error('[FaceDetection] Failed to initialize OpenCV.js:', error);
    isOpenCVReady = false;
  }
}

/**
 * Detect face in a video frame or image
 * @param frame - HTML video element or ImageBitmap containing the frame
 * @returns FaceResult if a face is detected, null otherwise
 */
export async function detectFace(
  frame: HTMLVideoElement | ImageBitmap
): Promise<FaceResult | null> {
  // Check if OpenCV is available
  if (!isOpenCVReady || !classifier || typeof cv === 'undefined') {
    return null;
  }

  try {
    // Create OpenCV mat from frame
    let src: any;
    if (frame instanceof HTMLVideoElement) {
      src = new cv.Mat(frame.height, frame.width, cv.CV_8UC4);
      const cap = new cv.VideoCapture(frame);
      cap.read(src);
    } else {
      // ImageBitmap case
      return null; // Simplified - implement if needed
    }

    // Convert to grayscale for detection
    const gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

    // Detect faces
    const faces = new cv.RectVector();
    const msize = new cv.Size(0, 0);

    classifier.detectMultiScale(gray, faces, 1.1, 3, 0, msize, msize);

    let result: FaceResult | null = null;

    // Get the first detected face
    if (faces.size() > 0) {
      const face = faces.get(0);
      result = {
        bbox: {
          x: face.x,
          y: face.y,
          w: face.width,
          h: face.height
        },
        confidence: 0.8 // Haar cascades don't provide confidence, use default
      };
    }

    // Clean up
    src.delete();
    gray.delete();
    faces.delete();

    return result;
  } catch (error) {
    console.error('[FaceDetection] Error detecting face:', error);
    return null;
  }
}

/**
 * Simplified face detection fallback (if OpenCV is not available)
 * This is a placeholder that always returns null
 * In a real app, you could use TensorFlow.js face detection models instead
 */
export async function detectFaceFallback(
  frame: HTMLVideoElement | ImageBitmap
): Promise<FaceResult | null> {
  // Fallback: No face detection
  // You could implement TensorFlow.js BlazeFace or similar here
  return null;
}

/**
 * Check if face detection is available
 */
export function isFaceDetectionAvailable(): boolean {
  return isOpenCVReady && classifier !== null;
}

/**
 * Dispose face detection resources
 */
export function disposeFaceDetection(): void {
  if (classifier) {
    classifier.delete();
    classifier = null;
  }
  isOpenCVReady = false;
  console.log('[FaceDetection] Face detection disposed');
}
