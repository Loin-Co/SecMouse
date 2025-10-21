/**
 * Gesture Detection Module
 * Analyzes hand landmarks to detect gestures and generate pointer actions
 * Pure model module - stateless, returns serializable data
 */

import { HandResult, HandLandmark, getLandmark } from './handTracking.js';
import { Point2D, Point3D, distance3D, EMAFilter, Debouncer } from './utils.js';

/**
 * Gesture action result
 */
export interface GestureAction {
  pointer: Point2D; // Pointer position (screen or normalized coordinates)
  click: 'left' | 'right' | null; // Click action if detected
  gestureType: 'none' | 'pinch' | 'point' | 'two-finger'; // Type of gesture detected
  fingerCount?: number; // Number of fingers extended (for debugging)
  fingerStates?: {
    thumb: number;    // 1 = open, 0 = closed
    index: number;    // 1 = open, 0 = closed
    middle: number;   // 1 = open, 0 = closed
    ring: number;     // 1 = open, 0 = closed
    pinky: number;    // 1 = open, 0 = closed
  };
}

/**
 * Gesture detector state (maintains temporal information)
 */
export interface GestureState {
  previousPointer: Point2D | null;
  previousRawPointer: Point2D | null; // Track raw position for velocity calculation
  previousPinchDistance: number | null;
  clickDebouncer: Debouncer;
  positionFilter: EMAFilter;
  framesSinceLastClick: number;
  lastFrameTime: number; // Track time for velocity calculation
}

/**
 * Create initial gesture state
 */
export function createGestureState(config?: {
  smoothingAlpha?: number;
  clickDebounceMs?: number;
}): GestureState {
  return {
    previousPointer: null,
    previousRawPointer: null,
    previousPinchDistance: null,
    clickDebouncer: new Debouncer(config?.clickDebounceMs ?? 350),
    positionFilter: new EMAFilter(config?.smoothingAlpha ?? 0.25), // Increased from 0.15 for faster response while keeping smooth
    framesSinceLastClick: 0,
    lastFrameTime: performance.now()
  };
}

/**
 * Analyze hand gesture and generate pointer action
 * @param state - Previous gesture state (for temporal analysis)
 * @param handResult - Current hand detection result
 * @param config - Configuration thresholds
 * @returns GestureAction with pointer position and optional click
 */
export function analyzeGesture(
  state: GestureState,
  handResult: HandResult | null,
  config?: {
    pinchDistanceThreshold?: number;
    velocityClickThreshold?: number;
    twoFingerMinDistance?: number;
    screenWidth?: number;
    screenHeight?: number;
  }
): GestureAction {
  // Default configuration
  const cfg = {
    fingerBentThreshold: 0.6, // Ratio of bent distance
    screenWidth: config?.screenWidth ?? 1920,
    screenHeight: config?.screenHeight ?? 1080
  };

  // Increment frames counter
  state.framesSinceLastClick++;

  // No hand detected - return neutral action
  if (!handResult || handResult.landmarks.length < 21) {
    return {
      pointer: state.previousPointer ?? { x: cfg.screenWidth / 2, y: cfg.screenHeight / 2 },
      click: null,
      gestureType: 'none'
    };
  }

  // Get all key landmarks
  const indexTip = getLandmark(handResult, HandLandmark.INDEX_FINGER_TIP);
  const indexPip = getLandmark(handResult, HandLandmark.INDEX_FINGER_PIP);
  const indexMcp = getLandmark(handResult, HandLandmark.INDEX_FINGER_MCP);
  
  const middleTip = getLandmark(handResult, HandLandmark.MIDDLE_FINGER_TIP);
  const middlePip = getLandmark(handResult, HandLandmark.MIDDLE_FINGER_PIP);
  const middleMcp = getLandmark(handResult, HandLandmark.MIDDLE_FINGER_MCP);
  
  const ringTip = getLandmark(handResult, HandLandmark.RING_FINGER_TIP);
  const ringMcp = getLandmark(handResult, HandLandmark.RING_FINGER_MCP);
  
  const pinkyTip = getLandmark(handResult, HandLandmark.PINKY_TIP);
  const pinkyMcp = getLandmark(handResult, HandLandmark.PINKY_MCP);
  
  const thumbTip = getLandmark(handResult, HandLandmark.THUMB_TIP);
  const thumbMcp = getLandmark(handResult, HandLandmark.THUMB_MCP);
  
  const wrist = getLandmark(handResult, HandLandmark.WRIST);

  if (!indexTip || !indexMcp || !middleTip || !middleMcp || !ringTip || !ringMcp || 
      !pinkyTip || !pinkyMcp || !thumbTip || !thumbMcp || !wrist || !indexPip || !middlePip) {
    return {
      pointer: state.previousPointer ?? { x: cfg.screenWidth / 2, y: cfg.screenHeight / 2 },
      click: null,
      gestureType: 'none'
    };
  }

  // Helper function to check if finger is closed/bent
  const isFingerClosed = (tip: Point3D, mcp: Point3D, wrist: Point3D): boolean => {
    const tipToWrist = distance3D(tip, wrist);
    const mcpToWrist = distance3D(mcp, wrist);
    return tipToWrist < mcpToWrist * 1.2; // Tip is close to or behind MCP base
  };

  // Special function for thumb (moves differently - across the palm)
  const isThumbClosed = (thumbTip: Point3D, indexMcp: Point3D, wrist: Point3D): boolean => {
    // Thumb is closed if it's close to the index finger base or close to wrist
    const thumbToIndex = distance3D(thumbTip, indexMcp);
    const thumbToWrist = distance3D(thumbTip, wrist);
    const indexToWrist = distance3D(indexMcp, wrist);
    
    // Thumb is closed if it's very close to the palm (near index base)
    // Or if it's closer to wrist than normal
    return thumbToIndex < indexToWrist * 0.6 || thumbToWrist < indexToWrist * 0.8;
  };

  // Helper function to check if finger is extended
  const isFingerExtended = (tip: Point3D, mcp: Point3D, wrist: Point3D): boolean => {
    const tipToWrist = distance3D(tip, wrist);
    const mcpToWrist = distance3D(mcp, wrist);
    return tipToWrist > mcpToWrist * 1.4; // Tip is significantly beyond MCP base
  };

  // Check base hand state: thumb, ring, and pinky must be closed
  const thumbClosed = isThumbClosed(thumbTip, indexMcp, wrist);
  const ringClosed = isFingerClosed(ringTip, ringMcp, wrist);
  const pinkyClosed = isFingerClosed(pinkyTip, pinkyMcp, wrist);

  // Check if index and middle are extended or bent
  const indexExtended = isFingerExtended(indexTip, indexMcp, wrist);
  const middleExtended = isFingerExtended(middleTip, middleMcp, wrist);
  const ringExtended = isFingerExtended(ringTip, ringMcp, wrist);
  const pinkyExtended = isFingerExtended(pinkyTip, pinkyMcp, wrist);
  const thumbExtended = !thumbClosed; // Thumb: if not closed, it's extended

  // COUNT FINGERS UP (SIMPLE TEST)
  let fingersUp = 0;
  if (thumbExtended) fingersUp++;
  if (indexExtended) fingersUp++;
  if (middleExtended) fingersUp++;
  if (ringExtended) fingersUp++;
  if (pinkyExtended) fingersUp++;

  // Debug logging - show finger count every 15 frames
  if (state.framesSinceLastClick % 15 === 0) {
    // Calculate thumb distances for debugging
    const thumbToIndex = distance3D(thumbTip, indexMcp);
    const thumbToWrist = distance3D(thumbTip, wrist);
    const indexToWrist = distance3D(indexMcp, wrist);
    
    console.log('═══════════════════════════════════════');
    console.log('🖐️ FINGER COUNT TEST:', fingersUp);
    console.log('═══════════════════════════════════════');
    console.log('👍 Thumb:', thumbExtended ? '✓ UP' : '✗ down', 
                `(dist to index: ${thumbToIndex.toFixed(3)}, to wrist: ${thumbToWrist.toFixed(3)})`);
    console.log('☝️  Index:', indexExtended ? '✓ UP' : '✗ down');
    console.log('🖕 Middle:', middleExtended ? '✓ UP' : '✗ down');
    console.log('💍 Ring:', ringExtended ? '✓ UP' : '✗ down');
    console.log('🤙 Pinky:', pinkyExtended ? '✓ UP' : '✗ down');
  console.log('📏 Index base to wrist:', indexToWrist.toFixed(3));
  console.log('═══════════════════════════════════════');
}

// Use palm center (midpoint between wrist and middle finger MCP) as pointer position
const palmCenter = {
  x: (wrist.x + middleMcp.x) / 2,
  y: (wrist.y + middleMcp.y) / 2,
  z: (wrist.z + middleMcp.z) / 2
};

// Expand the mapping range to ensure full screen coverage
// Apply margin expansion so edges are reachable
const expandMargin = 0.15; // 15% expansion
const expandedX = (palmCenter.x - 0.5) * (1 + expandMargin) + 0.5;
const expandedY = (palmCenter.y - 0.5) * (1 + expandMargin) + 0.5;

const rawPointer: Point2D = {
  x: expandedX * cfg.screenWidth,
  y: expandedY * cfg.screenHeight
};

// Calculate velocity-based DPI acceleration
const currentTime = performance.now();
const deltaTime = (currentTime - state.lastFrameTime) / 1000; // Convert to seconds
state.lastFrameTime = currentTime;

let finalPointer: Point2D;

if (state.previousRawPointer && deltaTime > 0 && deltaTime < 0.1) {
  // Calculate hand movement velocity (pixels per second)
  const dx = rawPointer.x - state.previousRawPointer.x;
  const dy = rawPointer.y - state.previousRawPointer.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const velocity = distance / deltaTime; // pixels/second
  
  // Dead zone: ignore tiny movements to stabilize pointer when hand is steady
  const deadZoneRadius = 5; // pixels - movements smaller than this are ignored (reduced from 8 for better response)
  if (distance < deadZoneRadius) {
    // Hand is very steady - keep previous position completely still
    finalPointer = state.previousPointer ?? rawPointer;
  } else {
    // Enhanced DPI scaling - faster but stable
    const minVelocity = 50;   // Start acceleration earlier (was 100)
    const maxVelocity = 800;  // Max acceleration at lower speed (was 1000)
    const baseMultiplier = 3.5; // Much faster base speed (was 1.5)
    const maxMultiplier = 8.0;  // Higher max speed (was 5.0)
    
    let dpiMultiplier = baseMultiplier;
    
    if (velocity > minVelocity) {
      const velocityRatio = Math.min((velocity - minVelocity) / (maxVelocity - minVelocity), 1.0);
      dpiMultiplier = baseMultiplier + (velocityRatio * (maxMultiplier - baseMultiplier));
    }
    
    // Apply DPI multiplier to the delta movement
    const acceleratedDx = dx * dpiMultiplier;
    const acceleratedDy = dy * dpiMultiplier;
    
    // Calculate new position based on previous position + accelerated delta
    const acceleratedPointer: Point2D = {
      x: (state.previousPointer?.x ?? rawPointer.x) + acceleratedDx,
      y: (state.previousPointer?.y ?? rawPointer.y) + acceleratedDy
    };
    
    // Clamp to screen bounds
    acceleratedPointer.x = Math.max(0, Math.min(cfg.screenWidth, acceleratedPointer.x));
    acceleratedPointer.y = Math.max(0, Math.min(cfg.screenHeight, acceleratedPointer.y));
    
    // Adaptive smoothing based on velocity
    // Balanced: stable but responsive
    let smoothingFactor: number;
    if (velocity < 50) {
      smoothingFactor = 0.12; // Smooth for tiny movements (increased from 0.08)
    } else if (velocity < 200) {
      smoothingFactor = 0.20; // Smooth for slow movements (increased from 0.12)
    } else if (velocity < 500) {
      smoothingFactor = 0.35; // Balanced for medium movements (increased from 0.25)
    } else if (velocity < 1000) {
      smoothingFactor = 0.55; // Responsive for fast movements (increased from 0.45)
    } else {
      smoothingFactor = 0.80; // Very responsive for very fast movements (increased from 0.70)
    }
    
    const smoothedPointer = {
      x: acceleratedPointer.x * smoothingFactor + (state.previousPointer?.x ?? acceleratedPointer.x) * (1 - smoothingFactor),
      y: acceleratedPointer.y * smoothingFactor + (state.previousPointer?.y ?? acceleratedPointer.y) * (1 - smoothingFactor)
    };
    
    // Apply additional EMA filter for extra stability
    finalPointer = state.positionFilter.filter(smoothedPointer.x, smoothedPointer.y);
    
    // Debug log velocity occasionally
    if (state.framesSinceLastClick % 20 === 0 && velocity > 50) {
      console.log(`[Velocity] Speed: ${velocity.toFixed(0)} px/s, DPI: ${dpiMultiplier.toFixed(2)}x, Smooth: ${smoothingFactor.toFixed(2)}`);
    }
  }
} else {
  // First frame or time delta too large - use raw position
  finalPointer = state.positionFilter.filter(rawPointer.x, rawPointer.y);
}

state.previousRawPointer = rawPointer;
state.previousPointer = finalPointer;

  let clickAction: 'left' | 'right' | null = null;
  let gestureType: 'none' | 'pinch' | 'point' | 'two-finger' = 'none';

  // Check which hand we're using
  const isRightHand = handResult.handedness === 'Right';

  // Only detect clicks if base fingers (thumb, ring, pinky) are closed
  if (thumbClosed && ringClosed && pinkyClosed) {
    // Simplified: Same gestures for both hands
    // Index bent = LEFT CLICK
    // Middle bent = RIGHT CLICK
    
    // Case 1: Index bent, Middle extended = LEFT CLICK
    if (!indexExtended && middleExtended) {
      gestureType = 'pinch';
      console.log('[GestureDetection] Index bent = LEFT CLICK GESTURE');
      if (state.clickDebouncer.canExecute() && state.framesSinceLastClick > 30) {
        clickAction = 'left';
        state.framesSinceLastClick = 0;
        console.log('[GestureDetection] ✓✓✓ LEFT CLICK TRIGGERED ✓✓✓');
      }
    }
    // Case 2: Middle bent, Index extended = RIGHT CLICK
    else if (indexExtended && !middleExtended) {
      gestureType = 'two-finger';
      console.log('[GestureDetection] Middle bent = RIGHT CLICK GESTURE');
      if (state.clickDebouncer.canExecute() && state.framesSinceLastClick > 30) {
        clickAction = 'right';
        state.framesSinceLastClick = 0;
        console.log('[GestureDetection] ✓✓✓ RIGHT CLICK TRIGGERED ✓✓✓');
      }
    }
    // Case 3: Both extended = Just pointing, no click
    else if (indexExtended && middleExtended) {
      gestureType = 'point';
      console.log('[GestureDetection] Both fingers extended = POINT (no click)');
    }
    // Case 4: Both bent = no action
    else if (!indexExtended && !middleExtended) {
      gestureType = 'none';
    }
  } else {
    // Debug why base isn't ready
    if (state.framesSinceLastClick % 30 === 0) {
      console.log('[GestureDetection] Base not ready - Missing:', {
        needThumb: !thumbClosed,
        needRing: !ringClosed,
        needPinky: !pinkyClosed
      });
    }
  }

  // If all fingers are open, no detection
  const allOpen = indexExtended && middleExtended && 
                  !thumbClosed && !ringClosed && !pinkyClosed;
  if (allOpen) {
    gestureType = 'none';
  }

  return {
    pointer: finalPointer,
    click: clickAction,
    gestureType,
    fingerCount: fingersUp,
    fingerStates: {
      thumb: thumbExtended ? 1 : 0,
      index: indexExtended ? 1 : 0,
      middle: middleExtended ? 1 : 0,
      ring: ringExtended ? 1 : 0,
      pinky: pinkyExtended ? 1 : 0
    }
  };
}

/**
 * Detect if finger is extended (pointing)
 * Helper function for more complex gesture recognition
 */
export function isFingerExtended(
  hand: HandResult,
  fingerTip: HandLandmark,
  fingerMcp: HandLandmark
): boolean {
  const tip = getLandmark(hand, fingerTip);
  const mcp = getLandmark(hand, fingerMcp);

  if (!tip || !mcp) return false;

  // Simple heuristic: finger is extended if tip is further from wrist than MCP
  const wrist = getLandmark(hand, HandLandmark.WRIST);
  if (!wrist) return false;

  const tipDist = distance3D(tip, wrist);
  const mcpDist = distance3D(mcp, wrist);

  return tipDist > mcpDist * 1.2; // 20% threshold
}

/**
 * Detect pointing gesture (index finger extended, others folded)
 */
export function isPointingGesture(hand: HandResult): boolean {
  const indexExtended = isFingerExtended(
    hand,
    HandLandmark.INDEX_FINGER_TIP,
    HandLandmark.INDEX_FINGER_MCP
  );

  const middleExtended = isFingerExtended(
    hand,
    HandLandmark.MIDDLE_FINGER_TIP,
    HandLandmark.MIDDLE_FINGER_MCP
  );

  const ringExtended = isFingerExtended(
    hand,
    HandLandmark.RING_FINGER_TIP,
    HandLandmark.RING_FINGER_MCP
  );

  const pinkyExtended = isFingerExtended(
    hand,
    HandLandmark.PINKY_TIP,
    HandLandmark.PINKY_MCP
  );

  // Only index finger should be extended
  return indexExtended && !middleExtended && !ringExtended && !pinkyExtended;
}

/**
 * Reset gesture state (call when stopping detection)
 */
export function resetGestureState(state: GestureState): void {
  state.previousPointer = null;
  state.previousPinchDistance = null;
  state.clickDebouncer.reset();
  state.positionFilter.reset();
  state.framesSinceLastClick = 0;
}
