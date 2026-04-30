document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.nav-btn');
  const contents = document.querySelectorAll('.tab-content');
  const providerSelect = document.getElementById('provider');
  const apiKeyGroup = document.getElementById('apiKeyGroup');
  const baseUrlGroup = document.getElementById('baseUrlGroup');
  const modelInput = document.getElementById('model');
  const saveBtn = document.getElementById('saveSettings');
  const statusMsg = document.getElementById('status');
  
  const promptList = document.getElementById('promptList');
  const addPromptBtn = document.getElementById('addPrompt');
  const newPromptName = document.getElementById('newPromptName');
  const newPromptContent = document.getElementById('newPromptContent');
  const newPromptCategory = document.getElementById('newPromptCategory');

  // Updated Default Prompts with Categories
  const DEFAULT_PROMPTS = [
    { 
      name: "Short & Smart", 
      content: "You are a busy professional. Write a very short comment (max 15 words). Acknowledge the post's main point and agree or add one quick thought. No fluff. No 'Great post'. No em-dashes. Example: 'Totally agree, especially about [point].'",
      isActive: true,
      category: 'comment'
    },
    { 
      name: "Casual Reply", 
      content: "Write a casual, 1-sentence comment. Sound like a real person, not a bot. Use simple words. Lowercase is okay. No em-dashes. Example: 'love this perspective, never thought about it that way.'",
      isActive: true,
      category: 'comment'
    },
    { 
      name: "Insightful but Brief", 
      content: "Write a concise comment (max 2 sentences). Pick ONE specific detail from the post and add a quick insight. Avoid big words. STRICTLY AVOID: 'Delve', 'Underscore', 'Testament', 'In the realm of', 'Wow', 'Amazing', 'Game-changer', em-dashes (—).",
      isActive: true,
      category: 'comment'
    },
    { 
      name: "Question Only", 
      content: "Ask one simple, relevant question based on the post. Keep it under 100 characters. No intro text. No em-dashes.",
      isActive: true,
      category: 'comment'
    },
    { 
      name: "Polite Disagreement", 
      content: "Politely disagree with one point in 1 sentence. Start with 'Interesting view, but I think...' or 'I actually find that...'. Keep it soft and professional. No em-dashes.",
      isActive: true,
      category: 'comment'
    },
    {
      name: "Viral Hook Post",
      content: "Write a LinkedIn post hook (first 2 lines). It should be punchy, controversial, or surprising to stop the scroll. Keep it under 200 characters.",
      isActive: true,
      category: 'post'
    },
    {
      name: "Story Framework",
      content: "Write a LinkedIn post using the 'Hero's Journey' framework. Start with a challenge, describe the struggle, and end with the lesson learned. Keep it conversational and under 150 words.",
      isActive: true,
      category: 'post'
    }
  ];

  // State for editing
  let editingIndex = -1;

  // Tab Switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  });

  let isInitialLoad = true;

  // Provider Change Handler
  providerSelect.addEventListener('change', () => {
    const provider = providerSelect.value;
    if (provider === 'ollama') {
      apiKeyGroup.style.display = 'none';
      baseUrlGroup.style.display = 'block';
      if (!isInitialLoad) {
        modelInput.value = 'llama3';
      }
    } else {
      apiKeyGroup.style.display = 'block';
      baseUrlGroup.style.display = 'none';
      if (!isInitialLoad) {
        if (provider === 'openai') modelInput.value = 'gpt-4o';
        if (provider === 'gemini') modelInput.value = 'gemini-1.5-pro';
      }
    }
  });

  // Load Settings
  chrome.storage.local.get(['settings', 'prompts'], (result) => {
    if (result.settings) {
      providerSelect.value = result.settings.provider || 'openai';
      document.getElementById('apiKey').value = result.settings.apiKey || '';
      document.getElementById('baseUrl').value = result.settings.baseUrl || 'http://localhost:11434';
      modelInput.value = result.settings.model || 'gpt-4o';
      
      // Trigger change event to set visibility (isInitialLoad is true here)
      providerSelect.dispatchEvent(new Event('change'));
    }
    
    isInitialLoad = false; // Now user changes will trigger model defaults

    if (!result.prompts || result.prompts.length === 0) {
      chrome.storage.local.set({ prompts: DEFAULT_PROMPTS }, () => {
        renderPrompts(DEFAULT_PROMPTS);
      });
    } else {
      // Migration: Ensure isActive and category exist
      const prompts = result.prompts.map(p => ({ 
        ...p, 
        isActive: p.isActive !== undefined ? p.isActive : true,
        category: p.category || 'comment' // Default to comment if missing
      }));
      renderPrompts(prompts);
    }
  });

  // Save Settings
  saveBtn.addEventListener('click', () => {
    const settings = {
      provider: providerSelect.value,
      apiKey: document.getElementById('apiKey').value,
      baseUrl: document.getElementById('baseUrl').value,
      model: modelInput.value
    };
    chrome.storage.local.set({ settings }, () => {
      statusMsg.textContent = 'Settings Saved Successfully!';
      setTimeout(() => statusMsg.textContent = '', 3000);
    });
  });

  // AI Prompt Generator
  const aiPromptDescription = document.getElementById('aiPromptDescription');
  const generatePromptBtn = document.getElementById('generatePromptBtn');
  const aiGenStatus = document.getElementById('aiGenStatus');

  generatePromptBtn.addEventListener('click', async () => {
    const description = aiPromptDescription.value.trim();
    if (!description) {
      aiGenStatus.textContent = 'Please describe the prompt you want.';
      return;
    }

    aiGenStatus.textContent = 'Architecting your prompt...';
    generatePromptBtn.disabled = true;

    // Get current settings to use for generation
    chrome.storage.local.get(['settings'], async (result) => {
      const settings = result.settings;
      if (!settings || (!settings.apiKey && settings.provider !== 'ollama')) {
        aiGenStatus.textContent = 'Error: Please configure API settings first.';
        generatePromptBtn.disabled = false;
        return;
      }

      const promptEngineerSystem = `You are an expert LinkedIn Copywriter and Prompt Engineer. 
      Your goal is to write a high-quality SYSTEM PROMPT for an AI assistant based on the user's requirement.
      
      You have extensive knowledge of these frameworks:
      - AIDA (Attention, Interest, Desire, Action)
      - PAS (Problem, Agitation, Solution)
      - BAB (Before, After, Bridge)
      - FAB (Features, Advantages, Benefits)
      - 4 Cs (Clear, Concise, Compelling, Credible)
      - PASTOR (Problem, Amplify, Story, Transformation, Offer, Response)
      
      Instructions:
      1. Analyze the user's request.
      2. Select the best framework if applicable.
      3. Write a concise but powerful SYSTEM PROMPT that the user can use.
      4. The output should be ONLY the system prompt text. Do not add explanations.
      5. The system prompt you write should instruct the AI to be natural, human-like, and avoid AI jargon.
      
      Example User Request: "Sales reply"
      Example Output: "You are a persuasive sales assistant. Use the AIDA framework. Start with a hook related to their post..."`;

      try {
        const response = await chrome.runtime.sendMessage({
          action: 'generateText',
          context: description,
          prompt: { content: promptEngineerSystem },
          settings: settings
        });

        if (response.success) {
          newPromptContent.value = response.data;
          // Use a longer substring or the full description if short
          const title = description.length > 40 ? description.substring(0, 40) + "..." : description;
          newPromptName.value = "AI: " + title;
          aiGenStatus.textContent = 'Prompt generated! Review and Save.';
        } else {
          aiGenStatus.textContent = 'Error: ' + response.error;
        }
      } catch (err) {
        aiGenStatus.textContent = 'Error: ' + err.message;
      } finally {
        generatePromptBtn.disabled = false;
      }
    });
  });

  // Add / Update Prompt
  addPromptBtn.addEventListener('click', () => {
    const name = newPromptName.value.trim();
    const content = newPromptContent.value.trim();
    const category = newPromptCategory.value;
    
    if (name && content) {
      chrome.storage.local.get(['prompts'], (result) => {
        let prompts = (result.prompts || []).map(p => ({ 
            ...p, 
            isActive: p.isActive !== undefined ? p.isActive : true,
            category: p.category || 'comment'
        }));
        
        if (editingIndex >= 0) {
          prompts[editingIndex] = { ...prompts[editingIndex], name, content, category };
          editingIndex = -1;
          addPromptBtn.textContent = 'Save Prompt';
          addPromptBtn.classList.remove('primary-btn');
          addPromptBtn.classList.add('secondary-btn');
        } else {
          prompts.push({ name, content, isActive: true, category });
        }

        chrome.storage.local.set({ prompts }, () => {
          renderPrompts(prompts);
          resetForm();
        });
      });
    }
  });

  // Render Prompts
  function renderPrompts(prompts) {
    promptList.innerHTML = '';
    prompts.forEach((prompt, index) => {
      const div = document.createElement('div');
      div.className = `prompt-item ${prompt.isActive ? '' : 'inactive'}`;
      div.setAttribute('draggable', 'true');
      div.dataset.index = index;

      // Badge Color
      const badgeColor = prompt.category === 'post' ? '#70b5f9' : '#e0e0e0';
      const badgeText = prompt.category === 'post' ? '📝 Post' : '💬 Reply';
      const badgeTextColor = prompt.category === 'post' ? '#004182' : '#666';

      div.innerHTML = `
        <div class="prompt-header">
          <div style="display:flex; align-items:center;">
            <div class="drag-handle" style="cursor: grab; margin-right: 10px; color: #ccc;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
            </div>
            <div>
              <span class="prompt-name">${prompt.name}</span>
              <span style="display:inline-block; font-size:10px; padding:2px 6px; border-radius:10px; background-color:${badgeColor}; color:${badgeTextColor}; margin-left:8px; vertical-align:middle;">${badgeText}</span>
            </div>
          </div>
          <div class="prompt-actions">
             <label class="switch" title="Toggle Active Status">
              <input type="checkbox" class="toggle-active" data-index="${index}" ${prompt.isActive ? 'checked' : ''}>
              <span class="slider round"></span>
            </label>
            <button class="edit-btn" data-index="${index}" title="Edit Prompt">✏️</button>
            <button class="delete-btn" data-index="${index}" title="Delete Prompt">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </div>
        <div class="prompt-content">${prompt.content}</div>
      `;
      
      // Drag Events
      div.addEventListener('dragstart', handleDragStart);
      div.addEventListener('dragover', handleDragOver);
      div.addEventListener('dragenter', handleDragEnter);
      div.addEventListener('dragleave', handleDragLeave);
      div.addEventListener('drop', handleDrop);
      div.addEventListener('dragend', handleDragEnd);

      promptList.appendChild(div);
    });

    // Add Listeners
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = e.currentTarget.dataset.index;
        if(confirm('Are you sure you want to delete this prompt?')) {
          chrome.storage.local.get(['prompts'], (result) => {
            const prompts = result.prompts;
            prompts.splice(index, 1);
            chrome.storage.local.set({ prompts }, () => {
              renderPrompts(prompts);
              if (editingIndex === parseInt(index)) resetForm();
            });
          });
        }
      });
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = e.currentTarget.dataset.index;
        chrome.storage.local.get(['prompts'], (result) => {
          const prompt = result.prompts[index];
          newPromptName.value = prompt.name;
          newPromptContent.value = prompt.content;
          newPromptCategory.value = prompt.category || 'comment';
          editingIndex = parseInt(index);
          addPromptBtn.textContent = 'Update Prompt';
          addPromptBtn.classList.remove('secondary-btn');
          addPromptBtn.classList.add('primary-btn');
          newPromptName.focus();
          window.scrollTo(0, 0);
        });
      });
    });

    document.querySelectorAll('.toggle-active').forEach(toggle => {
      toggle.addEventListener('change', (e) => {
        const index = e.target.dataset.index;
        const isActive = e.target.checked;
        chrome.storage.local.get(['prompts'], (result) => {
          const prompts = (result.prompts || []).map(p => ({ ...p, isActive: p.isActive !== undefined ? p.isActive : true }));
          prompts[index].isActive = isActive;
          chrome.storage.local.set({ prompts }, () => {
             renderPrompts(prompts);
          });
        });
      });
    });
  }

  // Drag and Drop State
  let dragSrcEl = null;

  // Drag & Drop Handlers
  function handleDragStart(e) {
    dragSrcEl = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
    this.classList.add('dragging');
  }

  function handleDragOver(e) {
    if (e.preventDefault) e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    return false;
  }

  function handleDragEnter(e) {
    this.classList.add('over');
  }

  function handleDragLeave(e) {
    this.classList.remove('over');
  }

  function handleDrop(e) {
    if (e.stopPropagation) e.stopPropagation();

    if (dragSrcEl !== this) {
      const srcIndex = parseInt(dragSrcEl.dataset.index);
      const targetIndex = parseInt(this.dataset.index);

      chrome.storage.local.get(['prompts'], (result) => {
        const prompts = result.prompts;
        // Move item
        const [movedItem] = prompts.splice(srcIndex, 1);
        prompts.splice(targetIndex, 0, movedItem);
        
        chrome.storage.local.set({ prompts }, () => {
          renderPrompts(prompts);
        });
      });
    }
    return false;
  }

  function handleDragEnd(e) {
    this.classList.remove('dragging');
    document.querySelectorAll('.prompt-item').forEach(item => {
      item.classList.remove('over');
    });
  }

  function resetForm() {
      newPromptName.value = '';
      newPromptContent.value = '';
      newPromptCategory.value = 'comment';
      editingIndex = -1;
      addPromptBtn.textContent = 'Save Prompt';
      addPromptBtn.classList.remove('primary-btn');
      addPromptBtn.classList.add('secondary-btn');
      aiPromptDescription.value = ''; 
      aiGenStatus.textContent = '';
  }
});
