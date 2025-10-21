/**
 * ViewModel - Renderer Process Controller
 * Coordinates between View (UI) and Model (detection modules)
 * Handles MediaPipe pipeline, gesture processing, UI updates, and IPC
 */

import { HandResult, initializeHands, disposeHands, getPrimaryHand } from '../model/handTracking.js';
import { FacePresenceResult, initializeFaceDetector, disposeFaceDetector, detectFacePresence, isFacePresenceAvailable } from '../model/facePresence.js';
import { GestureAction, GestureState, createGestureState, analyzeGesture, resetGestureState } from '../model/gestureDetection.js';
import { FPSTracker, formatTimestamp, LogLevel } from '../model/utils.js';

/**
 * ViewModel class - manages the entire renderer pipeline
 * Note: Window.electronAPI types are defined in src/types.d.ts
 */
class ViewModel {
  // DOM elements
  private video: HTMLVideoElement;
  private overlay: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private debugDiv: HTMLElement;
  private statusSpan: HTMLElement;
  private fpsSpan: HTMLElement;
  private startTimeSpan: HTMLElement;
  private startStopBtn: HTMLButtonElement;
  private thumbStatusSpan: HTMLElement;
  private indexStatusSpan: HTMLElement;
  private middleStatusSpan: HTMLElement;
  private ringStatusSpan: HTMLElement;
  private pinkyStatusSpan: HTMLElement;

  // State
  private isActive: boolean = false;
  private startTime: Date | null = null;
  private config: any = {};
  private gestureState: GestureState;
  private fpsTracker: FPSTracker;
  private lastFpsUpdate: number = 0;
  private animationFrameId: number | null = null;
  private currentHands: HandResult[] = [];
  private currentFacePresence: FacePresenceResult | null = null;
  private faceVerified: boolean = true; // Start with face verified to allow immediate hand control
  private lastGestureAction: GestureAction | null = null;
  private clickFlashFrames: number = 0;
  private hasLoggedFirstDetection: boolean = false;
  private lastLeftClickTime: number = 0;
  private lastRightClickTime: number = 0;
  private clickDisplayDuration: number = 1000; // milliseconds

  constructor() {
    console.log('[ViewModel] Constructor called');
    
    // Initialize DOM references
    this.video = document.getElementById('video') as HTMLVideoElement;
    this.overlay = document.getElementById('overlay') as HTMLCanvasElement;
    this.overlayCtx = this.overlay.getContext('2d')!;
    this.debugDiv = document.getElementById('debug') as HTMLElement;
    this.statusSpan = document.getElementById('status') as HTMLElement;
    this.fpsSpan = document.getElementById('fps') as HTMLElement;
    this.startTimeSpan = document.getElementById('startTime') as HTMLElement;
    this.startStopBtn = document.getElementById('startStopBtn') as HTMLButtonElement;
    this.thumbStatusSpan = document.getElementById('thumbStatus') as HTMLElement;
    this.indexStatusSpan = document.getElementById('indexStatus') as HTMLElement;
    this.middleStatusSpan = document.getElementById('middleStatus') as HTMLElement;
    this.ringStatusSpan = document.getElementById('ringStatus') as HTMLElement;
    this.pinkyStatusSpan = document.getElementById('pinkyStatus') as HTMLElement;

    console.log('[ViewModel] DOM elements initialized');

    // Initialize state (must happen before validation)
    this.gestureState = createGestureState();
    this.fpsTracker = new FPSTracker(30);

    // Verify critical elements
    if (!this.video || !this.overlay || !this.debugDiv || !this.statusSpan || !this.startStopBtn) {
      console.error('[ViewModel] Missing critical DOM elements!');
      alert('Error: Failed to initialize application. Missing DOM elements.');
      throw new Error('Missing critical DOM elements');
    }

    // Bind event listeners
    this.startStopBtn.addEventListener('click', () => {
      console.log('[ViewModel] Start/Stop button clicked');
      this.toggleStartStop();
    });

    // Listen for configuration updates from main process
    if (window.electronAPI) {
      window.electronAPI.onConfigUpdate((config) => {
        this.config = config;
        this.appendDebug('Configuration loaded from main process', LogLevel.SUCCESS);
        
        // Update gesture state with new config
        if (config.pointer) {
          this.gestureState.positionFilter.setAlpha(config.pointer.smoothingAlpha ?? 0.3);
        }
        if (config.gesture) {
          this.gestureState.clickDebouncer.setDelay(config.gesture.clickDebounceMs ?? 350);
        }
      });
    }

    // Face detection DISABLED - it causes hand tracking to fail
    // Hand tracking works perfectly without face verification
    this.faceVerified = true; // Always allow hand control

    // Intercept console messages and show in debug panel
    this.setupConsoleInterception();

    this.appendDebug('ViewModel initialized - Ready to start', LogLevel.SUCCESS);
    this.appendDebug('Click the START button to begin hand tracking', LogLevel.INFO);
  }

  /**
   * Intercept console.log/error/warn and display in debug panel
   */
  private setupConsoleInterception(): void {
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args: any[]) => {
      originalLog.apply(console, args);
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      if (message.includes('[') && message.includes(']')) {
        this.appendDebug(message, LogLevel.INFO);
      }
    };

    console.error = (...args: any[]) => {
      originalError.apply(console, args);
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      this.appendDebug(message, LogLevel.ERROR);
    };

    console.warn = (...args: any[]) => {
      originalWarn.apply(console, args);
      const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
      ).join(' ');
      this.appendDebug(message, LogLevel.WARNING);
    };
  }

  /**
   * Toggle Start/Stop button behavior
   */
  private async toggleStartStop(): Promise<void> {
    console.log('[ViewModel] ========================================');
    console.log('[ViewModel] START BUTTON CLICKED');
    console.log('[ViewModel] Current isActive state:', this.isActive);
    console.log('[ViewModel] ========================================');
    this.appendDebug('========================================', LogLevel.INFO);
    this.appendDebug('START BUTTON CLICKED', LogLevel.INFO);
    this.appendDebug(`Current state: ${this.isActive ? 'ACTIVE (will stop)' : 'INACTIVE (will start)'}`, LogLevel.INFO);
    this.appendDebug('========================================', LogLevel.INFO);
    
    if (!this.isActive) {
      console.log('[ViewModel] Calling start() function...');
      this.appendDebug('→ Calling start() function...', LogLevel.INFO);
      await this.start();
      console.log('[ViewModel] start() function completed');
      this.appendDebug('→ start() function completed', LogLevel.SUCCESS);
    } else {
      console.log('[ViewModel] Calling stop() function...');
      this.appendDebug('→ Calling stop() function...', LogLevel.INFO);
      this.stop();
      console.log('[ViewModel] stop() function completed');
      this.appendDebug('→ stop() function completed', LogLevel.SUCCESS);
    }
  }

  /**
   * Start detection pipeline
   */
  private async start(): Promise<void> {
    try {
      console.log('[ViewModel] STEP 1: Entering start() function');
      this.appendDebug('STEP 1: Entering start() function', LogLevel.INFO);
      
      console.log('[ViewModel] STEP 2: Setting status to "Starting..."');
      this.appendDebug('STEP 2: Setting status to "Starting..."', LogLevel.INFO);
      this.setStatus('Starting...', true);
      
      console.log('[ViewModel] STEP 3: Disabling start button');
      this.appendDebug('STEP 3: Disabling start button', LogLevel.INFO);
      this.startStopBtn.disabled = true;

      // Check if MediaPipe is loaded
      console.log('[ViewModel] STEP 4: Checking if MediaPipe Hands is loaded');
      this.appendDebug('STEP 4: Checking if MediaPipe Hands is loaded', LogLevel.INFO);
      console.log('[ViewModel] window.Hands type:', typeof window.Hands);
      this.appendDebug(`window.Hands type: ${typeof window.Hands}`, LogLevel.INFO);
      
      if (typeof window.Hands === 'undefined') {
        throw new Error('MediaPipe Hands not loaded. Please reload the page.');
      }
      console.log('[ViewModel] STEP 5: MediaPipe Hands library detected ✓');
      this.appendDebug('STEP 5: MediaPipe Hands library detected ✓', LogLevel.SUCCESS);

      // Set canvas size to match video when metadata loads
      console.log('[ViewModel] STEP 6: Setting up canvas size handlers');
      this.appendDebug('STEP 6: Setting up canvas size handlers', LogLevel.INFO);
      
      const setupCanvasSize = () => {
        console.log('[ViewModel] setupCanvasSize() called - video dimensions:', this.video.videoWidth, 'x', this.video.videoHeight);
        if (this.video.videoWidth > 0 && this.video.videoHeight > 0) {
          this.overlay.width = this.video.videoWidth;
          this.overlay.height = this.video.videoHeight;
          this.appendDebug(`Canvas sized: ${this.overlay.width}x${this.overlay.height}`, LogLevel.SUCCESS);
          console.log('[ViewModel] Canvas sized:', this.overlay.width, 'x', this.overlay.height);
        } else {
          console.warn('[ViewModel] Video dimensions not yet available');
          this.appendDebug('Video dimensions not yet available', LogLevel.WARNING);
        }
      };

      this.video.addEventListener('loadedmetadata', () => {
        console.log('[ViewModel] EVENT: loadedmetadata fired');
        this.appendDebug('EVENT: Video metadata loaded', LogLevel.INFO);
        setupCanvasSize();
      });
      
      this.video.addEventListener('playing', () => {
        console.log('[ViewModel] EVENT: playing fired');
        this.appendDebug('EVENT: Camera stream is playing', LogLevel.SUCCESS);
        setupCanvasSize();
      });

      // Initialize MediaPipe Hands
      console.log('[ViewModel] STEP 7: About to call initializeHands()');
      this.appendDebug('STEP 7: Calling initializeHands()...', LogLevel.INFO);
      console.log('[ViewModel] Parameters:', {
        videoElement: this.video,
        hasCallback: typeof this.onHandsResults === 'function',
        config: this.config.detection
      });
      
      await initializeHands(
        this.video,
        (hands: HandResult[]) => this.onHandsResults(hands),
        this.config.detection
      );
      
      console.log('[ViewModel] STEP 8: initializeHands() completed successfully ✓');
      this.appendDebug('STEP 8: Hand tracking initialized ✓', LogLevel.SUCCESS);

      // Update state
      console.log('[ViewModel] STEP 9: Updating internal state');
      this.appendDebug('STEP 9: Updating internal state', LogLevel.INFO);
      this.isActive = true;
      this.startTime = new Date();
      this.startTimeSpan.textContent = this.startTime.toLocaleTimeString();
      console.log('[ViewModel] State updated - isActive:', this.isActive, 'startTime:', this.startTime);
      
      // Update UI
      console.log('[ViewModel] STEP 10: Updating UI elements');
      this.appendDebug('STEP 10: Updating UI elements', LogLevel.INFO);
      this.startStopBtn.textContent = 'Stop';
      this.startStopBtn.classList.add('stop');
      this.startStopBtn.disabled = false;
      console.log('[ViewModel] Button updated - text:', this.startStopBtn.textContent, 'disabled:', this.startStopBtn.disabled);
      
      console.log('[ViewModel] STEP 11: Setting status to "Detecting..."');
      this.appendDebug('STEP 11: Setting status to "Detecting..."', LogLevel.INFO);
      this.setStatus('Detecting...', false);
      
      console.log('[ViewModel] STEP 12: ✓✓✓ STARTUP COMPLETE ✓✓✓');
      this.appendDebug('========================================', LogLevel.SUCCESS);
      this.appendDebug('✓✓✓ STARTUP COMPLETE ✓✓✓', LogLevel.SUCCESS);
      this.appendDebug('Camera is active and detecting hands', LogLevel.SUCCESS);
      this.appendDebug('Wave your hand in front of the camera!', LogLevel.INFO);
      this.appendDebug('========================================', LogLevel.SUCCESS);

      // Start render loop
      console.log('[ViewModel] STEP 13: Starting render loop');
      this.appendDebug('STEP 13: Starting render loop', LogLevel.INFO);
      this.renderLoop();
      console.log('[ViewModel] Render loop started');
      
    } catch (error) {
      console.error('[ViewModel] ❌ ERROR in start():', error);
      console.error('[ViewModel] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      this.setStatus('Camera Error', true);
      this.appendDebug('========================================', LogLevel.ERROR);
      this.appendDebug(`❌ ERROR: ${error}`, LogLevel.ERROR);
      if (error instanceof Error && error.stack) {
        this.appendDebug(`Stack: ${error.stack.split('\n')[0]}`, LogLevel.ERROR);
      }
      this.appendDebug('========================================', LogLevel.ERROR);
      this.startStopBtn.disabled = false;
    }
  }

  /**
   * Stop detection pipeline
   */
  private stop(): void {
    try {
      this.setStatus('Stopping...', false);

      // Dispose MediaPipe Hands
      disposeHands();
      
      // Dispose Face Presence Detector
      disposeFaceDetector();

      // Reset state
      this.isActive = false;
      this.startTime = null;
      this.hasLoggedFirstDetection = false;
      resetGestureState(this.gestureState);
      this.currentHands = [];
      this.currentFacePresence = null;
      this.faceVerified = false;
      this.lastGestureAction = null;

      // Cancel animation frame
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }

      // Update UI
      this.startStopBtn.textContent = 'Start';
      this.startStopBtn.classList.remove('stop');
      this.startTimeSpan.textContent = '--';
      this.fpsSpan.textContent = '0';
      
      this.setStatus('Stopped', true);
      this.appendDebug('Detection stopped', LogLevel.INFO);

      // Clear overlay
      this.clearOverlay();
    } catch (error) {
      console.error('[ViewModel] Error stopping:', error);
      this.appendDebug(`Error stopping: ${error}`, LogLevel.ERROR);
    }
  }

  /**
   * Callback for MediaPipe Hands results
   */
  private onHandsResults(hands: HandResult[]): void {
    this.currentHands = hands;
    
    // Log first detection
    if (hands.length > 0 && this.isActive) {
      // Only log once per session to avoid spam
      if (!this.hasLoggedFirstDetection) {
        this.appendDebug(`Hand detected! Tracking ${hands.length} hand(s)`, LogLevel.SUCCESS);
        this.hasLoggedFirstDetection = true;
      }
      this.processGesture(hands);
    }
  }

  /**
   * Process hand gestures and update pointer
   */
  private processGesture(hands: HandResult[]): void {
    // Always process gestures - no face verification
    
    // Get primary hand (prefer right hand)
    const primaryHand = getPrimaryHand(hands);
    if (!primaryHand) return;

    // Get actual system screen dimensions (not window size)
    // Use availWidth/availHeight which excludes taskbar, then add buffer
    const systemWidth = window.screen.width;
    const systemHeight = window.screen.height;
    
    // Analyze gesture with actual screen dimensions
    const action = analyzeGesture(
      this.gestureState,
      primaryHand,
      {
        pinchDistanceThreshold: this.config.gesture?.pinchDistanceThreshold ?? 0.05,
        velocityClickThreshold: this.config.pointer?.velocityClickThreshold ?? 0.02,
        twoFingerMinDistance: this.config.gesture?.twoFingerMinDistance ?? 0.08,
        screenWidth: systemWidth,
        screenHeight: systemHeight
      }
    );

    this.lastGestureAction = action;

    // Update individual finger status displays
    if (action.fingerStates) {
      const updateFingerDisplay = (element: HTMLElement, state: number) => {
        element.textContent = state.toString();
        element.style.color = state === 1 ? '#3eda8f' : '#ff4d4d';
      };
      
      updateFingerDisplay(this.thumbStatusSpan, action.fingerStates.thumb);
      updateFingerDisplay(this.indexStatusSpan, action.fingerStates.index);
      updateFingerDisplay(this.middleStatusSpan, action.fingerStates.middle);
      updateFingerDisplay(this.ringStatusSpan, action.fingerStates.ring);
      updateFingerDisplay(this.pinkyStatusSpan, action.fingerStates.pinky);
    }

    // Handle click actions
    if (action.click) {
      this.handleClick(action.click);
    }

    // Send pointer position to main process (IPC)
    // Flip X coordinate to match mirrored video display
    if (this.config.nativeMouse?.enabled && window.electronAPI) {
      const systemWidth = window.screen.width;
      const flippedX = systemWidth - action.pointer.x; // Invert X axis using actual screen width
      window.electronAPI.sendMouseMove(flippedX, action.pointer.y);
    }
  }

  /**
   * Handle face presence detection result
   */
  private handleFacePresenceResult(result: FacePresenceResult): void {
    this.currentFacePresence = result;
    
    // Update face verification status
    const wasFaceVerified = this.faceVerified;
    this.faceVerified = result.hasFace;
    
    // Log status changes (only log significant changes)
    if (this.faceVerified && !wasFaceVerified) {
      console.log('[ViewModel] ✓ Face verified — control active');
      this.setStatus('✓ Face verified — control active', false);
    } else if (!this.faceVerified && wasFaceVerified) {
      console.log('[ViewModel] ⚠ Face lost — control paused');
      this.setStatus('⚠ No face detected — control paused', false);
    }
  }

  /**
   * Handle click action
   */
  private handleClick(button: 'left' | 'right'): void {
    const clickType = button === 'left' ? 'Left Click' : 'Right Click';
    this.setStatus(clickType, true);
    
    // Track click timestamps for display
    const now = performance.now();
    if (button === 'left') {
      this.lastLeftClickTime = now;
    } else {
      this.lastRightClickTime = now;
    }
    
    // Visual feedback
    this.clickFlashFrames = 10;

    // Send click to main process (IPC)
    console.log('🖱️ [ViewModel] Attempting to send click to main process:', button);
    console.log('🖱️ [ViewModel] nativeMouse.enabled:', this.config.nativeMouse?.enabled);
    console.log('🖱️ [ViewModel] window.electronAPI exists:', !!window.electronAPI);
    
    if (this.config.nativeMouse?.enabled && window.electronAPI) {
      console.log('🖱️ [ViewModel] ✓ SENDING IPC MOUSE CLICK:', button.toUpperCase());
      window.electronAPI.sendMouseClick(button);
    } else {
      console.error('🖱️ [ViewModel] ✗ Cannot send click - config or API missing');
    }
  }

  /**
   * Main render loop using requestAnimationFrame
   */
  private renderLoop(): void {
    if (!this.isActive) return;

    // Track FPS
    this.fpsTracker.tick();
    
    // Debug: Log every 100 frames
    if (this.fpsTracker.getFPS() > 0 && Math.random() < 0.01) {
      console.log('[ViewModel] Render loop active, FPS:', this.fpsTracker.getFPS().toFixed(1));
    }

    // Update FPS display periodically
    const now = performance.now();
    if (now - this.lastFpsUpdate > (this.config.ui?.fpsUpdateIntervalMs ?? 500)) {
      const fps = this.fpsTracker.getFPS();
      this.fpsSpan.textContent = fps.toFixed(1);
      this.lastFpsUpdate = now;
    }

    // Draw overlay
    this.drawOverlay();

    // Face detection DISABLED to prevent breaking hand tracking

    // Continue loop
    this.animationFrameId = requestAnimationFrame(() => this.renderLoop());
  }

  /**
   * Draw overlay with landmarks, pointer, and visual feedback
   */
  private drawOverlay(): void {
    if (!this.overlayCtx) return;

    // Clear canvas
    this.clearOverlay();

    const ctx = this.overlayCtx;
    const width = this.overlay.width;
    const height = this.overlay.height;

    // Draw click flash effect
    if (this.clickFlashFrames > 0) {
      ctx.fillStyle = `rgba(62, 218, 143, ${this.clickFlashFrames / 10 * 0.3})`;
      ctx.fillRect(0, 0, width, height);
      this.clickFlashFrames--;
    }

    // Draw hand landmarks
    if (this.currentHands.length > 0) {
      for (const hand of this.currentHands) {
        this.drawHandLandmarks(ctx, hand, width, height);
        this.drawHandLabel(ctx, hand, width, height);
      }
    }

    // Draw pointer
    if (this.lastGestureAction) {
      this.drawPointer(ctx, this.lastGestureAction, width, height);
    }

    // Draw click indicator
    this.drawClickIndicator(ctx, width, height);

    // Draw face presence bounding box (if detected)
    if (this.currentFacePresence && this.currentFacePresence.hasFace && this.currentFacePresence.bbox) {
      this.drawFacePresenceBbox(ctx, this.currentFacePresence);
    }
  }

  /**
   * Draw hand landmarks on overlay
   */
  private drawHandLandmarks(
    ctx: CanvasRenderingContext2D,
    hand: HandResult,
    width: number,
    height: number
  ): void {
    const strokeWidth = this.config.ui?.overlayStrokeWidth ?? 2;

    // Draw landmarks
    ctx.fillStyle = hand.handedness === 'Right' ? '#3eda8f' : '#4da6ff';
    for (const landmark of hand.landmarks) {
      const x = landmark.x * width;
      const y = landmark.y * height;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Draw connections (simplified - draw fingers)
    ctx.strokeStyle = hand.handedness === 'Right' ? '#3eda8f' : '#4da6ff';
    ctx.lineWidth = strokeWidth;

    const connections = [
      [0, 1, 2, 3, 4],     // Thumb
      [0, 5, 6, 7, 8],     // Index
      [0, 9, 10, 11, 12],  // Middle
      [0, 13, 14, 15, 16], // Ring
      [0, 17, 18, 19, 20]  // Pinky
    ];

    for (const chain of connections) {
      ctx.beginPath();
      ctx.moveTo(hand.landmarks[chain[0]].x * width, hand.landmarks[chain[0]].y * height);
      for (let i = 1; i < chain.length; i++) {
        ctx.lineTo(hand.landmarks[chain[i]].x * width, hand.landmarks[chain[i]].y * height);
      }
      ctx.stroke();
    }
  }

  /**
   * Draw hand label showing which hand (Left/Right)
   */
  private drawHandLabel(
    ctx: CanvasRenderingContext2D,
    hand: HandResult,
    width: number,
    height: number
  ): void {
    // Get wrist position (landmark 0) to place the label
    const wrist = hand.landmarks[0];
    const x = wrist.x * width;
    const y = wrist.y * height;

    // Set label style
    const color = hand.handedness === 'Right' ? '#3eda8f' : '#4da6ff';
    const emoji = hand.handedness === 'Right' ? '👉' : '👈';
    const text = `${emoji} ${hand.handedness.toUpperCase()} HAND`;
    
    // Draw background box
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    const metrics = ctx.measureText(text);
    const padding = 8;
    const boxWidth = metrics.width + padding * 2;
    const boxHeight = 24;
    const boxX = x - boxWidth / 2;
    const boxY = y - boxHeight - 20; // Position above the wrist

    // Draw semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
    
    // Draw border
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
    
    // Draw text
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, boxY + boxHeight / 2);
    
    // Draw confidence percentage
    const confidenceText = `${(hand.confidence * 100).toFixed(0)}%`;
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(confidenceText, x, boxY + boxHeight + 15);
  }

  /**
   * Draw click indicator showing recent left/right clicks
   */
  private drawClickIndicator(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): void {
    const now = performance.now();
    const padding = 20;
    const boxHeight = 50;
    const boxWidth = 180;
    
    // Left Click Indicator (bottom left corner)
    const leftClickAge = now - this.lastLeftClickTime;
    if (leftClickAge < this.clickDisplayDuration) {
      const opacity = 1 - (leftClickAge / this.clickDisplayDuration);
      const boxX = padding;
      const boxY = height - boxHeight - padding;
      
      // Draw background
      ctx.fillStyle = `rgba(62, 218, 143, ${opacity * 0.3})`;
      ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw border
      ctx.strokeStyle = `rgba(62, 218, 143, ${opacity})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw text
      ctx.fillStyle = `rgba(62, 218, 143, ${opacity})`;
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🖱️ LEFT CLICK', boxX + boxWidth / 2, boxY + boxHeight / 2);
    }
    
    // Right Click Indicator (bottom right corner)
    const rightClickAge = now - this.lastRightClickTime;
    if (rightClickAge < this.clickDisplayDuration) {
      const opacity = 1 - (rightClickAge / this.clickDisplayDuration);
      const boxX = width - boxWidth - padding;
      const boxY = height - boxHeight - padding;
      
      // Draw background
      ctx.fillStyle = `rgba(255, 170, 0, ${opacity * 0.3})`;
      ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw border
      ctx.strokeStyle = `rgba(255, 170, 0, ${opacity})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw text
      ctx.fillStyle = `rgba(255, 170, 0, ${opacity})`;
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🖱️ RIGHT CLICK', boxX + boxWidth / 2, boxY + boxHeight / 2);
    }
  }

  /**
   * Draw pointer indicator
   */
  private drawPointer(
    ctx: CanvasRenderingContext2D,
    action: GestureAction,
    width: number,
    height: number
  ): void {
    // Convert screen coordinates back to canvas coordinates
    const x = (action.pointer.x / screen.width) * width;
    const y = (action.pointer.y / screen.height) * height;

    const radius = this.config.ui?.pointerRadius ?? 8;

    // Draw pointer circle
    ctx.fillStyle = action.click ? '#ff4d4d' : '#ffaa00';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Draw crosshair
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - radius - 5, y);
    ctx.lineTo(x + radius + 5, y);
    ctx.moveTo(x, y - radius - 5);
    ctx.lineTo(x, y + radius + 5);
    ctx.stroke();
  }

  /**
   * Draw face presence bounding box
   */
  private drawFacePresenceBbox(ctx: CanvasRenderingContext2D, facePresence: FacePresenceResult): void {
    if (!facePresence.bbox) return;
    
    const width = this.overlay.width;
    const height = this.overlay.height;
    
    // Convert normalized coordinates to canvas pixels
    const x = facePresence.bbox.x * width;
    const y = facePresence.bbox.y * height;
    const w = facePresence.bbox.w * width;
    const h = facePresence.bbox.h * height;
    
    // Draw bounding box - green if face verified
    ctx.strokeStyle = this.faceVerified ? '#3eda8f' : '#4da6ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    
    // Draw label with verification status
    const label = this.faceVerified ? '✓ Face Verified' : 'Face Detected';
    ctx.fillStyle = this.faceVerified ? '#3eda8f' : '#4da6ff';
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${label} (${(facePresence.confidence * 100).toFixed(0)}%)`, x, y - 8);
  }

  /**
   * Clear overlay canvas
   */
  private clearOverlay(): void {
    this.overlayCtx.clearRect(0, 0, this.overlay.width, this.overlay.height);
  }

  /**
   * Update status text and optionally log to debug
   */
  private setStatus(message: string, log: boolean = false): void {
    this.statusSpan.textContent = message;

    // Update status color based on message
    this.statusSpan.classList.remove('status-idle', 'status-active', 'status-error');
    if (message.toLowerCase().includes('error') || message.toLowerCase().includes('failed')) {
      this.statusSpan.classList.add('status-error');
    } else if (message.toLowerCase().includes('detecting') || message.toLowerCase().includes('click')) {
      this.statusSpan.classList.add('status-active');
    } else {
      this.statusSpan.classList.add('status-idle');
    }

    // Log to debug panel if requested
    if (log) {
      const level = message.toLowerCase().includes('error') ? LogLevel.ERROR :
                    message.toLowerCase().includes('success') ? LogLevel.SUCCESS :
                    LogLevel.INFO;
      this.appendDebug(message, level);
    }
  }

  /**
   * Append message to debug panel
   */
  private appendDebug(message: string, level: LogLevel = LogLevel.INFO): void {
    const timestamp = formatTimestamp();
    const p = document.createElement('p');
    p.className = `debug-message ${level}`;
    p.textContent = `[${timestamp}] ${message}`;
    
    this.debugDiv.appendChild(p);

    // Auto-scroll to bottom
    this.debugDiv.scrollTop = this.debugDiv.scrollHeight;

    // Limit debug messages (keep last 100)
    const maxMessages = 100;
    while (this.debugDiv.children.length > maxMessages) {
      this.debugDiv.removeChild(this.debugDiv.firstChild!);
    }
  }
}

// Initialize ViewModel when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new ViewModel();
  });
} else {
  new ViewModel();
}
