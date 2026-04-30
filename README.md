# LinkedIn AI Assistant Chrome Extension

An open-source Chrome Extension that supercharges your LinkedIn experience with AI-powered assistance for creating posts and replying to comments. It focuses on natural, professional, and context-aware interactions, avoiding the typical "AI-sounding" fluff.

## 🚀 Features

*   **Context-Aware Replies**: Generates relevant replies to comments based on the post context and the comment itself.
*   **Smart Post Drafting**: Helps you draft engaging LinkedIn posts using proven frameworks.
*   **Categorized Prompts**: Manage separate prompts for "Comments/Replies" and "Posts/Drafts".
*   **AI Prompt Architect**: Built-in tool to help you generate sophisticated system prompts using frameworks like AIDA, PAS, and FAB.
*   **Privacy-First**: Your API keys are stored locally in your browser. We never see them.
*   **Multi-Provider Support**: Works with:
    *   **OpenAI** (GPT-4o, etc.)
    *   **Google Gemini** (Gemini 1.5 Pro)
    *   **Ollama** (Local LLMs like Llama 3)
*   **Customizable**: Add, edit, delete, and reorder your prompts via a drag-and-drop interface.

## 🛠️ Installation

1.  **Clone the Repository**:
    ```bash
    git clone <repository-url>
    ```
2.  **Open Chrome Extensions**:
    *   Navigate to `chrome://extensions/` in your browser.
    *   Enable **Developer mode** in the top right corner.
3.  **Load Unpacked**:
    *   Click **Load unpacked**.
    *   Select the folder where you cloned/downloaded this repository.
4.  **Pin the Extension**:
    *   Click the puzzle piece icon in Chrome and pin "LinkedIn AI Assistant".

## ⚙️ Configuration

1.  **Open Settings**: Click the extension icon or the "Settings" button injected on LinkedIn.
2.  **Choose Provider**: Select OpenAI, Google Gemini, or Ollama.
3.  **Enter API Key**:
    *   **OpenAI**: Get your key from [platform.openai.com](https://platform.openai.com/).
    *   **Gemini**: Get your key from [aistudio.google.com](https://aistudio.google.com/).
    *   **Ollama**: Ensure Ollama is running (default: `http://localhost:11434`).
4.  **Save Settings**.

## 📖 How to Use

### Replying to Comments
1.  Go to any LinkedIn post.
2.  Click the **Reply** button on a comment.
3.  You will see a small **Reply** button (with the extension logo) inside or near the comment box.
4.  Click it and select a prompt (e.g., "Short & Smart", "Question Only").
5.  The AI will generate a reply and insert it into the text box for you to review.

### Drafting Posts
1.  Click **Start a post** on LinkedIn.
2.  Click the **AI Draft** button.
3.  Select a prompt (e.g., "Viral Hook", "Story Framework").
4.  The AI will draft content based on your prompt instructions.

### Managing Prompts
1.  Go to the **Extension Settings** -> **Prompts** tab.
2.  **Add New**: Enter a name, select a category (Post or Comment), and write your system instructions.
3.  **AI Architect**: Describe what you want (e.g., "A funny reply style"), and the AI will write the prompt for you.
4.  **Reorder**: Drag and drop prompts to change their order in the dropdown menu.
5.  **Toggle**: Switch prompts on/off without deleting them.

## 🔒 Privacy

*   This extension communicates directly with the AI provider APIs (OpenAI, Google, or your local Ollama instance).
*   No data is sent to any other third-party servers.
*   API keys are stored in your browser's local storage (`chrome.storage.local`).

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
