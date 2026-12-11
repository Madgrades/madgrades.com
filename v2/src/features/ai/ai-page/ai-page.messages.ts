export const aiPageMessages = {
  title: /*i18n*/ { id: "ai.title", message: "Use Madgrades in AI assistants" },
  description: /*i18n*/ {
    id: "ai.description",
    message:
      "Ask Claude, ChatGPT, Google Gemini, Grok, or another AI assistant about UW Madison grades, and it looks them up on Madgrades. Free, no account needed.",
  },
  heading: /*i18n*/ {
    id: "ai.heading",
    message: "Ask your AI assistant about grades",
  },
  intro: /*i18n*/ {
    id: "ai.intro",
    message:
      "Connect Madgrades to Claude, ChatGPT, Google Gemini, Grok, or another AI assistant. Then ask it about grades at UW Madison, and it looks them up on Madgrades.",
  },
  free: /*i18n*/ {
    id: "ai.free",
    message: "It's free and needs no account. Setup takes a minute.",
  },
  examples: /*i18n*/ { id: "ai.examples", message: "Ask things like" },
  example1: /*i18n*/ {
    id: "ai.example1",
    message:
      "Compare my planned fall schedule: COMP SCI 300, MATH 222, and STAT 302.",
  },
  example2: /*i18n*/ {
    id: "ai.example2",
    message: "How have grades in ECON 101 changed over the years?",
  },
  example3: /*i18n*/ {
    id: "ai.example3",
    message:
      "How does the grade distribution in CHEM 103 vary across instructors?",
  },
  example4: /*i18n*/ {
    id: "ai.example4",
    message: "What courses cover machine learning, and how are they graded?",
  },
  example5: /*i18n*/ {
    id: "ai.example5",
    message:
      "What are the largest introductory PSYCH courses, and how are grades spread?",
  },
  link: /*i18n*/ { id: "ai.link", message: "The Madgrades link" },
  linkHint: /*i18n*/ {
    id: "ai.linkHint",
    message: "You paste this into your assistant's settings.",
  },
  copy: /*i18n*/ { id: "ai.copy", message: "Copy" },
  copied: /*i18n*/ { id: "ai.copied", message: "Copied" },
  setup: /*i18n*/ { id: "ai.setup", message: "Set it up in your assistant" },
  claude: /*i18n*/ { id: "ai.claude", message: "Claude" },
  claude1: /*i18n*/ {
    id: "ai.claude1",
    message:
      "Open Claude on the web at <0>claude.ai</0> or in the desktop app.",
  },
  claude2: /*i18n*/ {
    id: "ai.claude2",
    message: "Go to Settings, then Connectors.",
  },
  claude3: /*i18n*/ {
    id: "ai.claude3",
    message: "Choose Add custom connector.",
  },
  claude4: /*i18n*/ {
    id: "ai.claude4",
    message: "Name it Madgrades, paste the link and choose Add.",
  },
  claude5: /*i18n*/ {
    id: "ai.claude5",
    message: "In a chat, turn Madgrades on from the tools menu. Then ask away.",
  },
  chatgpt: /*i18n*/ { id: "ai.chatgpt", message: "ChatGPT" },
  chatgpt1: /*i18n*/ {
    id: "ai.chatgpt1",
    message:
      "Open ChatGPT on the web at <0>chatgpt.com</0> and go to Settings.",
  },
  chatgpt2: /*i18n*/ {
    id: "ai.chatgpt2",
    message: "Open Apps & Connectors. Under Advanced, turn on Developer mode.",
  },
  chatgpt3: /*i18n*/ {
    id: "ai.chatgpt3",
    message:
      "Create a connector. Name it Madgrades, paste the link and pick No authentication.",
  },
  chatgpt4: /*i18n*/ {
    id: "ai.chatgpt4",
    message: "In a chat, pick Madgrades from the tools menu. Then ask away.",
  },
  gemini: /*i18n*/ { id: "ai.gemini", message: "Google Gemini" },
  gemini1: /*i18n*/ {
    id: "ai.gemini1",
    message:
      "Open Gemini on the web at <0>gemini.google.com</0>. You need a personal Google account in the US with Activity turned on.",
  },
  gemini2: /*i18n*/ {
    id: "ai.gemini2",
    message:
      "Go to Settings, then Connected Apps. If you don't see it, look under Personal Intelligence.",
  },
  gemini3: /*i18n*/ {
    id: "ai.gemini3",
    message:
      "Under Custom apps, choose Add a custom app. Paste the link with no authentication, and save. It also works in the Gemini mobile app.",
  },
  gemini4: /*i18n*/ {
    id: "ai.gemini4",
    message: "In a chat, type @ and pick Madgrades. Then ask away.",
  },
  geminiCli: /*i18n*/ {
    id: "ai.geminiCli",
    message:
      "Using Gemini CLI? Add the link as httpUrl in ~/.gemini/settings.json.",
  },
  grok: /*i18n*/ { id: "ai.grok", message: "Grok" },
  grok1: /*i18n*/ {
    id: "ai.grok1",
    message: "Open <0>grok.com/connectors</0> in your browser.",
  },
  grok2: /*i18n*/ {
    id: "ai.grok2",
    message: "Choose New Connector, then Custom.",
  },
  grok3: /*i18n*/ {
    id: "ai.grok3",
    message:
      "Name it Madgrades, paste the link, choose No authentication, and save.",
  },
  plans: /*i18n*/ {
    id: "ai.plans",
    message:
      "Some plans and school accounts don't allow custom connectors. If you can't find the setting, that's probably why.",
  },
  others: /*i18n*/ { id: "ai.others", message: "Other assistants" },
  othersText: /*i18n*/ {
    id: "ai.othersText",
    message: "Any app that supports remote MCP servers can use the same link.",
  },
  data: /*i18n*/ { id: "ai.data", message: "Where the data comes from" },
  dataText: /*i18n*/ {
    id: "ai.dataText",
    message:
      "Your assistant reads the same data as this site: the registrar's public <0>grade reports</0>. Assistants can still get things wrong, so check the numbers on Madgrades before you count on them. <1>More about the data</1>.",
  },
  developers: /*i18n*/ { id: "ai.developers", message: "For developers" },
  developersText: /*i18n*/ {
    id: "ai.developersText",
    message:
      "The link is an MCP server. Setup for Claude Code, Gemini CLI, Cursor, VS Code, and developer APIs is in the <0>MCP docs</0>. To build your own app, use the <1>Madgrades API</1> with a free token.",
  },
};
