import { app } from 'electron'

export function setAutoStartup(enable: boolean) {
  app.setLoginItemSettings({
    openAtLogin: enable,
    path: process.execPath,
  })
}

export function getAutoStartup(): boolean {
  return app.getLoginItemSettings().openAtLogin
}
