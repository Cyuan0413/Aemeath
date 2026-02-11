import { BrowserWindow, Menu, Tray, app, nativeImage } from 'electron'
import path from 'path'
import { SCALE_OPTIONS, TRANSPARENCY_OPTIONS } from '../../shared/constants'
import { IPC } from '../../shared/ipcChannels'
import { getConfig, setConfig } from '../config/store'
import { setClipboardEnabled } from '../system/clipboard'

let tray: Tray | null = null

export function createTrayManager(mainWindow: BrowserWindow) {
  const iconPath = path.join(__dirname, '../../../resources/icons/aemeath.ico')
  let icon: Electron.NativeImage
  try {
    icon = nativeImage.createFromPath(iconPath)
  } catch {
    icon = nativeImage.createEmpty()
  }

  tray = new Tray(icon)
  tray.setToolTip('爱弥斯桌宠')

  function buildMenu() {
    const scaleIndex = getConfig('scaleIndex')
    const transparencyIndex = getConfig('transparencyIndex')
    const clipboardAssist = getConfig('clipboardAssist')

    const scaleSubmenu: Electron.MenuItemConstructorOptions[] = SCALE_OPTIONS.map((s, i) => ({
      label: `${Math.round(s * 100)}%`,
      type: 'radio' as const,
      checked: i === scaleIndex,
      click: () => {
        setConfig('scaleIndex', i)
        mainWindow.webContents.send(IPC.TRAY_ACTION, 'refresh-config')
      },
    }))

    const transparencySubmenu: Electron.MenuItemConstructorOptions[] = TRANSPARENCY_OPTIONS.map((t, i) => ({
      label: `${Math.round(t * 100)}%`,
      type: 'radio' as const,
      checked: i === transparencyIndex,
      click: () => {
        setConfig('transparencyIndex', i)
        mainWindow.setOpacity(t)
        mainWindow.webContents.send(IPC.TRAY_ACTION, 'refresh-config')
      },
    }))

    return Menu.buildFromTemplate([
      {
        label: '💬 聊天',
        click: () => mainWindow.webContents.send(IPC.TRAY_ACTION, 'open-chat'),
      },
      { type: 'separator' },
      {
        label: '📐 缩放',
        submenu: scaleSubmenu,
      },
      {
        label: '👁 透明度',
        submenu: transparencySubmenu,
      },
      {
        label: '📋 剪贴板助手',
        type: 'checkbox',
        checked: clipboardAssist,
        click: (item) => {
          setConfig('clipboardAssist', item.checked)
          setClipboardEnabled(item.checked)
          mainWindow.webContents.send(IPC.TRAY_ACTION, 'refresh-config')
        },
      },
      {
        label: '🎯 设置活动范围',
        click: () => mainWindow.webContents.send(IPC.TRAY_ACTION, 'area-select'),
      },
      {
        label: '🔄 重置活动范围',
        click: () => {
          setConfig('moveBounds', null)
          mainWindow.webContents.send(IPC.TRAY_ACTION, 'refresh-config')
        },
      },
      { type: 'separator' },
      {
        label: '⚙ 设置',
        click: () => mainWindow.webContents.send(IPC.TRAY_ACTION, 'open-settings'),
      },
      {
        label: 'ℹ 关于',
        click: () => mainWindow.webContents.send(IPC.TRAY_ACTION, 'open-about'),
      },
      { type: 'separator' },
      {
        label: '❌ 退出',
        click: () => {
          mainWindow.removeAllListeners('close')
          mainWindow.close()
          app.quit()
        },
      },
    ])
  }

  tray.setContextMenu(buildMenu())

  // 双击显示窗口
  tray.on('double-click', () => {
    mainWindow.show()
  })

  // 刷新托盘菜单的方法（配置变更后调用）
  return {
    refreshMenu: () => tray?.setContextMenu(buildMenu()),
  }
}
