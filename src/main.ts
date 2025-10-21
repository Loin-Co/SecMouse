import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

let mainWindow: BrowserWindow | null = null;
let config: any = {};
let robotjs: any = null;

/**
 * Load optional robotjs for native mouse control
 * Note: robotjs may require native build tools and may not work on all systems
 */
function loadRobotJS(): boolean {
  try {
    robotjs = require('robotjs');
    console.log('[Main] robotjs loaded successfully');
    return true;
  } catch (err) {
    console.warn('[Main] robotjs not available:', err);
    return false;
  }
}

/**
 * Load configuration from config/config.json
 */
function loadConfig(): void {
  try {
    const configPath = path.join(__dirname, '..', '..', 'config', 'config.json');
    const configData = fs.readFileSync(configPath, 'utf-8');
    config = JSON.parse(configData);
    console.log('[Main] Configuration loaded:', config);
  } catch (err) {
    console.warn('[Main] Could not load config.json, using defaults:', err);
    config = {
      nativeMouse: { enabled: false, useRobotjs: false }
    };
  }
}

/**
 * Create the main application window
 */
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false // Keep running when minimized
    },
    backgroundColor: '#1a1a1a',
    title: 'SecMouse - Camera Virtual Mouse'
  });

  // Keep window alive when minimized
  mainWindow.on('minimize', () => {
    console.log('[Main] Window minimized - continuing background operation');
  });

  mainWindow.on('hide', () => {
    console.log('[Main] Window hidden - continuing background operation');
  });

  // Load the loading/splash page first
  mainWindow.loadFile(path.join(__dirname, '..', '..', 'view', 'loading.html'));

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Send configuration to renderer when ready
  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow) {
      mainWindow.webContents.send('config:update', config);
    }
  });
}

/**
 * Validate IPC mouse coordinates
 */
function validateCoordinates(x: number, y: number): boolean {
  return (
    typeof x === 'number' &&
    typeof y === 'number' &&
    !isNaN(x) &&
    !isNaN(y) &&
    isFinite(x) &&
    isFinite(y) &&
    x >= 0 &&
    y >= 0
  );
}

/**
 * Handle mouse-move IPC from renderer
 * Moves the OS cursor to the specified screen coordinates
 */
function handleMouseMove(event: Electron.IpcMainEvent, data: { x: number; y: number }): void {
  try {
    const { x, y } = data;

    // Validate payload
    if (!validateCoordinates(x, y)) {
      console.error('[Main] Invalid mouse-move coordinates:', data);
      return;
    }

    // Check if native mouse is enabled
    if (!config.nativeMouse?.enabled) {
      return;
    }

    // Move mouse using robotjs if available
    if (robotjs && config.nativeMouse?.useRobotjs) {
      robotjs.moveMouse(Math.round(x), Math.round(y));
    } else {
      // Use Electron's native screen cursor positioning
      const { screen } = require('electron');
      const cursorPoint = screen.getCursorScreenPoint();
      
      // Log movement for debugging
      console.log(`[Main] Moving cursor from (${cursorPoint.x}, ${cursorPoint.y}) to (${Math.round(x)}, ${Math.round(y)})`);
      
      // Note: Electron cannot directly move the mouse cursor
      // We'll use a Windows-specific solution
      if (process.platform === 'win32') {
        const { exec } = require('child_process');
        // Use PowerShell to move the mouse on Windows
        const script = `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(${Math.round(x)}, ${Math.round(y)})`;
        exec(`powershell -Command "${script}"`, (error: any) => {
          if (error) {
            console.error('[Main] PowerShell mouse move error:', error);
          }
        });
      }
    }
  } catch (err) {
    console.error('[Main] Error in mouse-move handler:', err);
  }
}

/**
 * Handle mouse-click IPC from renderer
 * Performs a click at the current cursor position
 */
function handleMouseClick(event: Electron.IpcMainEvent, data: { button: 'left' | 'right' }): void {
  try {
    const { button } = data;
    
    console.log('═══════════════════════════════════════');
    console.log('[Main] 🖱️ RECEIVED MOUSE CLICK REQUEST:', button.toUpperCase());
    console.log('[Main] Config nativeMouse.enabled:', config.nativeMouse?.enabled);
    console.log('[Main] Platform:', process.platform);
    console.log('═══════════════════════════════════════');

    // Validate payload
    if (button !== 'left' && button !== 'right') {
      console.error('[Main] Invalid mouse-click button:', data);
      return;
    }

    // Check if native mouse is enabled
    if (!config.nativeMouse?.enabled) {
      console.error('[Main] Native mouse is DISABLED in config');
      return;
    }

    console.log('[Main] ✓ Executing mouse click via PowerShell...');
    
    // Use PowerShell for Windows clicks
    if (process.platform === 'win32') {
      const { exec } = require('child_process');
      
      // Fixed PowerShell command with proper DllImport syntax
      const downFlag = button === 'left' ? '0x0002' : '0x0008';
      const upFlag = button === 'left' ? '0x0004' : '0x0010';
      
      const script = `
        Add-Type -AssemblyName System.Windows.Forms;
        $signature = '[DllImport(\\"user32.dll\\")] public static extern void mouse_event(int flags, int dx, int dy, int cButtons, int extraInfo);';
        $type = Add-Type -MemberDefinition $signature -Name MouseEvents -Namespace Win32 -PassThru;
        $type::mouse_event(${downFlag}, 0, 0, 0, 0);
        Start-Sleep -Milliseconds 50;
        $type::mouse_event(${upFlag}, 0, 0, 0, 0);
      `;
      
      console.log('[Main] Executing PowerShell command for', button, 'click');
      
      exec(`powershell -Command "${script.replace(/\n/g, ' ').replace(/\s+/g, ' ')}"`, (error: any, stdout: any, stderr: any) => {
        if (error) {
          console.error('[Main] ✗ PowerShell click error:', error);
          console.error('[Main] stderr:', stderr);
        } else {
          console.log('[Main] ✓✓✓ CLICK EXECUTED SUCCESSFULLY ✓✓✓');
          if (stdout) console.log('[Main] stdout:', stdout);
        }
      });
    } else {
      console.error('[Main] Not on Windows platform, click not supported');
    }
  } catch (err) {
    console.error('[Main] Error in mouse-click handler:', err);
  }
}

/**
 * Initialize IPC handlers
 */
function setupIPC(): void {
  ipcMain.on('mouse-move', handleMouseMove);
  ipcMain.on('mouse-click', handleMouseClick);
  console.log('[Main] IPC handlers registered');
}

/**
 * Application ready handler
 */
app.whenReady().then(() => {
  loadConfig();
  
  // Disable background throttling app-wide
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  console.log('[Main] Background throttling disabled - app will run when minimized');
  
  // Load robotjs if configured
  if (config.nativeMouse?.enabled && config.nativeMouse?.useRobotjs) {
    loadRobotJS();
  }

  setupIPC();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

/**
 * Quit when all windows are closed (except on macOS)
 */
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

console.log('[Main] Electron main process started');
