chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateText') {
    handleGeneration(request)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
});

async function handleGeneration(request) {
  const { context, prompt, settings } = request;
  const { provider, apiKey, baseUrl, model } = settings;

  const systemPrompt = prompt.content;
  const userMessage = `Context: ${context}\n\nTask: Write a response based on the above context.`;

  if (provider === 'openai') {
    return await callOpenAI(apiKey, model, systemPrompt, userMessage);
  } else if (provider === 'gemini') {
    return await callGemini(apiKey, model, systemPrompt, userMessage);
  } else if (provider === 'ollama') {
    return await callOllama(baseUrl, model, systemPrompt, userMessage);
  } else {
    throw new Error('Unknown provider');
  }
}

async function callOpenAI(apiKey, model, systemPrompt, userMessage) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ]
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'OpenAI API Error');
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function callGemini(apiKey, model, systemPrompt, userMessage) {
  // Gemini API structure is slightly different. 
  // Note: System instructions are supported in newer models, but for simplicity we'll prepend to user message if needed or use the correct endpoint.
  // Using v1beta generateContent
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: `${systemPrompt}\n\n${userMessage}` }]
      }]
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Gemini API Error');
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

async function callOllama(baseUrl, model, systemPrompt, userMessage) {
  const response = await fetch(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: model,
      prompt: `${systemPrompt}\n\n${userMessage}`,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error('Ollama API Error');
  }

  const data = await response.json();
  return data.response.trim();
}
