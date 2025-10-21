# 🚀 Quick Start Guide - SecMouse

Get SecMouse running in 5 minutes!

## Prerequisites

- ✅ Node.js installed (v16+) - [Download here](https://nodejs.org/)
- ✅ Webcam (built-in or external)
- ✅ Windows Command Prompt (cmd.exe) - **NOT PowerShell**

## 🏃 Quick Setup (Windows)

### Option 1: Automated Setup (Easiest!)

1. **Double-click** `install.bat` in the project folder
2. Wait for installation to complete (2-3 minutes)
3. **Double-click** `start.bat` to run the application

✅ That's it! The app should open automatically.

### Option 2: Manual Setup (Command Prompt)

### 1. Open Command Prompt

Press `Win + R`, type `cmd`, press Enter

### 2. Navigate to Project

```cmd
cd "d:\Emerging Tech\ComputerVision\computer-vision-activity4"
```

### 3. Install Dependencies

```cmd
npm install
```

⏱️ This will take 1-2 minutes. MediaPipe is loaded via CDN, so the install is faster!

### 4. Build the Project

```cmd
npm run build
```

⏱️ Should complete in 10-20 seconds

### 5. Run the Application

```cmd
npm start
```

✅ The application window should open!

## 🎮 First Use

1. **Allow Camera Access** when prompted
2. Click the green **START** button
3. Wave your hand in front of the camera
4. Move your **index finger** to control the pointer
5. **Pinch** (thumb + index) to left-click

## ⚠️ Troubleshooting

### "npm is not recognized"
- Node.js is not installed or not in PATH
- **Fix**: Install Node.js from [nodejs.org](https://nodejs.org/)

### "Cannot find module '@mediapipe/hands'"
- Dependencies not installed
- **Fix**: Run `npm install` again

### "Camera Error"
- Camera permission denied or in use
- **Fix**: Allow camera access in Windows Settings
- **Fix**: Close other apps using the camera

### Build errors
- **Fix**: Delete `node_modules` and `dist` folders, then:
  ```cmd
  npm install
  npm run build
  npm start
  ```

## 📋 Daily Usage

After initial setup, just run:

```cmd
cd "d:\Emerging Tech\ComputerVision\computer-vision-activity4"
npm start
```

That's it! 🎉

## 🔧 Optional: Native Mouse Control

To enable native OS mouse control (move your actual cursor):

1. Install robotjs (requires build tools):
   ```cmd
   npm install robotjs
   ```

2. Edit `config/config.json`:
   ```json
   "nativeMouse": {
     "enabled": true,
     "useRobotjs": true
   }
   ```

3. Restart the app

**Note**: robotjs requires Visual Studio Build Tools on Windows. If installation fails, you can still use the app with overlay pointer only.

## 📚 More Information

- Full documentation: See `README.md`
- Configuration: Edit `config/config.json`
- Issues: Check `README.md` → Troubleshooting section

---

**Need Help?**
- Read the full README.md
- Check camera permissions in Windows Settings
- Ensure good lighting for hand detection
- Keep hand 1-2 feet from camera

**Enjoy! 👋**
