import type { OllamaModel } from "~/types";
import { useChatStore } from "~/stores/chat";

export const useOllama = () => {
  const config = useRuntimeConfig();
  const chatStore = useChatStore();

  /** Fetch available Ollama models */
  const fetchModels = async (): Promise<OllamaModel[]> => {
    try {
      const response = await $fetch<{ models: OllamaModel[] }>(
        "/api/ollama/models"
      );
      chatStore.availableModels = response.models;
      return response.models;
    } catch (error) {
      console.error("Failed to fetch models:", error);
      chatStore.error = "Failed to fetch available models";
      return [];
    }
  };

  /** Send a message to Ollama API with streaming support */
  const sendMessage = async (
    message: string,
    conversationId: string,
    model: string = chatStore.settings.model
  ): Promise<void> => {
    chatStore.isStreaming = true;
    chatStore.error = null;

    try {
      // Add user message
      const userMessageId = chatStore.addMessage(
        message,
        "user",
        conversationId
      );

      // Add assistant placeholder
      const assistantMessageId = chatStore.addMessage(
        "",
        "assistant",
        conversationId
      );

      // Get conversation messages excluding placeholder
      const conversation = chatStore.conversations.find(
        (c) => c.id === conversationId
      );
      if (!conversation) throw new Error("Conversation not found");
      const messages = conversation.messages.slice(0, -1);

      // Call Ollama via server API route
      const response = await $fetch("/api/ollama/chat", {
        method: "POST",
        body: {
          model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
          options: {
            temperature: chatStore.settings.temperature,
            num_predict: chatStore.settings.maxTokens,
          },
        },
        responseType: "stream", // ensure streaming response
      });

      // Stream handling (server-side should forward chunks)
      let assistantContent = "";
      const reader = response.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split("\n").filter((line) => line.trim());
        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (data.message?.content) {
              assistantContent += data.message.content;
              chatStore.updateMessage(
                assistantMessageId,
                assistantContent,
                conversationId
              );
            }
          } catch (err) {
            console.warn("Failed to parse streaming line:", err);
          }
        }
      }
      reader.releaseLock();
    } catch (error) {
      console.error("Failed to send message:", error);
      chatStore.error =
        error instanceof Error ? error.message : "Failed to send message";
    } finally {
      chatStore.isStreaming = false;
    }
  };

  /** Regenerate a message by resending previous user message */
  const regenerateMessage = async (
    messageId: string,
    conversationId: string
  ): Promise<void> => {
    const conversation = chatStore.conversations.find(
      (c) => c.id === conversationId
    );
    if (!conversation) return;

    const messageIndex = conversation.messages.findIndex(
      (m) => m.id === messageId
    );
    if (messageIndex <= 0) return;

    const previousUserMessage = conversation.messages[messageIndex - 1];
    if (previousUserMessage.role !== "user") return;

    // Remove current assistant message and after
    conversation.messages = conversation.messages.slice(0, messageIndex);

    // Resend previous user message
    await sendMessage(
      previousUserMessage.content,
      conversationId,
      conversation.model
    );
  };

  return {
    fetchModels,
    sendMessage,
    regenerateMessage,
  };
};
