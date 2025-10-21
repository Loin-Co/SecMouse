# 🛠️ Development Notes - SecMouse

Technical implementation details and architecture notes for developers.

## Architecture Overview

### MVVM Pattern Implementation

```
┌─────────────────────────────────────────────────────────────┐
│                         ELECTRON MAIN                        │
│  (src/main.ts + preload.ts)                                 │
│  - BrowserWindow management                                  │
│  - IPC handlers: mouse-move, mouse-click                    │
│  - Config loading and validation                            │
│  - Optional robotjs integration                             │
└────────────────────────┬────────────────────────────────────┘
                         │ IPC
                         ↓
┌─────────────────────────────────────────────────────────────┐
│                    RENDERER PROCESS                          │
├─────────────────────────────────────────────────────────────┤
│  VIEW (view/)                                               │
│  - index.html: Pure markup, no logic                        │
│  - styles.css: Dark theme, responsive layout                │
│  - Elements: video, overlay canvas, debug, status, buttons  │
├─────────────────────────────────────────────────────────────┤
│  VIEWMODEL (viewmodel/viewmodel.ts)                         │
│  - Binds UI ↔ Model                                         │
│  - Manages MediaPipe camera & pipeline lifecycle            │
│  - requestAnimationFrame render loop                        │
│  - Processes gesture actions → UI updates                   │
│  - Sends IPC messages to main process                       │
│  - Draws overlay (landmarks, pointer, flash effects)        │
│  - Updates status, debug log, FPS display                   │
├─────────────────────────────────────────────────────────────┤
│  MODEL (model/)                                             │
│  - handTracking.ts: MediaPipe Hands wrapper                 │
│  - gestureDetection.ts: Pure gesture analysis               │
│  - faceDetection.ts: Optional OpenCV face detection         │
│  - utils.ts: EMA filter, FPS tracker, helpers               │
│  - All functions are pure and return serializable data      │
└─────────────────────────────────────────────────────────────┘
```

## MediaPipe Hands Configuration

### Parameters Explained

```typescript
{
  maxNumHands: 2,               // Track up to 2 hands simultaneously
  modelComplexity: 1,           // 0=lite (fast), 1=full (accurate)
  minDetectionConfidence: 0.7,  // Initial detection threshold (0.0-1.0)
  minTrackingConfidence: 0.5,   // Frame-to-frame tracking threshold
  selfieMode: true              // Mirror output for natural interaction
}
```

**Performance vs Accuracy Trade-offs:**
- `modelComplexity: 0` → ~30-60 FPS on average hardware, less accurate
- `modelComplexity: 1` → ~15-30 FPS on average hardware, more accurate
- Higher confidence thresholds reduce false positives but may lose tracking

### Hand Landmark Structure

MediaPipe returns 21 landmarks per hand:
```
0: WRIST
1-4: THUMB (CMC, MCP, IP, TIP)
5-8: INDEX (MCP, PIP, DIP, TIP)
9-12: MIDDLE (MCP, PIP, DIP, TIP)
13-16: RING (MCP, PIP, DIP, TIP)
17-20: PINKY (MCP, PIP, DIP, TIP)
```

Coordinates are normalized [0, 1] relative to frame dimensions.

## Gesture Detection Logic

### Pointer Tracking
- Uses **index finger tip** (landmark 8) as pointer position
- Applies **EMA smoothing** to reduce jitter
- Maps normalized coordinates → screen coordinates with margin expansion

### Pinch Detection (Left Click)
```typescript
distance = euclidean(thumbTip, indexTip)
isPinching = distance < threshold (default: 0.05)
leftClick = transition(notPinching → isPinching) + debounce
```

### Two-Finger Gesture (Right Click)
```typescript
distance = euclidean(indexTip, middleTip)
isTwoFinger = distance < threshold (default: 0.08)
rightClick = isTwoFinger + debounce
```

### Velocity-Based Click (Experimental)
```typescript
velocity = abs(currentZ - previousZ)
click = velocity > threshold (default: 0.02)
```
Currently disabled due to noise; can be enabled in `gestureDetection.ts`.

## IPC Communication

### Security Model
- Uses Electron's `contextBridge` for secure IPC
- Only simple primitives (numbers, strings) sent over IPC
- Main process validates all coordinates before native API calls

### Message Flow
```
Renderer (ViewModel)
  → sendMouseMove(x, y)
    → IPC channel: 'mouse-move'
      → Main process validates & calls robotjs
        → OS cursor moves

Renderer (ViewModel)
  → sendMouseClick(button)
    → IPC channel: 'mouse-click'
      → Main process validates & calls robotjs.mouseClick()
        → OS click event
```

### Configuration Flow
```
Main process
  → Loads config.json on startup
    → IPC channel: 'config:update'
      → Renderer receives config
        → Updates gesture state parameters
```

## UI Rendering Pipeline

### Render Loop (60 FPS target)
```javascript
requestAnimationFrame(() => {
  1. Track FPS (fpsTracker.tick())
  2. Update FPS display (every 500ms)
  3. Clear overlay canvas
  4. Draw click flash effect (if active)
  5. Draw hand landmarks (21 points + connections)
  6. Draw pointer indicator (crosshair + circle)
  7. Draw face bbox (if detected)
  8. Continue loop
})
```

### Performance Optimization
- Canvas clearing: `clearRect()` instead of full redraw
- FPS display updates: Throttled to 500ms intervals
- Debug log: Limited to last 100 messages
- Gesture debouncing: Prevents redundant IPC calls

## File Organization

```
src/
├── main.ts              # Electron main: IPC, window, config
├── preload.ts           # IPC bridge with contextBridge
├── types.d.ts           # TypeScript type definitions
├── model/               # Pure detection & gesture logic
│   ├── handTracking.ts      # MediaPipe Hands API wrapper
│   ├── faceDetection.ts     # OpenCV.js face detection (optional)
│   ├── gestureDetection.ts  # Gesture analysis functions
│   └── utils.ts             # EMA, FPS, distance, formatters
└── viewmodel/           # Renderer controller
    └── viewmodel.ts         # Pipeline coordinator & UI updater

view/
├── index.html           # Pure HTML markup
└── styles.css           # Dark theme CSS

config/
└── config.json          # Runtime configuration

dist/                    # Compiled JavaScript (git-ignored)
```

## Key Design Decisions

### Why MVVM?
- **Separation of Concerns**: UI (View) ≠ Logic (ViewModel) ≠ Detection (Model)
- **Testability**: Model functions are pure and easily unit-testable
- **Maintainability**: Changes to UI don't affect detection logic
- **Reusability**: Model modules can be used in other projects

### Why MediaPipe over Custom ML?
- **Pre-trained**: No training data or model training required
- **Accurate**: Industry-grade hand tracking (used in Google products)
- **Fast**: Optimized for real-time performance
- **Cross-platform**: Works in browser and Electron

### Why requestAnimationFrame?
- **Smooth**: Syncs with display refresh rate (60 Hz)
- **Efficient**: Browser pauses loop when tab is inactive
- **Standard**: Best practice for animation loops

### Why EMA Smoothing?
- **Simple**: Single parameter (alpha) controls smoothing
- **Efficient**: O(1) computation per frame
- **Effective**: Reduces high-frequency jitter without lag

## Common Customizations

### Add New Gesture

1. **Update Model** (`model/gestureDetection.ts`):
   ```typescript
   export function detectCustomGesture(hand: HandResult): boolean {
     // Analyze landmarks
     return /* condition */;
   }
   ```

2. **Update ViewModel** (`viewmodel/viewmodel.ts`):
   ```typescript
   if (detectCustomGesture(primaryHand)) {
     this.handleCustomGesture();
   }
   ```

3. **Add Config** (`config/config.json`):
   ```json
   "customGesture": {
     "threshold": 0.1
   }
   ```

### Adjust Pointer Sensitivity

Edit `config/config.json`:
```json
"pointer": {
  "screenMarginX": 0.2,  // Increase for more sensitivity
  "screenMarginY": 0.2,
  "smoothingAlpha": 0.2  // Decrease for smoother movement
}
```

### Change UI Theme

Edit `view/styles.css`:
```css
:root {
  --primary-color: #3eda8f;    /* Change to your color */
  --background-dark: #0d0d0d;
  --panel-background: #1a1a1a;
}
```

### Enable Native Mouse Control

1. Install robotjs:
   ```bash
   npm install robotjs
   ```

2. Update `config/config.json`:
   ```json
   "nativeMouse": {
     "enabled": true,
     "useRobotjs": true
   }
   ```

3. Restart app and grant permissions (macOS: Accessibility)

## Testing Strategy

### Manual Testing Checklist
- ✅ Camera initializes on Start
- ✅ Hand landmarks appear on video
- ✅ Pointer follows index finger smoothly
- ✅ Pinch triggers left click (visual flash + log)
- ✅ Two-finger triggers right click
- ✅ Stop releases camera
- ✅ FPS displays and updates
- ✅ Debug log shows events
- ✅ Native mouse moves (if enabled)

### Unit Testing (Future)
Model functions are pure and can be easily unit-tested:
```typescript
// Example test
import { analyzeGesture } from './model/gestureDetection';

const mockHand: HandResult = { /* ... */ };
const action = analyzeGesture(state, mockHand);
expect(action.pointer.x).toBeGreaterThan(0);
```

## Known Limitations

1. **Lighting**: Poor lighting degrades tracking accuracy
2. **Occlusion**: Hand must be fully visible (not blocked)
3. **Performance**: Older hardware may struggle with full model
4. **robotjs**: Requires native build tools, may fail to install
5. **OpenCV**: Face detection is optional and not fully implemented
6. **Gesture Noise**: Quick movements can trigger false clicks

## Future Enhancements

- [ ] Add gesture training/calibration mode
- [ ] Implement gesture recording and playback
- [ ] Add multi-hand gestures (two-handed controls)
- [ ] Integrate TensorFlow.js models for custom gestures
- [ ] Add accessibility features (voice feedback, high contrast)
- [ ] Create gesture customization UI
- [ ] Implement gesture macros (sequences)
- [ ] Add screen region constraints
- [ ] Multi-monitor support
- [ ] Gesture sensitivity auto-adjustment

## Debugging Tips

### Enable Verbose Logging
Uncomment console.log statements in:
- `model/handTracking.ts` - MediaPipe callbacks
- `viewmodel/viewmodel.ts` - Gesture processing
- `main.ts` - IPC messages

### Inspect MediaPipe Output
Add to `viewmodel.ts`:
```typescript
console.log('Hand landmarks:', hands[0].landmarks);
console.log('Gesture action:', action);
```

### Check IPC Communication
In main.ts:
```typescript
ipcMain.on('mouse-move', (event, data) => {
  console.log('[IPC] mouse-move:', data);
});
```

### Monitor Performance
```typescript
console.log('Render time:', performance.now() - startTime);
console.log('FPS:', this.fpsTracker.getFPS());
```

## Resources

- **MediaPipe Hands**: https://google.github.io/mediapipe/solutions/hands
- **Electron IPC**: https://www.electronjs.org/docs/latest/api/ipc-main
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **Canvas API**: https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API

---

**Last Updated**: October 2025  
**Maintainer**: Project Team  
**Version**: 1.0.0
