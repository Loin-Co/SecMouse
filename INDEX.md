# 📖 SecMouse - Documentation Index

Welcome to **SecMouse**, a camera-driven virtual mouse application built with Electron, TypeScript, and MediaPipe Hands. This index will guide you to the right documentation for your needs.

---

## 🚀 Getting Started (New Users)

**Start here if you're new to the project:**

### For Quick Setup
👉 **[QUICKSTART.md](QUICKSTART.md)** - 5-minute installation guide
- Automated installation with batch files (Windows)
- Step-by-step manual setup
- First-use instructions
- Common issues and quick fixes

### For Complete Information
👉 **[README.md](README.md)** - Primary documentation
- Full feature list and screenshots
- Detailed installation instructions (all platforms)
- Usage guide and tips
- Configuration reference
- Comprehensive troubleshooting
- Security and privacy notes

---

## 🛠️ For Developers

**Resources for understanding and modifying the code:**

### Architecture & Implementation
👉 **[DEVELOPMENT.md](DEVELOPMENT.md)** - Technical deep dive
- MVVM architecture diagrams
- MediaPipe Hands configuration explained
- Gesture detection algorithms
- IPC communication patterns
- Performance optimization notes
- How to add new gestures
- Debugging tips and tricks

### Project Overview
👉 **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - Complete project summary
- All generated files listed
- Code statistics
- Architecture overview
- Implementation highlights
- Feature checklist
- Build instructions

### File Structure
👉 **[PROJECT_TREE.md](PROJECT_TREE.md)** - Visual project tree
- Complete file hierarchy
- File descriptions and purposes
- Data flow diagrams
- MVVM layer mapping
- Dependency tree
- Learning path

---

## 📂 Quick Reference

### Configuration Files

| File | Purpose | When to Edit |
|------|---------|--------------|
| `package.json` | Dependencies & scripts | Adding npm packages |
| `tsconfig.json` | TypeScript settings | Changing compiler options |
| `config/config.json` | Runtime configuration | Tuning detection/gestures |
| `.gitignore` | Git exclusions | Adding files to ignore |

### Source Code

| Directory | Contains | Purpose |
|-----------|----------|---------|
| `src/main.ts` | Electron main process | Window & IPC management |
| `src/preload.ts` | IPC bridge | Secure renderer-main communication |
| `src/model/` | Detection & gesture logic | Pure, testable functions |
| `src/viewmodel/` | Renderer controller | Coordinates UI ↔ Model |
| `view/` | HTML & CSS | Pure presentation layer |

### Documentation

| File | Audience | Content |
|------|----------|---------|
| `README.md` | All users | Complete user documentation |
| `QUICKSTART.md` | New users | Fast setup guide |
| `DEVELOPMENT.md` | Developers | Technical implementation details |
| `PROJECT_SUMMARY.md` | Overview seekers | High-level project summary |
| `PROJECT_TREE.md` | Code explorers | File structure & data flow |
| `INDEX.md` | Everyone | This file - navigation hub |

### Scripts (Windows)

| File | Purpose | Usage |
|------|---------|-------|
| `install.bat` | Automated installation | Double-click to install |
| `start.bat` | Quick start | Double-click to run app |

---

## 🎯 Common Tasks

### I want to...

**...install and run the app**
→ See [QUICKSTART.md](QUICKSTART.md) or double-click `install.bat` (Windows)

**...understand how it works**
→ Start with [README.md](README.md), then [DEVELOPMENT.md](DEVELOPMENT.md)

**...modify the UI appearance**
→ Edit `view/styles.css` (see [README.md](README.md) Configuration section)

**...add a new gesture**
→ See [DEVELOPMENT.md](DEVELOPMENT.md) → "Add New Gesture" section

**...adjust pointer sensitivity**
→ Edit `config/config.json` (see [README.md](README.md) Configuration section)

**...troubleshoot issues**
→ See [README.md](README.md) → Troubleshooting section

**...understand the architecture**
→ See [DEVELOPMENT.md](DEVELOPMENT.md) → Architecture Overview

**...see all files in the project**
→ See [PROJECT_TREE.md](PROJECT_TREE.md)

**...know what features are implemented**
→ See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)

---

## 📚 Reading Order for Learning

### Beginner Path
1. **[QUICKSTART.md](QUICKSTART.md)** - Get it running (5 min)
2. **[README.md](README.md)** - Understand features (15 min)
3. Experiment with the app (30 min)
4. **[README.md](README.md)** → Configuration - Tune settings (10 min)

### Developer Path
1. **[QUICKSTART.md](QUICKSTART.md)** - Install and run (5 min)
2. **[PROJECT_TREE.md](PROJECT_TREE.md)** - See file structure (10 min)
3. **[DEVELOPMENT.md](DEVELOPMENT.md)** - Understand architecture (30 min)
4. Explore `src/` code with your IDE (60 min)
5. **[DEVELOPMENT.md](DEVELOPMENT.md)** → Customization guides (20 min)

### Architect Path
1. **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - High-level overview (10 min)
2. **[DEVELOPMENT.md](DEVELOPMENT.md)** - Architecture diagrams (20 min)
3. **[PROJECT_TREE.md](PROJECT_TREE.md)** - Data flow & structure (15 min)
4. Review `src/model/` and `src/viewmodel/` code (45 min)

---

## 🆘 Need Help?

### Quick Fixes
- **Camera not working?** → [README.md](README.md) → Troubleshooting → "Camera Not Working"
- **Installation errors?** → [QUICKSTART.md](QUICKSTART.md) → Troubleshooting
- **Low FPS?** → [README.md](README.md) → Troubleshooting → "Performance Issues"
- **Pointer is jittery?** → [README.md](README.md) → Configuration → Adjust `smoothingAlpha`
- **Clicks not registering?** → [README.md](README.md) → Troubleshooting → "Clicks Not Registering"

### In-Depth Issues
- **Understanding gesture detection?** → [DEVELOPMENT.md](DEVELOPMENT.md) → "Gesture Detection Logic"
- **IPC not working?** → [DEVELOPMENT.md](DEVELOPMENT.md) → "IPC Communication"
- **Want to add features?** → [DEVELOPMENT.md](DEVELOPMENT.md) → "Common Customizations"

---

## 🎓 Key Concepts

### MVVM Architecture
**Model-View-ViewModel** pattern separates concerns:
- **View** (`view/`): Pure HTML/CSS, no logic
- **ViewModel** (`src/viewmodel/`): Controller, coordinates UI ↔ Model
- **Model** (`src/model/`): Pure functions, detection & gesture logic

Learn more: [DEVELOPMENT.md](DEVELOPMENT.md) → Architecture Overview

### MediaPipe Hands
Google's pre-trained hand tracking model that detects 21 landmarks per hand in real-time.

Learn more: [DEVELOPMENT.md](DEVELOPMENT.md) → MediaPipe Hands Configuration

### Gesture Detection
Analyzes hand landmarks to detect:
- **Pinch** (thumb + index) → Left click
- **Two-finger** (index + middle) → Right click
- **Index fingertip** → Pointer position

Learn more: [DEVELOPMENT.md](DEVELOPMENT.md) → Gesture Detection Logic

### IPC (Inter-Process Communication)
Electron's mechanism for secure communication between main and renderer processes.

Learn more: [DEVELOPMENT.md](DEVELOPMENT.md) → IPC Communication

---

## 📦 Project Resources

### External Links
- **MediaPipe Hands Docs**: https://google.github.io/mediapipe/solutions/hands
- **Electron Docs**: https://www.electronjs.org/docs
- **TypeScript Handbook**: https://www.typescriptlang.org/docs
- **Node.js Download**: https://nodejs.org/

### Internal Files
- **Configuration**: `config/config.json`
- **Main Process**: `src/main.ts`
- **Renderer Controller**: `src/viewmodel/viewmodel.ts`
- **Hand Tracking**: `src/model/handTracking.ts`
- **Gesture Detection**: `src/model/gestureDetection.ts`

---

## ✅ Documentation Coverage

This project includes comprehensive documentation for:

- ✅ Installation and setup (all platforms)
- ✅ Usage instructions and tips
- ✅ Configuration reference
- ✅ Architecture explanation
- ✅ MVVM pattern implementation
- ✅ MediaPipe integration details
- ✅ Gesture detection algorithms
- ✅ IPC security patterns
- ✅ Troubleshooting guides
- ✅ Customization tutorials
- ✅ File structure reference
- ✅ Code statistics and summaries

---

## 🎉 Quick Start Command

**Windows users** can start in 3 clicks:
1. Double-click `install.bat` (first time only)
2. Wait for installation (2-3 minutes)
3. Double-click `start.bat` (every time after)

**Command line users** (all platforms):
```bash
npm install    # First time only
npm run build  # First time only
npm start      # Every time
```

---

**Navigate this documentation** to find exactly what you need. Start with [QUICKSTART.md](QUICKSTART.md) if you're new, or [DEVELOPMENT.md](DEVELOPMENT.md) if you're a developer.

**Happy coding!** 👋🖱️

---

*Last Updated: October 21, 2025*  
*Project: SecMouse v1.0.0*  
*License: MIT*
