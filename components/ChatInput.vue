<template>
  <div
    class="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
  >
    <div class="max-w-4xl mx-auto p-4">
      <div
        class="relative flex gap-2 border border-gray-300 dark:border-gray-600 p-2 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
      >
        <textarea
          ref="textareaRef"
          v-model="message"
          @keydown="handleKeydown"
          @input="adjustHeight"
          placeholder="Type your message... (Shift+Enter for new line, Enter to send)"
          class="chat-input pr-12 resize-none overflow-hidden w-full rounded-lg border border-gray-300 dark:border-gray-600 p-2 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
          :rows="rows"
          :disabled="chatStore.isStreaming"
        ></textarea>

        <div class="flex items-center gap-2">
          <!-- Model selector -->
          <select
            v-model="selectedModel"
            class="text-xs bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 text-gray-700 dark:text-gray-300"
            :disabled="chatStore.isStreaming"
          >
            <option
              v-for="model in chatStore.availableModels"
              :key="model.name"
              :value="model.name"
            >
              {{ model.name }}
            </option>
          </select>

          <!-- Send button -->
          <button
            @click="sendMessage"
            :disabled="!message.trim() || chatStore.isStreaming"
            class="p-2 rounded-lg transition-colors duration-200"
            :class="{
              'bg-primary-600 text-white hover:bg-primary-700':
                message.trim() && !chatStore.isStreaming,
              'bg-gray-300 dark:bg-gray-600 text-gray-500 cursor-not-allowed':
                !message.trim() || chatStore.isStreaming,
            }"
          >
            <PaperAirplaneIcon class="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Streaming indicator -->
      <div
        v-if="chatStore.isStreaming"
        class="flex items-center gap-2 mt-2 text-sm text-gray-500"
      >
        <div class="animate-pulse-slow">●</div>
        <span>AI is responding...</span>
        <button
          @click="stopStreaming"
          class="ml-auto text-red-500 hover:text-red-700 text-sm underline"
        >
          Stop
        </button>
      </div>

      <!-- Character count -->
      <div
        v-if="message.length > 100"
        class="mt-2 text-xs text-gray-500 text-right"
      >
        {{ message.length }} characters
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import { PaperAirplaneIcon } from "@heroicons/vue/24/solid";
import { useChatStore } from "~/stores/chat";
import { useOllama } from "~/composables/useOllama";

const chatStore = useChatStore();
const { sendMessage: sendOllamaMessage } = useOllama();

const message = ref("");
const selectedModel = ref(chatStore.settings.model);
const rows = ref(1);
const textareaRef = ref<HTMLTextAreaElement>();

/** Send message handler */
const sendMessage = async () => {
  if (!message.value.trim() || chatStore.isStreaming) return;

  let conversationId = chatStore.currentConversationId;
  if (!conversationId) conversationId = chatStore.createConversation();

  const messageText = message.value.trim();
  message.value = "";
  adjustHeight();

  try {
    await sendOllamaMessage(messageText, conversationId, selectedModel.value);
  } catch (error) {
    console.error("Failed to send message:", error);
    message.value = messageText; // restore on error
  }
};

/** Handle Enter/Shift+Enter */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
};

/** Responsive auto-resizing textarea */
const adjustHeight = () => {
  if (!textareaRef.value) return;
  const textarea = textareaRef.value;

  textarea.style.height = "auto";
  const style = window.getComputedStyle(textarea);
  const lineHeight = parseFloat(style.lineHeight || "24");
  const padding =
    parseFloat(style.paddingTop || "0") +
    parseFloat(style.paddingBottom || "0");

  const newHeight = Math.min(
    Math.max(textarea.scrollHeight, lineHeight + padding),
    200
  );
  textarea.style.height = `${newHeight}px`;
  rows.value = Math.max(1, Math.floor((newHeight - padding) / lineHeight));
};

/** Stop AI streaming */
const stopStreaming = () => {
  chatStore.isStreaming = false;
};

/** Update chat model */
watch(selectedModel, (newModel) => {
  chatStore.settings.model = newModel;
  chatStore.saveToLocalStorage();
});

onMounted(() => {
  adjustHeight();
});
</script>

<style scoped>
/* Smooth auto height transition */
.chat-input {
  transition: height 0.1s ease-in-out;
  overflow-y: hidden;
}
.animate-pulse-slow {
  animation: pulse 1.5s infinite;
}
@keyframes pulse {
  0%,
  100% {
    opacity: 0.2;
  }
  50% {
    opacity: 1;
  }
}
</style>
