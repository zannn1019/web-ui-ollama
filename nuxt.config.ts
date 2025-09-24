// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2024-04-03",
  devtools: { enabled: false },
  modules: ["@pinia/nuxt", "@nuxtjs/tailwindcss"],
  css: ["~/assets/css/main.css"],
  runtimeConfig: {
    public: {
      ollamaApiUrl: process.env.OLLAMA_API_URL || "http://192.168.18.69:11434",
    },
  },
  app: {
    head: {
      title: "Ollama Chat",
      meta: [
        {
          name: "description",
          content: "ChatGPT-like interface for Ollama AI",
        },
      ],
    },
  },
});
