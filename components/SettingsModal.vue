<template>
  <TransitionRoot appear :show="show" as="template">
    <Dialog as="div" @close="$emit('update:show', false)" class="relative z-50">
      <TransitionChild
        as="template"
        enter="duration-300 ease-out"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="duration-200 ease-in"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-black/25" />
      </TransitionChild>

      <div class="fixed inset-0 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4">
          <TransitionChild
            as="template"
            enter="duration-300 ease-out"
            enter-from="opacity-0 scale-95"
            enter-to="opacity-100 scale-100"
            leave="duration-200 ease-in"
            leave-from="opacity-100 scale-100"
            leave-to="opacity-0 scale-95"
          >
            <DialogPanel class="w-full max-w-md transform rounded-xl bg-white dark:bg-gray-800 p-6 shadow-xl transition-all">
              <div class="flex items-center justify-between mb-6">
                <DialogTitle as="h3" class="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Settings
                </DialogTitle>
                <button
                  @click="$emit('update:show', false)"
                  class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <XMarkIcon class="w-5 h-5" />
                </button>
              </div>

              <div class="space-y-6">
                <!-- Model Selection -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Default Model
                  </label>
                  <select
                    v-model="localSettings.model"
                    class="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                    <option v-for="model in chatStore.availableModels" :key="model.name" :value="model.name">
                      {{ model.name }}
                    </option>
                  </select>
                </div>

                <!-- Temperature -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Temperature: {{ localSettings.temperature }}
                  </label>
                  <input
                    v-model.number="localSettings.temperature"
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    class="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  >
                  <div class="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Focused</span>
                    <span>Creative</span>
                  </div>
                </div>

                <!-- Max Tokens -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Max Tokens
                  </label>
                  <input
                    v-model.number="localSettings.maxTokens"
                    type="number"
                    min="1"
                    max="8192"
                    class="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                </div>

                <!-- System Prompt -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    System Prompt
                  </label>
                  <textarea
                    v-model="localSettings.systemPrompt"
                    rows="3"
                    class="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 resize-none"
                    placeholder="You are a helpful AI assistant..."
                  ></textarea>
                </div>

                <!-- Theme -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Theme
                  </label>
                  <div class="flex gap-2">
                    <button
                      @click="themeStore.setTheme(false)"
                      class="flex-1 p-2 rounded-lg border transition-colors"
                      :class="{
                        'border-primary-500 bg-primary-50 dark:bg-primary-900/20': !themeStore.isDark,
                        'border-gray-300 dark:border-gray-600': themeStore.isDark
                      }"
                    >
                      Light
                    </button>
                    <button
                      @click="themeStore.setTheme(true)"
                      class="flex-1 p-2 rounded-lg border transition-colors"
                      :class="{
                        'border-primary-500 bg-primary-50 dark:bg-primary-900/20': themeStore.isDark,
                        'border-gray-300 dark:border-gray-600': !themeStore.isDark
                      }"
                    >
                      Dark
                    </button>
                  </div>
                </div>

                <!-- Data Management -->
                <div class="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <h4 class="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
                    Data Management
                  </h4>
                  <div class="space-y-2">
                    <button
                      @click="exportAllData"
                      class="w-full text-left p-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                    >
                      Export All Conversations
                    </button>
                    <button
                      @click="clearAllData"
                      class="w-full text-left p-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    >
                      Clear All Data
                    </button>
                  </div>
                </div>
              </div>

              <!-- Footer -->
              <div class="flex gap-3 mt-6">
                <button
                  @click="saveSettings"
                  class="flex-1 btn-primary"
                >
                  Save Changes
                </button>
                <button
                  @click="$emit('update:show', false)"
                  class="flex-1 btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup lang="ts">
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  TransitionChild,
  TransitionRoot,
} from '@headlessui/vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'

interface Props {
  show: boolean
}

defineProps<Props>()
defineEmits<{
  'update:show': [value: boolean]
}>()

const chatStore = useChatStore()
const themeStore = useThemeStore()
const { exportConversation } = useExport()

const localSettings = ref({ ...chatStore.settings })

const saveSettings = () => {
  chatStore.settings = { ...localSettings.value }
  chatStore.saveToLocalStorage()
  // emit close
}

const exportAllData = async () => {
  const data = {
    conversations: chatStore.conversations,
    settings: chatStore.settings,
    exportedAt: new Date().toISOString()
  }
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `ollama-chat-backup-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

const clearAllData = () => {
  if (confirm('Are you sure you want to clear all conversations and data? This cannot be undone.')) {
    chatStore.clearAllData()
  }
}

watch(() => chatStore.settings, (newSettings) => {
  localSettings.value = { ...newSettings }
}, { deep: true })
</script>