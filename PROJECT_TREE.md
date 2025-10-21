# 🌳 SecMouse - Complete Project Tree

```
computer-vision-activity4/
│
├── 📄 package.json                      # Project metadata, dependencies, npm scripts
├── 📄 tsconfig.json                     # TypeScript compiler configuration
├── 📄 .gitignore                        # Git ignore patterns
│
├── 📚 README.md                         # Primary documentation (86KB)
├── 📚 QUICKSTART.md                     # 5-minute setup guide
├── 📚 DEVELOPMENT.md                    # Technical deep dive
├── 📚 PROJECT_SUMMARY.md                # This complete overview
│
├── 📁 config/
│   └── 📄 config.json                   # Runtime configuration (detection, gestures, UI)
│
├── 📁 src/                              # TypeScript source code
│   ├── 📄 main.ts                       # ⚡ Electron main process
│   │                                    #    - BrowserWindow management
│   │                                    #    - IPC handlers (mouse-move, mouse-click)
│   │                                    #    - Config loading & validation
│   │                                    #    - Optional robotjs integration
│   │
│   ├── 📄 preload.ts                    # 🔐 Secure IPC bridge
│   │                                    #    - contextBridge API exposure
│   │                                    #    - sendMouseMove, sendMouseClick
│   │                                    #    - onConfigUpdate listener
│   │
│   ├── 📄 types.d.ts                    # 📝 TypeScript global definitions
│   │                                    #    - ElectronAPI interface
│   │                                    #    - AppConfig interface
│   │                                    #    - Window interface extension
│   │
│   ├── 📁 model/                        # 🎯 MODEL LAYER (Pure, Testable)
│   │   │
│   │   ├── 📄 handTracking.ts           # 👋 MediaPipe Hands wrapper
│   │   │                                #    - initializeHands()
│   │   │                                #    - disposeHands()
│   │   │                                #    - HandResult interface (21 landmarks)
│   │   │                                #    - HandLandmark enum
│   │   │                                #    - getPrimaryHand()
│   │   │
│   │   ├── 📄 gestureDetection.ts       # ✋ Gesture analysis (pure functions)
│   │   │                                #    - analyzeGesture()
│   │   │                                #    - Pinch detection (left click)
│   │   │                                #    - Two-finger detection (right click)
│   │   │                                #    - Velocity-based click
│   │   │                                #    - GestureAction interface
│   │   │                                #    - GestureState management
│   │   │
│   │   ├── 📄 faceDetection.ts          # 😊 Optional OpenCV face detection
│   │   │                                #    - detectFace()
│   │   │                                #    - FaceResult interface
│   │   │                                #    - Haar cascade wrapper
│   │   │
│   │   └── 📄 utils.ts                  # 🛠️ Helper utilities
│   │                                    #    - EMAFilter class (smoothing)
│   │                                    #    - FPSTracker class
│   │                                    #    - Debouncer class
│   │                                    #    - mapNormalizedToScreen()
│   │                                    #    - distance2D(), distance3D()
│   │                                    #    - formatTimestamp()
│   │                                    #    - Point2D, Point3D interfaces
│   │
│   └── 📁 viewmodel/                    # 🎮 VIEWMODEL LAYER (Controller)
│       │
│       └── 📄 viewmodel.ts              # 🎬 Renderer coordinator
│                                        #    - Binds View ↔ Model
│                                        #    - Manages MediaPipe lifecycle
│                                        #    - Start/Stop button logic
│                                        #    - requestAnimationFrame loop
│                                        #    - Processes gestures → UI updates
│                                        #    - Draws overlay (landmarks, pointer)
│                                        #    - Sends IPC messages to main
│                                        #    - Updates status, debug, FPS
│
├── 📁 view/                             # 🎨 VIEW LAYER (Pure UI)
│   │
│   ├── 📄 index.html                    # 📄 HTML markup (no logic)
│   │                                    #    - <video> for camera feed
│   │                                    #    - <canvas> for overlay
│   │                                    #    - <div id="debug"> for log
│   │                                    #    - <span id="status"> for status
│   │                                    #    - <span id="fps"> for FPS
│   │                                    #    - <button id="startStopBtn">
│   │
│   └── 📄 styles.css                    # 🎨 Dark modern theme
│                                        #    - Two-panel layout
│                                        #    - Green accent color (#3eda8f)
│                                        #    - Dark backgrounds
│                                        #    - Responsive design
│                                        #    - Custom scrollbar
│                                        #    - Gradient headers
│
└── 📁 dist/                             # 🏗️ Compiled JavaScript (generated)
    └── (generated by `npm run build`)   #    - All .ts files → .js files
                                         #    - Mirrors src/ structure
```

## 📊 File Statistics

| Category | Count | Description |
|----------|-------|-------------|
| **TypeScript Files** | 8 | Source code modules |
| **Model Modules** | 4 | Pure detection/gesture logic |
| **ViewModel Modules** | 1 | Renderer controller |
| **View Files** | 2 | HTML + CSS |
| **Main Process** | 2 | main.ts + preload.ts |
| **Configuration** | 4 | package.json, tsconfig.json, config.json, .gitignore |
| **Documentation** | 4 | README, QUICKSTART, DEVELOPMENT, PROJECT_SUMMARY |
| **Total Files** | 21 | Complete project |

## 🔄 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│  USER INTERACTION                                            │
│  (Clicks Start Button)                                       │
└────────────┬────────────────────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────────────────────┐
│  VIEWMODEL (viewmodel/viewmodel.ts)                          │
│  - Calls initializeHands() from model/handTracking.ts       │
│  - Starts camera and MediaPipe pipeline                     │
│  - Enters requestAnimationFrame loop                        │
└────────────┬────────────────────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────────────────────┐
│  MEDIAPIPE HANDS (model/handTracking.ts)                    │
│  - Processes video frames                                    │
│  - Detects hands and landmarks                              │
│  - Calls onResults callback with HandResult[]               │
└────────────┬────────────────────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────────────────────┐
│  GESTURE DETECTION (model/gestureDetection.ts)              │
│  - analyzeGesture(state, hand, config)                      │
│  - Calculates pointer position                              │
│  - Detects pinch → left click                               │
│  - Detects two-finger → right click                         │
│  - Returns GestureAction                                    │
└────────────┬────────────────────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────────────────────┐
│  VIEWMODEL (processes gesture action)                       │
│  - Updates UI (status, debug log)                           │
│  - Draws overlay (landmarks, pointer)                       │
│  - Sends IPC to main process                                │
└────────────┬────────────────────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────────────────────┐
│  MAIN PROCESS (src/main.ts)                                 │
│  - Receives IPC: mouse-move, mouse-click                    │
│  - Validates coordinates                                     │
│  - Calls robotjs (optional)                                 │
│  - Moves OS cursor and triggers clicks                      │
└─────────────────────────────────────────────────────────────┘
```

## 🎯 MVVM Architecture Mapping

```
╔════════════════════════════════════════════════════════════╗
║  VIEW (view/)                                              ║
║  - index.html: Pure HTML markup                            ║
║  - styles.css: Pure CSS styling                            ║
║  - No JavaScript, no business logic                        ║
║  - Only responsible for presentation                       ║
╚════════════════════════════════════════════════════════════╝
                          ↕ binds to
╔════════════════════════════════════════════════════════════╗
║  VIEWMODEL (viewmodel/viewmodel.ts)                        ║
║  - Renderer controller                                     ║
║  - Binds UI elements to Model data                         ║
║  - Manages MediaPipe lifecycle                             ║
║  - Processes gestures and updates UI                       ║
║  - Handles IPC communication                               ║
║  - Render loop (requestAnimationFrame)                     ║
╚════════════════════════════════════════════════════════════╝
                          ↕ uses
╔════════════════════════════════════════════════════════════╗
║  MODEL (model/)                                            ║
║  - handTracking.ts: MediaPipe wrapper                      ║
║  - gestureDetection.ts: Pure gesture functions             ║
║  - faceDetection.ts: Optional face detection               ║
║  - utils.ts: Helper utilities                              ║
║  - All functions are pure (no side effects)                ║
║  - Returns serializable data structures                    ║
║  - No DOM dependencies                                     ║
╚════════════════════════════════════════════════════════════╝
```

## 🚀 Build & Run Flow

```
1. npm install
   └─→ Downloads dependencies from npm registry
       ├─→ electron
       ├─→ typescript
       ├─→ @mediapipe/hands
       └─→ @tensorflow/tfjs

2. npm run build
   └─→ Runs TypeScript compiler (tsc)
       ├─→ Reads tsconfig.json
       ├─→ Compiles all .ts files in src/
       └─→ Outputs .js files to dist/

3. npm start
   └─→ Runs electron .
       ├─→ Loads dist/src/main.js (main process)
       ├─→ Creates BrowserWindow
       ├─→ Loads view/index.html
       ├─→ view/index.html loads dist/src/viewmodel/viewmodel.js
       └─→ Application starts!
```

## 📦 Dependency Tree

```
SecMouse Application
│
├── Electron (v28)
│   ├── Chromium (rendering engine)
│   ├── Node.js (backend runtime)
│   └── Native APIs (IPC, window management)
│
├── TypeScript (v5)
│   └── Compiles to JavaScript
│
├── MediaPipe Hands (v0.4)
│   ├── @mediapipe/hands (hand tracking model)
│   ├── @mediapipe/camera_utils (camera integration)
│   └── @mediapipe/drawing_utils (visualization)
│
├── TensorFlow.js (v4)
│   └── Required by MediaPipe
│
└── robotjs (optional)
    └── Native mouse control
```

## 🎓 Learning Path

**For Understanding This Project:**

1. **Start with**: `QUICKSTART.md` → Get it running
2. **Then read**: `README.md` → Understand features
3. **Deep dive**: `DEVELOPMENT.md` → Technical details
4. **Explore code**: Start with `view/` → `viewmodel/` → `model/`

**For Modifying This Project:**

1. **UI changes**: Edit `view/styles.css`
2. **Add gesture**: Edit `model/gestureDetection.ts`
3. **Tune detection**: Edit `config/config.json`
4. **Add feature**: Follow MVVM pattern (Model → ViewModel → View)

## ✅ Checklist for First Run

- [ ] Node.js installed (v16+)
- [ ] Command Prompt (cmd.exe) opened
- [ ] Navigated to project directory
- [ ] Ran `npm install` (wait for completion)
- [ ] Ran `npm run build` (should succeed)
- [ ] Ran `npm start` (app should open)
- [ ] Allowed camera access
- [ ] Clicked Start button
- [ ] Waved hand in front of camera
- [ ] Saw landmarks appear on video
- [ ] Tested pinch gesture

## 🎉 Success Criteria

You'll know it's working when:
✅ Electron window opens with dark theme
✅ Video feed shows your webcam
✅ Green Start button is visible
✅ Clicking Start activates camera
✅ Hand landmarks appear as green dots and lines
✅ Yellow pointer follows your index finger
✅ Pinch gesture causes a flash and logs "Left Click"
✅ FPS displays (e.g., "28.5")
✅ Debug log shows timestamped messages

---

**Complete Project Structure for SecMouse Camera Virtual Mouse**  
**Architecture**: MVVM (Model-View-ViewModel)  
**Status**: Production Ready ✅  
**Last Updated**: October 21, 2025
