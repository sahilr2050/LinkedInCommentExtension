window.chrome = {
  storage: {
    local: {
      get: (keys, callback) => {
        console.log('Mock storage.get:', keys);
        callback({
          settings: { provider: 'openai', apiKey: 'test' },
          prompts: [
            { name: 'Test Prompt', content: 'Test Content', isActive: true, category: 'comment' }
          ]
        });
      },
      set: (data, callback) => {
        console.log('Mock storage.set:', data);
        if (callback) callback();
      }
    }
  },
  runtime: {
    sendMessage: (msg, callback) => {
      console.log('Mock sendMessage:', msg);
    }
  }
};
