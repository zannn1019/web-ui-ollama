export const useKeyboardShortcuts = () => {
  const chatStore = useChatStore()

  const handleKeyboardShortcuts = (event: KeyboardEvent) => {
    const isCtrlOrCmd = event.ctrlKey || event.metaKey

    // Ctrl/Cmd + N: New conversation
    if (isCtrlOrCmd && event.key === 'n') {
      event.preventDefault()
      chatStore.createConversation()
      return
    }

    // Ctrl/Cmd + K: Search
    if (isCtrlOrCmd && event.key === 'k') {
      event.preventDefault()
      // Trigger search modal
      const searchEvent = new CustomEvent('open-search')
      window.dispatchEvent(searchEvent)
      return
    }

    // Escape: Close modals
    if (event.key === 'Escape') {
      const closeEvent = new CustomEvent('close-modals')
      window.dispatchEvent(closeEvent)
      return
    }
  }

  const registerShortcuts = () => {
    if (typeof window === 'undefined') return

    window.addEventListener('keydown', handleKeyboardShortcuts)
  }

  const unregisterShortcuts = () => {
    if (typeof window === 'undefined') return

    window.removeEventListener('keydown', handleKeyboardShortcuts)
  }

  return {
    registerShortcuts,
    unregisterShortcuts
  }
}