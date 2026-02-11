import { BrowserWindow, screen } from 'electron'
import path from 'path'

let petWindow: BrowserWindow | null = null

export function createPetWindow(): BrowserWindow {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width: screenW, height: screenH } = primaryDisplay.workAreaSize

  petWindow = new BrowserWindow({
    width: 200,
    height: 200,
    x: Math.floor(screenW / 2 - 100),
    y: Math.floor(screenH - 300),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, '../../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // 开发模式加载 Vite 开发服务器，生产模式加载打包后的文件
  if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
    petWindow.loadURL('http://localhost:5173/')
    // petWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    petWindow.loadFile(path.join(__dirname, '../../renderer/index.html'))
  }

  // 禁止窗口关闭，隐藏到托盘
  petWindow.on('close', (e) => {
    e.preventDefault()
    petWindow?.hide()
  })

  return petWindow
}

export function getPetWindow(): BrowserWindow | null {
  return petWindow
}
