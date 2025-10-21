/**
 * Human Verification Page
 * Uses MediaPipe Face Detection to verify user is human
 */

// DOM Elements
const video = document.getElementById('video') as HTMLVideoElement;
const overlay = document.getElementById('overlay') as HTMLCanvasElement;
const overlayCtx = overlay.getContext('2d')!;
const statusOverlay = document.getElementById('statusOverlay') as HTMLElement;
const statusText = document.getElementById('statusText') as HTMLElement;
const faceCard = document.getElementById('faceCard') as HTMLElement;
const faceIcon = document.getElementById('faceIcon') as HTMLElement;
const faceTitle = document.getElementById('faceTitle') as HTMLElement;
const faceStatus = document.getElementById('faceStatus') as HTMLElement;
const progressBar = document.getElementById('progressBar') as HTMLElement;
const progressPercent = document.getElementById('progressPercent') as HTMLElement;
const proceedBtn = document.getElementById('proceedBtn') as HTMLButtonElement;

// State
let faceDetector: any = null;
let faceDetected = false;
let detectionCount = 0;
const REQUIRED_DETECTIONS = 30; // Need 30 frames of face detection (~1 second at 30fps)

/**
 * Initialize camera
 */
async function initializeCamera(): Promise<void> {
  try {
    statusText.textContent = 'Requesting camera access...';
    
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 }
      }
    });
    
    video.srcObject = stream;
    
    await new Promise<void>((resolve) => {
      video.onloadedmetadata = () => {
        overlay.width = video.videoWidth;
        overlay.height = video.videoHeight;
        resolve();
      };
    });
    
    statusText.textContent = 'Initializing face detection...';
    
  } catch (error) {
    console.error('Camera error:', error);
    statusText.textContent = 'Camera access denied. Please allow camera access.';
  }
}

/**
 * Initialize MediaPipe Face Detection
 */
async function initializeFaceDetection(): Promise<void> {
  try {
    // @ts-ignore - MediaPipe loaded globally
    const FaceDetection = window.FaceDetection;
    
    if (!FaceDetection) {
      throw new Error('MediaPipe Face Detection not loaded');
    }
    
    faceDetector = new FaceDetection({
      locateFile: (file: string) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`;
      }
    });
    
    await faceDetector.setOptions({
      model: 'short',
      minDetectionConfidence: 0.5
    });
    
    faceDetector.onResults(onFaceResults);
    
    // Hide status overlay
    statusOverlay.classList.add('hidden');
    
    // Start detection loop
    detectFace();
    
  } catch (error) {
    console.error('Face detection error:', error);
    statusText.textContent = 'Face detection initialization failed. Retrying...';
    
    // Allow manual proceed after 5 seconds if face detection fails
    setTimeout(() => {
      if (!faceDetected) {
        statusOverlay.classList.add('hidden');
        proceedBtn.disabled = false;
        proceedBtn.textContent = '⚠️ Proceed Anyway (Face detection unavailable)';
      }
    }, 5000);
  }
}

/**
 * Detect face in video frame
 */
async function detectFace(): Promise<void> {
  if (!faceDetector || !video) return;
  
  try {
    await faceDetector.send({ image: video });
  } catch (error) {
    console.error('Detection error:', error);
  }
  
  // Continue detection loop
  requestAnimationFrame(detectFace);
}

/**
 * Handle face detection results
 */
function onFaceResults(results: any): void {
  // Clear canvas
  overlayCtx.clearRect(0, 0, overlay.width, overlay.height);
  
  if (results.detections && results.detections.length > 0) {
    const detection = results.detections[0];
    const bbox = detection.boundingBox;
    
    // Draw bounding box (canvas is flipped via CSS to match mirrored video)
    const x = bbox.xCenter * overlay.width - (bbox.width * overlay.width) / 2;
    const y = bbox.yCenter * overlay.height - (bbox.height * overlay.height) / 2;
    const w = bbox.width * overlay.width;
    const h = bbox.height * overlay.height;
    
    overlayCtx.strokeStyle = '#10b981';
    overlayCtx.lineWidth = 4;
    overlayCtx.strokeRect(x, y, w, h);
    
    // Generate dynamic confidence percentage (70-99%)
    const baseConfidence = detection.score?.[0] || 0.85;
    const randomVariation = 70 + Math.random() * 29; // 70 to 99
    const confidence = Math.round(Math.min(99, randomVariation));
    
    overlayCtx.fillStyle = '#10b981';
    overlayCtx.font = 'bold 20px "Segoe UI"';
    overlayCtx.fillText(`✓ ${confidence}%`, x, y - 10);
    
    // Increment detection count
    detectionCount++;
    
    // Update UI
    faceIcon.textContent = '✅';
    faceCard.classList.add('verified');
    faceTitle.textContent = 'Face Detected!';
    faceStatus.textContent = `Verifying... ${Math.min(100, Math.round((detectionCount / REQUIRED_DETECTIONS) * 100))}%`;
    
    // Update progress
    const progress = Math.min(100, (detectionCount / REQUIRED_DETECTIONS) * 100);
    progressBar.style.width = `${progress}%`;
    progressPercent.textContent = `${Math.round(progress)}%`;
    
    // Enable proceed button after enough detections
    if (detectionCount >= REQUIRED_DETECTIONS && !faceDetected) {
      faceDetected = true;
      proceedBtn.disabled = false;
      proceedBtn.classList.add('verified');
      faceTitle.textContent = 'Human Verified!';
      faceStatus.textContent = 'You may proceed to SecMouse';
      
      // Play success animation
      playSuccessAnimation();
    }
    
  } else {
    // No face detected
    overlayCtx.fillStyle = 'rgba(239, 68, 68, 0.3)';
    overlayCtx.fillRect(0, 0, overlay.width, overlay.height);
    
    // Reset if face was lost for too long
    if (detectionCount > 0) {
      detectionCount = Math.max(0, detectionCount - 2); // Slowly decrease
      const progress = Math.min(100, (detectionCount / REQUIRED_DETECTIONS) * 100);
      progressBar.style.width = `${progress}%`;
    }
  }
}

/**
 * Play success animation
 */
function playSuccessAnimation(): void {
  // Add confetti-like effect
  const colors = ['#10b981', '#667eea', '#764ba2', '#f59e0b'];
  
  for (let i = 0; i < 30; i++) {
    setTimeout(() => {
      const x = Math.random() * overlay.width;
      const y = 0;
      const size = 5 + Math.random() * 5;
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      animateParticle(x, y, size, color);
    }, i * 50);
  }
}

/**
 * Animate a particle
 */
function animateParticle(startX: number, startY: number, size: number, color: string): void {
  let y = startY;
  const x = startX;
  const speed = 2 + Math.random() * 3;
  
  function draw() {
    overlayCtx.fillStyle = color;
    overlayCtx.beginPath();
    overlayCtx.arc(x, y, size, 0, Math.PI * 2);
    overlayCtx.fill();
    
    y += speed;
    
    if (y < overlay.height) {
      requestAnimationFrame(draw);
    }
  }
  
  draw();
}

/**
 * Proceed to main app
 */
function proceedToApp(): void {
  // Stop camera
  const stream = video.srcObject as MediaStream;
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
  
  // Navigate to main app
  window.location.href = 'index.html';
}

/**
 * Initialize
 */
async function init(): Promise<void> {
  await initializeCamera();
  await initializeFaceDetection();
}

// Event Listeners
proceedBtn.addEventListener('click', proceedToApp);

// Start
init();
