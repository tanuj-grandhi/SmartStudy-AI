/* ====================================================
   SmartStudy AI — API Config
   Fill in your keys below, or leave as empty strings
   to use the built-in fallback/mock mode.
   ==================================================== */

const CONFIG = {
  // 🔥 Firebase — https://console.firebase.google.com
  firebase: {
    apiKey:            "",
    authDomain:        "",
    projectId:         "",
    storageBucket:     "",
    messagingSenderId: "",
    appId:             ""
  },

  // 🤖 Google Gemini — https://aistudio.google.com/app/apikey  (FREE)
  gemini: {
    apiKey: "AIzaSyAso5z55xSsG9qnUYKeN3W9RZlHf22PFPA",
    model:  "gemini-1.5-flash"
  },

  // 🤖 Anthropic Claude — https://console.anthropic.com
  anthropic: {
    apiKey: "",          // sk-ant-...
    model:  "claude-3-haiku-20240307"
  },

  // 🧠 OpenAI — https://platform.openai.com
  openai: {
    apiKey: "",          // sk-...
    model:  "gpt-3.5-turbo"
  },

  // 📧 EmailJS — https://emailjs.com
  emailjs: {
    serviceId:  "",
    templateId: "",
    publicKey:  ""
  },

  // 🔔 OneSignal — https://onesignal.com
  onesignal: {
    appId: ""
  }
};

// Detect which integrations are configured
CONFIG.hasFirebase   = !!CONFIG.firebase.apiKey;
CONFIG.hasGemini     = !!CONFIG.gemini.apiKey && CONFIG.gemini.apiKey !== "YOUR_GEMINI_API_KEY_HERE";
CONFIG.hasClaude     = !!CONFIG.anthropic.apiKey;
CONFIG.hasOpenAI     = !!CONFIG.openai.apiKey;
CONFIG.hasEmailJS    = !!CONFIG.emailjs.serviceId;
CONFIG.hasOneSignal  = !!CONFIG.onesignal.appId;
