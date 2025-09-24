<template>
  <div class="chat-message">
    <div
      class="flex gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-150"
      :class="{
        'bg-gray-50 dark:bg-gray-800/30': message.role === 'assistant',
      }"
    >
      <!-- Avatar -->
      <div class="flex-shrink-0">
        <div
          class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold"
          :class="{
            'bg-primary-500 text-white': message.role === 'user',
            'bg-green-500 text-white': message.role === 'assistant',
          }"
        >
          {{ message.role === "user" ? "U" : "AI" }}
        </div>
      </div>

      <!-- Content -->
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-2">
          <span class="font-medium text-gray-900 dark:text-gray-100">
            {{ message.role === "user" ? "You" : "Assistant" }}
          </span>
          <span class="text-xs text-gray-500 dark:text-gray-400">
            {{ formatTime(message.timestamp) }}
          </span>
          <span
            v-if="message.model"
            class="text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded"
          >
            {{ message.model }}
          </span>
        </div>

        <!-- Message Content -->
        <div
          v-if="!message.isEditing"
          class="prose dark:prose-invert max-w-none"
        >
          <div
            v-html="formattedContent"
            class="text-gray-800 dark:text-gray-200 leading-relaxed"
          ></div>
        </div>

        <!-- Editing Mode -->
        <div v-else class="space-y-2">
          <textarea
            v-model="editedContent"
            class="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none"
            rows="4"
            @keydown.ctrl.enter="saveEdit"
            @keydown.esc="cancelEdit"
          ></textarea>
          <div class="flex gap-2">
            <button
              @click="saveEdit"
              class="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
            >
              Save
            </button>
            <button
              @click="cancelEdit"
              class="px-3 py-1 text-sm bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>

        <!-- Actions -->
        <div
          class="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
        >
          <button
            v-if="message.role === 'user'"
            @click="startEdit"
            class="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Edit message"
          >
            <PencilIcon class="w-4 h-4 text-gray-500" />
          </button>

          <button
            v-if="message.role === 'assistant'"
            @click="regenerateMessages"
            class="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Regenerate response"
          >
            <ArrowPathIcon class="w-4 h-4 text-gray-500" />
          </button>

          <button
            @click="copyMessage"
            class="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Copy message"
          >
            <ClipboardIcon class="w-4 h-4 text-gray-500" />
          </button>

          <button
            @click="toggleBookmark"
            class="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            title="Bookmark message"
          >
            <BookmarkIcon
              class="w-4 h-4"
              :class="{
                'text-yellow-500 fill-current': message.isBookmarked,
                'text-gray-500': !message.isBookmarked,
              }"
            />
          </button>

          <button
            @click="deleteMessage"
            class="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-red-500"
            title="Delete message"
          >
            <TrashIcon class="w-4 h-4" />
          </button>
        </div>

        <!-- Streaming indicator -->
        <div v-if="message.isStreaming" class="mt-2">
          <div class="flex items-center gap-2 text-sm text-gray-500">
            <div class="animate-pulse-slow">●</div>
            <span>AI is thinking...</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { format } from "date-fns";
import {
  PencilIcon,
  ArrowPathIcon,
  ClipboardIcon,
  BookmarkIcon,
  TrashIcon,
} from "@heroicons/vue/24/outline";
import type { Message } from "~/types";

interface Props {
  message: Message;
}

const props = defineProps<Props>();

const chatStore = useChatStore();
const { regenerateMessage } = useOllama();

const editedContent = ref("");
const isEditing = ref(false);

const formattedContent = computed(() => {
  // Basic markdown-like formatting
  return props.message.content
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(
      /`(.*?)`/g,
      '<code class="bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-sm">$1</code>'
    )
    .replace(/\n/g, "<br>");
});

const formatTime = (timestamp: Date) => {
  return format(timestamp, "HH:mm");
};

const startEdit = () => {
  editedContent.value = props.message.content;
  props.message.isEditing = true;
};

const saveEdit = () => {
  if (editedContent.value.trim()) {
    chatStore.updateMessage(props.message.id, editedContent.value.trim());
    props.message.isEditing = false;
  }
};

const cancelEdit = () => {
  props.message.isEditing = false;
  editedContent.value = "";
};

const copyMessage = async () => {
  try {
    await navigator.clipboard.writeText(props.message.content);
    // You could show a toast notification here
  } catch (error) {
    console.error("Failed to copy message:", error);
  }
};

const toggleBookmark = () => {
  chatStore.toggleMessageBookmark(props.message.id);
};

const deleteMessage = () => {
  if (confirm("Are you sure you want to delete this message?")) {
    chatStore.deleteMessage(props.message.id);
  }
};

const regenerateMessages = async () => {
  if (!chatStore.currentConversationId) return;

  await regenerateMessage(props.message.id, chatStore.currentConversationId);
};
</script>
