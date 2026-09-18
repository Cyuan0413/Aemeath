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
      <label class="field-label">链式推理（显示思考过程）</label>
      <div class="switch-row">
        <label class="switch-wrap">
          <input type="checkbox" v-model="localReasoningEnabled" @change="saveReasoningEnabled" />
          <span class="switch-slider"></span>
        </label>
        <span class="switch-desc">开启后优先使用推理模型，显示“思考过程”；若推理模型不可用会自动回退普通模型。</span>
      </div>
    </div>

    <div class="field-group" v-if="localReasoningEnabled">
      <label class="field-label">推理模型（优先）</label>
      <input
        class="field-input"
        v-model="localReasoningModel"
        placeholder="deepseek-reasoner"
        @blur="save('reasoningModel', localReasoningModel)"
      />
    </div>

    <div class="field-group" v-if="localReasoningEnabled">
      <label class="field-label">回退模型（失败自动切换）</label>
      <input
        class="field-input"
        v-model="localFallbackModel"
        placeholder="deepseek-chat"
        @blur="save('fallbackModel', localFallbackModel)"
      />
    </div>

    <div class="field-group">
      <label class="field-label">Agent 模式（检索后回答）</label>
      <div class="switch-row">
        <label class="switch-wrap">
          <input type="checkbox" v-model="localThinkingMode" @change="saveThinkingMode" />
          <span class="switch-slider"></span>
        </label>
        <span class="switch-desc">开启后，回答前会先搜索相关信息，再结合检索结果整理回答，适合剧情、游戏设定等需要查证的问题。</span>
      </div>
    </div>

    <div class="field-group" v-if="localThinkingMode">
      <label class="field-label">Tavily API Key（检索用）</label>
      <input
        class="field-input"
        type="password"
        v-model="localTavilyKey"
        placeholder="tvly-xxx（在 app.tavily.com 获取）"
        @blur="save('tavilyApiKey', localTavilyKey)"
      />
      <span class="field-hint">未填写则 Agent 模式不进行网络检索，仅使用精确回答规则。</span>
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
const localThinkingMode = ref(config.value.thinkingMode)
const localTavilyKey = ref(config.value.tavilyApiKey ?? '')
const localReasoningEnabled = ref(config.value.reasoningEnabled)
const localReasoningModel = ref(config.value.reasoningModel)
const localFallbackModel = ref(config.value.fallbackModel)

watch(() => config.value.petName, (v) => localName.value = v)
watch(() => config.value.systemPrompt, (v) => localPrompt.value = v)
watch(() => config.value.roverGender, (v) => localGender.value = v)
watch(() => config.value.thinkingMode, (v) => localThinkingMode.value = v)
watch(() => config.value.tavilyApiKey, (v) => localTavilyKey.value = v ?? '')
watch(() => config.value.reasoningEnabled, (v) => localReasoningEnabled.value = v)
watch(() => config.value.reasoningModel, (v) => localReasoningModel.value = v)
watch(() => config.value.fallbackModel, (v) => localFallbackModel.value = v)

function save(
  key: 'petName' | 'systemPrompt' | 'roverGender' | 'tavilyApiKey' | 'reasoningModel' | 'fallbackModel',
  value: string,
) {
  setConfigValue(key, value as any)
}

function saveThinkingMode() {
  setConfigValue('thinkingMode', localThinkingMode.value)
}

function saveReasoningEnabled() {
  setConfigValue('reasoningEnabled', localReasoningEnabled.value)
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

.switch-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.switch-wrap {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  flex-shrink: 0;
}

.switch-wrap input {
  opacity: 0;
  width: 0;
  height: 0;
}

.switch-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--border, #F0D0B0);
  border-radius: 24px;
  transition: 0.25s;
}

.switch-slider::before {
  content: '';
  position: absolute;
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background: white;
  border-radius: 50%;
  transition: 0.25s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.switch-wrap input:checked + .switch-slider {
  background: var(--accent, #FF91A4);
}

.switch-wrap input:checked + .switch-slider::before {
  transform: translateX(20px);
}

.switch-desc {
  font-size: 12px;
  color: var(--text-light, #A08060);
  line-height: 1.5;
}

.field-hint {
  display: block;
  font-size: 11px;
  color: var(--text-muted, #C8A882);
  margin-top: 4px;
  line-height: 1.4;
}
</style>
