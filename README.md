# SecMouse - Camera-driven Virtual Mouse

A desktop Electron application that creates a virtual mouse pointer using webcam-based hand tracking powered by MediaPipe Hands. Control your pointer with hand gestures including pinch-to-click and two-finger gestures.

![SecMouse Application](docs/screenshot.png)

## 🎯 Features

- **Real-time Hand Tracking**: Uses MediaPipe Hands for accurate 21-landmark hand detection
- **Gesture Recognition**: 
  - Pinch gesture (thumb + index finger) for left click
  - Two-finger gesture (index + middle finger) for right click
  - Smooth pointer tracking following index fingertip
- **Modern UI**: Dark-themed interface with live video feed, debug log, and status panels
- **MVVM Architecture**: Clean separation between View (HTML/CSS), ViewModel (controller), and Model (detection logic)
- **Optional Native Mouse Control**: Move and click your actual OS cursor (requires permissions)
- **Performance Monitoring**: Real-time FPS display and debug logging

## 🏗️ Architecture

This project follows a strict **MVVM (Model-View-ViewModel)** pattern:

```
/view              → Pure UI (HTML + CSS, no business logic)
/viewmodel         → Renderer controller (binds UI ↔ Model, handles camera & pipeline)
/model             → Detection & gesture modules (pure, serializable functions)
/src/main.ts       → Electron main process (IPC handlers for native mouse)
/config            → Configuration JSON files
```

### Component Overview

- **View Layer** (`/view`): HTML markup and CSS styling only
- **ViewModel Layer** (`/viewmodel`): Coordinates MediaPipe pipeline, processes gestures, updates UI, sends IPC messages
- **Model Layer** (`/model`):
  - `handTracking.ts`: MediaPipe Hands wrapper
  - `faceDetection.ts`: Optional OpenCV.js face detection
  - `gestureDetection.ts`: Pure gesture analysis functions
  - `utils.ts`: Helper utilities (EMA smoothing, FPS tracking, etc.)

## 📋 Prerequisites

- **Node.js** (v16 or higher) - [Download Node.js](https://nodejs.org/)
- **Windows**: Command Prompt (cmd.exe) recommended for running npm commands
- **Webcam**: Built-in or external camera
- **Operating System**: Windows 10/11, macOS 10.13+, or Linux

### Optional Dependencies

- **robotjs** (for native mouse control): Requires native build tools
  - **Windows**: Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022) or [windows-build-tools](https://www.npmjs.com/package/windows-build-tools)
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Linux**: `sudo apt-get install build-essential libxtst-dev libpng++-dev`

## 🚀 Installation & Setup

### Quick Install (Windows - Easiest!)

**For Windows users**, we provide automated installation scripts:

1. **Double-click** `install.bat` in the project folder
2. Wait for installation and build to complete (2-3 minutes)
3. **Double-click** `start.bat` to launch the application

That's it! The scripts handle everything automatically.

### Manual Installation (All Platforms)

### Step 1: Clone or Download

```bash
# If using git
git clone <repository-url>
cd computer-vision-activity4

# Or download and extract the ZIP
```

### Step 2: Install Dependencies

**IMPORTANT for Windows users**: Use **Command Prompt (cmd.exe)** instead of PowerShell for the following commands to avoid potential issues with npm scripts.

**To open Command Prompt on Windows:**
1. Press `Win + R`
2. Type `cmd` and press Enter
3. Navigate to your project folder using `cd` command

```bash
# Navigate to project directory
cd d:\Emerging Tech\ComputerVision\computer-vision-activity4

# Install all dependencies
npm install

# Optional: Install robotjs for native mouse control (requires build tools)
npm install robotjs --save-optional
```

**Note**: MediaPipe Hands is loaded via CDN (no npm install needed). If you encounter errors installing `robotjs`, you can skip it. The app will work without native mouse control (pointer overlay only).

### Step 3: Build TypeScript

```bash
# Compile TypeScript to JavaScript
npm run build
```

This compiles all `.ts` files from `/src` to `/dist`.

### Step 4: Run the Application

```bash
# Start Electron app
npm start
```

**Windows shortcut**: After first build, you can simply double-click `start.bat` to run the app.

The application window should open. You may be prompted to allow camera access - click **Allow**.

## 🎮 Usage

1. **Launch**: Run `npm start` to open the application
2. **Grant Permissions**: Allow camera access when prompted
3. **Start Detection**: Click the green **Start** button
4. **Control Pointer**: 
   - Move your **index finger** to control the pointer
   - **Pinch** (bring thumb and index finger together) for **left click**
   - Bring **index and middle fingers together** for **right click**
5. **Stop Detection**: Click the red **Stop** button to halt tracking and release camera

### Tips for Best Results

- **Lighting**: Ensure good lighting for accurate hand detection
- **Distance**: Position your hand 1-2 feet from the camera
- **Background**: Plain backgrounds improve tracking accuracy
- **Hand Orientation**: Keep your palm facing the camera
- **Gesture Speed**: Make deliberate, smooth gestures (avoid quick jerky movements)

## ⚙️ Configuration

Edit `/config/config.json` to customize detection and gesture parameters:

```json
{
  "detection": {
    "maxHands": 2,                    // Maximum number of hands to track
    "modelComplexity": 1,             // 0=lite, 1=full (balance speed vs accuracy)
    "minDetectionConfidence": 0.7,    // Higher = fewer false positives (0.0-1.0)
    "minTrackingConfidence": 0.5      // Higher = more stable tracking (0.0-1.0)
  },
  "pointer": {
    "smoothingAlpha": 0.3,            // EMA smoothing factor (lower = smoother)
    "screenMarginX": 0.1,             // Horizontal sensitivity padding
    "screenMarginY": 0.1,             // Vertical sensitivity padding
    "velocityClickThreshold": 0.02    // Z-axis velocity for click detection
  },
  "gesture": {
    "pinchDistanceThreshold": 0.05,   // Max distance for pinch gesture
    "clickDebounceMs": 350,           // Minimum time between clicks
    "twoFingerMinDistance": 0.08      // Max distance for two-finger gesture
  },
  "ui": {
    "fpsUpdateIntervalMs": 500,       // How often to update FPS display
    "overlayStrokeWidth": 2,          // Line width for drawing landmarks
    "pointerRadius": 8                // Size of pointer indicator
  },
  "nativeMouse": {
    "enabled": true,                  // Enable OS mouse control via IPC
    "useRobotjs": false               // Use robotjs (requires installation)
  }
}
```

**Configuration Notes:**
- Restart the app after changing `config.json`
- Lower `smoothingAlpha` = smoother pointer but slower response
- Higher `minDetectionConfidence` = fewer false detections but may miss hands
- `nativeMouse.enabled: true` sends mouse events to OS (requires accessibility permissions on macOS)

## 🔧 Troubleshooting

### Camera Not Working

**Issue**: Camera doesn't start or shows "Camera Error"

**Solutions**:
- Check camera permissions in your OS settings
- Ensure no other application is using the camera
- Try restarting the application
- Check browser console (DevTools) for error messages

### MediaPipe Not Loading

**Issue**: "Cannot find module '@mediapipe/hands'" or MediaPipe errors

**Solutions**:
```bash
# Reinstall MediaPipe dependencies
npm uninstall @mediapipe/hands @mediapipe/camera_utils
npm install @mediapipe/hands @mediapipe/camera_utils
npm run build
npm start
```

### robotjs Installation Fails

**Issue**: `npm install robotjs` fails with build errors

**Solutions**:
- **Windows**: Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022)
- **Alternative**: Set `"nativeMouse.enabled": false` in `config.json` to disable native mouse features
- The app works perfectly without robotjs (overlay pointer only)

### TypeScript Compilation Errors

**Issue**: `npm run build` shows TypeScript errors

**Solutions**:
```bash
# Clean and rebuild
rm -rf dist node_modules package-lock.json
npm install
npm run build
```

### Pointer is Jittery

**Issue**: Pointer movement is not smooth

**Solutions**:
- Decrease `smoothingAlpha` in `config.json` (try 0.2 or 0.15)
- Improve lighting conditions
- Keep hand steady at consistent distance from camera

### Clicks Not Registering

**Issue**: Pinch gestures don't trigger clicks

**Solutions**:
- Make more deliberate pinch gestures (bring fingers closer)
- Decrease `pinchDistanceThreshold` in `config.json` (try 0.06 or 0.07)
- Increase `clickDebounceMs` if clicks are too sensitive
- Check Debug Log panel for gesture detection messages

### Performance Issues / Low FPS

**Issue**: Application runs slowly (<15 FPS)

**Solutions**:
- Set `"modelComplexity": 0` in `config.json` (use lite model)
- Close other resource-intensive applications
- Reduce `maxHands` to 1 if tracking only one hand
- Use a more powerful computer or external GPU

## 📁 Project Structure

```
computer-vision-activity4/
├── config/
│   └── config.json              # Configuration file
├── dist/                        # Compiled JavaScript (generated by tsc)
│   ├── main.js
│   ├── preload.js
│   ├── model/
│   │   ├── handTracking.js
│   │   ├── faceDetection.js
│   │   ├── gestureDetection.js
│   │   └── utils.js
│   └── viewmodel/
│       └── viewmodel.js
├── src/                         # TypeScript source code
│   ├── main.ts                  # Electron main process
│   ├── preload.ts               # Preload script for IPC bridge
│   ├── model/                   # Pure detection/gesture modules
│   │   ├── handTracking.ts      # MediaPipe Hands wrapper
│   │   ├── faceDetection.ts     # Optional OpenCV face detection
│   │   ├── gestureDetection.ts  # Gesture analysis logic
│   │   └── utils.ts             # Helper utilities
│   └── viewmodel/               # Renderer controller
│       └── viewmodel.ts         # ViewModel coordinating UI ↔ Model
├── view/                        # Pure UI layer
│   ├── index.html               # Main HTML markup
│   └── styles.css               # Styling and theme
├── node_modules/                # Dependencies (generated)
├── package.json                 # Project metadata and scripts
├── tsconfig.json                # TypeScript configuration
└── README.md                    # This file
```

## 🔐 Security & Privacy

- **Camera Access**: The application only accesses your webcam locally. No video or images are transmitted over the network.
- **Data Storage**: No personal data is stored or logged to disk.
- **IPC Security**: Electron's `contextBridge` ensures secure communication between renderer and main processes.
- **Permissions**: On macOS, you may need to grant Accessibility permissions for native mouse control.

## 🛠️ Development

### npm Scripts

```bash
npm run build    # Compile TypeScript to JavaScript
npm start        # Run Electron app (requires build first)
npm run dev      # Build and start in one command
```

### Debugging

- **Open DevTools**: Uncomment `mainWindow.webContents.openDevTools()` in `src/main.ts`
- **Console Logs**: Check both main process console (terminal) and renderer console (DevTools)
- **Debug Panel**: View real-time logs in the application's Debug Log panel

### Adding New Gestures

1. **Update `model/gestureDetection.ts`**: Add gesture detection logic
2. **Update `viewmodel/viewmodel.ts`**: Handle new gesture actions in `processGesture()`
3. **Update `config/config.json`**: Add configuration parameters for new gesture

## 📚 Technology Stack

- **Electron** (v28): Cross-platform desktop framework
- **TypeScript** (v5): Static typing for JavaScript
- **MediaPipe Hands** (v0.4): Google's hand tracking ML model
- **TensorFlow.js** (v4): ML framework (dependency of MediaPipe)
- **OpenCV.js** (optional): Computer vision library for face detection
- **robotjs** (optional): Native mouse control library

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Follow MVVM architecture (View, ViewModel, Model separation)
4. Add comments for complex logic
5. Test on Windows, macOS, and Linux if possible
6. Commit changes (`git commit -m 'Add amazing feature'`)
7. Push to branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- **MediaPipe** by Google for excellent hand tracking models
- **Electron** team for cross-platform desktop framework
- **TensorFlow.js** for ML capabilities in JavaScript

## 📧 Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check the Troubleshooting section above
- Review MediaPipe documentation: https://google.github.io/mediapipe/solutions/hands

---

**Note for Windows Users**: When running `npm run build` or `npm start`, we recommend using **Command Prompt (cmd.exe)** rather than PowerShell to avoid potential script execution policy issues.

**Enjoy controlling your computer with hand gestures! 👋🖱️**
