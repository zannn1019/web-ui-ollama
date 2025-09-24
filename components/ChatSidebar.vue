<template>
  <div class="h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
    <!-- Header -->
    <div class="p-4 border-b border-gray-200 dark:border-gray-700">
      <button
        @click="handleNewChat"
        class="w-full btn-primary flex items-center gap-2"
      >
        <PlusIcon class="w-5 h-5" />
        New Chat
      </button>
    </div>

    <!-- Search -->
    <div class="p-4 border-b border-gray-200 dark:border-gray-700">
      <div class="relative">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search conversations..."
          class="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
        >
        <MagnifyingGlassIcon class="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
      </div>
    </div>

    <!-- Conversations List -->
    <div class="flex-1 overflow-y-auto">
      <div class="p-2">
        <div v-if="filteredConversations.length === 0" class="text-center text-gray-500 dark:text-gray-400 py-8">
          <ChatBubbleLeftIcon class="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No conversations yet</p>
        </div>
        
        <div
          v-for="conversation in filteredConversations"
          :key="conversation.id"
          @click="selectConversation(conversation.id)"
          class="group relative p-3 mb-1 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-gray-100 dark:hover:bg-gray-700"
          :class="{
            'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800': 
              conversation.id === chatStore.currentConversationId
          }"
        >
          <div class="flex items-start justify-between">
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                {{ conversation.title }}
              </h3>
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {{ formatDistanceToNow(conversation.updatedAt, { addSuffix: true }) }}
              </p>
            </div>
            
            <!-- Actions Menu -->
            <div class="opacity-0 group-hover:opacity-100 transition-opacity duration-150">
              <Menu as="div" class="relative">
                <MenuButton class="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600">
                  <EllipsisVerticalIcon class="w-4 h-4 text-gray-500" />
                </MenuButton>
                <MenuItems class="absolute right-0 mt-1 w-32 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg z-10">
                  <MenuItem v-slot="{ active }">
                    <button
                      @click="renameConversation(conversation.id)"
                      class="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Rename
                    </button>
                  </MenuItem>
                  <MenuItem v-slot="{ active }">
                    <button
                      @click="deleteConversation(conversation.id)"
                      class="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      Delete
                    </button>
                  </MenuItem>
                </MenuItems>
              </Menu>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="p-4 border-t border-gray-200 dark:border-gray-700">
      <div class="flex items-center justify-between">
        <button
          @click="themeStore.toggleTheme()"
          class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <SunIcon v-if="themeStore.isDark" class="w-5 h-5" />
          <MoonIcon v-else class="w-5 h-5" />
        </button>
        
        <button
          @click="showSettings = true"
          class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <Cog6ToothIcon class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Settings Modal -->
    <SettingsModal v-model:show="showSettings" />
  </div>
</template>

<script setup lang="ts">
import { formatDistanceToNow } from 'date-fns'
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftIcon,
  EllipsisVerticalIcon,
  SunIcon,
  MoonIcon,
  Cog6ToothIcon
} from '@heroicons/vue/24/outline'

const chatStore = useChatStore()
const themeStore = useThemeStore()
const searchQuery = ref('')
const showSettings = ref(false)

const filteredConversations = computed(() => {
  if (!searchQuery.value.trim()) {
    return chatStore.sortedConversations
  }
  
  return chatStore.sortedConversations.filter(conversation =>
    conversation.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    conversation.messages.some(message =>
      message.content.toLowerCase().includes(searchQuery.value.toLowerCase())
    )
  )
})

const handleNewChat = () => {
  chatStore.createConversation()
}

const selectConversation = (id: string) => {
  chatStore.selectConversation(id)
}

const renameConversation = (id: string) => {
  const conversation = chatStore.conversations.find(c => c.id === id)
  if (!conversation) return
  
  const newTitle = prompt('Enter new title:', conversation.title)
  if (newTitle && newTitle.trim()) {
    chatStore.updateConversationTitle(id, newTitle.trim())
  }
}

const deleteConversation = (id: string) => {
  if (confirm('Are you sure you want to delete this conversation?')) {
    chatStore.deleteConversation(id)
  }
}
</script>