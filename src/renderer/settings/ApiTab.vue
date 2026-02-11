<template>
  <div class="api-tab">
    <div class="field-group">
      <label class="field-label">API Key</label>
      <input
        class="field-input"
        type="password"
        v-model="localKey"
        placeholder="sk-..."
        @blur="save('apiKey', localKey)"
      />
    </div>

    <div class="field-group">
      <label class="field-label">API 地址</label>
      <input
        class="field-input"
        v-model="localBase"
        placeholder="https://api.deepseek.com"
        @blur="save('apiBase', localBase)"
      />
    </div>

    <div class="field-group">
      <label class="field-label">模型名称</label>
      <input
        class="field-input"
        v-model="localModel"
        placeholder="deepseek-chat"
        @blur="save('apiModel', localModel)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useConfig } from '../composables/useConfig'

const { config, setConfigValue } = useConfig()

const localKey = ref(config.value.apiKey)
const localBase = ref(config.value.apiBase)
const localModel = ref(config.value.apiModel)

watch(() => config.value.apiKey, (v) => localKey.value = v)
watch(() => config.value.apiBase, (v) => localBase.value = v)
watch(() => config.value.apiModel, (v) => localModel.value = v)

function save(key: 'apiKey' | 'apiBase' | 'apiModel', value: string) {
  setConfigValue(key, value)
}
</script>

<style scoped>
.api-tab {
  padding: 8px 0;
}

.field-group {
  margin-bottom: 16px;
}

.field-label {
  display: block;
  font-size: 12px;
  color: var(--text-light, #A08060);
  margin-bottom: 6px;
  font-weight: bold;
}

.field-input {
  width: 100%;
  padding: 8px 12px;
  border: 2px solid var(--entry-border, #F0C0A0);
  border-radius: 8px;
  background: var(--input-bg, #FFF5EE);
  color: var(--text, #5A4030);
  font-size: 13px;
  transition: border-color 0.2s;
}

.field-input:focus {
  border-color: var(--accent, #FF91A4);
}
</style>
