import { onMounted, ref } from 'vue'
import { DEFAULT_CONFIG } from '../../shared/constants'
import type { AppConfig } from '../../shared/types'

const config = ref<AppConfig>({ ...DEFAULT_CONFIG })
let loaded = false

export function useConfig() {
  const loading = ref(!loaded)

  async function loadConfig() {
    try {
      const all = await window.electronAPI.configGetAll()
      config.value = { ...DEFAULT_CONFIG, ...all } as AppConfig
      loaded = true
    } catch (e) {
      console.error('Failed to load config:', e)
    }
    loading.value = false
  }

  async function setConfigValue<K extends keyof AppConfig>(key: K, value: AppConfig[K]) {
    config.value[key] = value
    await window.electronAPI.configSet(key, value)
  }

  onMounted(() => {
    if (!loaded) loadConfig()
  })

  return {
    config,
    loading,
    loadConfig,
    setConfigValue,
  }
}
