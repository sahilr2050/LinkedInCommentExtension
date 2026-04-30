// content.js

// --- Configuration & State ---
let settings = null;
let prompts = [];

// Load settings and prompts on start
function loadConfiguration() {
  chrome.storage.local.get(['settings', 'prompts'], (result) => {
    settings = result.settings;
    prompts = result.prompts || [];
  });
}

// Listen for storage changes to update state dynamically
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local') {
    if (changes.settings) settings = changes.settings.newValue;
    if (changes.prompts) prompts = changes.prompts.newValue;
  }
});

loadConfiguration();

// --- DOM Observer ---
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.addedNodes.length) {
      handlePostModal();
      handleCommentInputs();
    }
  });
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

// --- Handlers ---

function handlePostModal() {
  // Selector for the "Start a post" modal
  // Updated to support new Tiptap editor as well
  const postEditor = document.querySelector('.share-creation-state__text-editor .ql-editor, .share-creation-state__text-editor .tiptap');
  
  if (postEditor && !postEditor.parentElement.querySelector('.lia-trigger-btn')) {
    const btn = createTriggerButton('✨ AI Draft');
    btn.onclick = (e) => showPromptDropdown(e, postEditor, 'post');
    
    const toolbar = document.querySelector('.share-creation-state__bottom-bar');
    if (toolbar) {
        toolbar.prepend(btn);
    } else {
        postEditor.parentElement.prepend(btn);
    }
  }
}

function handleCommentInputs() {
  // Support both old (.ql-editor) and new (.tiptap) LinkedIn editors
  const selectors = [
    '.ql-editor[role="textbox"]',
    '.tiptap[role="textbox"]',
    '.ProseMirror[role="textbox"]'
  ];
  
  const commentEditors = document.querySelectorAll(selectors.join(', '));
  
  commentEditors.forEach(editor => {
    // Check if we already injected the button nearby
    const existingBtn = editor.closest('.comments-comment-box')?.querySelector('.lia-trigger-btn') || 
                        editor.parentElement.querySelector('.lia-trigger-btn');
    
    if (!existingBtn) {
      const btn = createTriggerButton('Reply');
      btn.onclick = (e) => showPromptDropdown(e, editor, 'comment');
      
      // Identify the container and toolbar based on new Tiptap structure or old QL structure
      const tiptapWrapper = editor.closest('[data-testid="ui-core-tiptap-text-editor-wrapper"]');
      const container = tiptapWrapper ? tiptapWrapper.parentElement : editor.parentElement;
      
      // The toolbar in the new Tiptap structure is often a sibling of the container
      const toolbar = container.nextElementSibling?.querySelector('button[aria-label*="Emoji"]') ? container.nextElementSibling :
                      container.querySelector('.comments-comment-box__tools, .comments-comment-box__detour-container');

      if (toolbar) {
          toolbar.prepend(btn);
          btn.style.marginRight = '8px';
          btn.style.verticalAlign = 'middle';
      } else {
          // Fallback: Append after the editor
          editor.parentElement.appendChild(btn);
          btn.style.marginTop = '8px';
      }
      console.log('LinkedIn AI: Injected Reply button');
    }
  });
}

// --- UI Components ---

function createTriggerButton(text) {
  const btn = document.createElement('button');
  btn.className = 'lia-trigger-btn';
  btn.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:5px; vertical-align:middle;">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
    ${text.replace('✨ ', '')}
  `;
  btn.type = 'button'; 
  return btn;
}

function showPromptDropdown(event, targetInput, type) {
  removeDropdown();
  event.stopPropagation(); 

  const dropdown = document.createElement('div');
  dropdown.className = 'lia-dropdown';
  
  const rect = event.target.getBoundingClientRect();
  dropdown.style.top = `${rect.bottom + window.scrollY + 5}px`;
  dropdown.style.left = `${rect.left + window.scrollX}px`;

  if (!settings || (!settings.apiKey && settings.provider !== 'ollama')) {
    const item = document.createElement('div');
    item.className = 'lia-dropdown-item';
    item.textContent = '⚠️ Please configure settings';
    item.style.color = 'red';
    item.onclick = () => { removeDropdown(); };
    dropdown.appendChild(item);
  } else {
    const activePrompts = prompts.filter(p => {
        const isActive = p.isActive !== false;
        const categoryMatch = (p.category || 'comment') === type;
        return isActive && categoryMatch;
    });

    if (activePrompts.length === 0) {
      const item = document.createElement('div');
      item.className = 'lia-dropdown-item';
      item.textContent = `No active '${type}' prompts.`;
      dropdown.appendChild(item);
    } else {
      activePrompts.forEach(prompt => {
        const item = document.createElement('div');
        item.className = 'lia-dropdown-item';
        item.textContent = prompt.name;
        item.onclick = () => generateText(prompt, targetInput, type);
        dropdown.appendChild(item);
      });
    }
  }

  document.body.appendChild(dropdown);
  setTimeout(() => {
      document.addEventListener('click', closeDropdownOutside);
  }, 100);
}

function removeDropdown() {
  const existing = document.querySelector('.lia-dropdown');
  if (existing) existing.remove();
}

function closeDropdownOutside(e) {
  if (!e.target.closest('.lia-dropdown') && !e.target.closest('.lia-trigger-btn')) {
    removeDropdown();
    document.removeEventListener('click', closeDropdownOutside);
  }
}

// --- Logic ---

async function generateText(prompt, targetInput, type) {
  removeDropdown();
  
  targetInput.classList.add('lia-loading');
  
  let context = '';
  if (type === 'comment') {
    // Try to find the post content
    const postContainer = targetInput.closest('.feed-shared-update-v2') || targetInput.closest('[role="listitem"]');
    if (postContainer) {
      // New structure uses different classes for text content
      const textEl = postContainer.querySelector('.update-components-text, [data-testid="expandable-text-box"]');
      if (textEl) context = textEl.innerText;
    }
  } else if (type === 'post') {
      context = targetInput.innerText || "Write a professional LinkedIn post.";
  }

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'generateText',
      context: context,
      prompt: prompt,
      settings: settings
    });

    if (response.success) {
      targetInput.focus();
      // For Tiptap, we might need a more direct way if insertText fails, 
      // but execCommand is usually still supported for basic text injection.
      document.execCommand('insertText', false, response.data);
    } else {
      alert(`Error: ${response.error}`);
    }
  } catch (err) {
    console.error(err);
    alert('Failed to generate text.');
  } finally {
    targetInput.classList.remove('lia-loading');
  }
}
