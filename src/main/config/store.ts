import Store from 'electron-store'
import { DEFAULT_CONFIG } from '../../shared/constants'
import type { AppConfig } from '../../shared/types'

let store: Store<AppConfig>

export function initStore() {
  store = new Store<AppConfig>({
    name: 'aemeath_config',
    defaults: DEFAULT_CONFIG,
  })
}

export function getStore(): Store<AppConfig> {
  return store
}

export function getConfig<K extends keyof AppConfig>(key: K): AppConfig[K] {
  return store.get(key)
}

export function setConfig<K extends keyof AppConfig>(key: K, value: AppConfig[K]) {
  store.set(key, value)
}

export function getAllConfig(): AppConfig {
  return store.store
}
