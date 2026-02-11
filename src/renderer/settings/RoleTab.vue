<template>
  <div class="role-tab">
    <div class="field-group">
      <label class="field-label">桌宠名称</label>
      <input
        class="field-input"
        v-model="localName"
        placeholder="爱弥斯"
        @blur="save('petName', localName)"
      />
    </div>

    <div class="field-group">
      <label class="field-label">系统提示词</label>
      <textarea
        class="field-textarea"
        v-model="localPrompt"
        rows="6"
        placeholder="系统提示词..."
        @blur="save('systemPrompt', localPrompt)"
      ></textarea>
    </div>

    <div class="field-group">
      <label class="field-label">漂泊者性别</label>
      <div class="gender-options">
        <label class="radio-option" :class="{ active: localGender === 'male' }">
          <input type="radio" v-model="localGender" value="male" @change="save('roverGender', 'male')" />
          <span>男漂泊者</span>
        </label>
        <label class="radio-option" :class="{ active: localGender === 'female' }">
          <input type="radio" v-model="localGender" value="female" @change="save('roverGender', 'female')" />
          <span>女漂泊者</span>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useConfig } from '../composables/useConfig'

const { config, setConfigValue } = useConfig()

const localName = ref(config.value.petName)
const localPrompt = ref(config.value.systemPrompt)
const localGender = ref(config.value.roverGender)

watch(() => config.value.petName, (v) => localName.value = v)
watch(() => config.value.systemPrompt, (v) => localPrompt.value = v)
watch(() => config.value.roverGender, (v) => localGender.value = v)

function save(key: 'petName' | 'systemPrompt' | 'roverGender', value: string) {
  setConfigValue(key, value as any)
}
</script>

<style scoped>
.role-tab {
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

.field-textarea {
  width: 100%;
  padding: 8px 12px;
  border: 2px solid var(--entry-border, #F0C0A0);
  border-radius: 8px;
  background: var(--input-bg, #FFF5EE);
  color: var(--text, #5A4030);
  font-size: 13px;
  resize: vertical;
  min-height: 100px;
  line-height: 1.5;
  transition: border-color 0.2s;
}

.field-textarea:focus {
  border-color: var(--accent, #FF91A4);
}

.gender-options {
  display: flex;
  gap: 12px;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 20px;
  font-size: 13px;
  color: var(--text, #5A4030);
  cursor: pointer;
  transition: all 0.2s;
}

.radio-option.active {
  border-color: var(--accent, #FF91A4);
  background: rgba(255, 145, 164, 0.1);
  color: var(--accent, #FF91A4);
}

.radio-option input[type="radio"] {
  display: none;
}
</style>
