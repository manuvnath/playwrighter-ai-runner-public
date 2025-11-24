const https = require('https');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''

function listModels() {
  const options = {
    hostname: 'generativelanguage.googleapis.com',
    path: `/v1beta/models?key=${GEMINI_API_KEY}`,
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const req = https.request(options, (res) => {
    let data = '';

    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      try {
        const result = JSON.parse(data);
        console.log('Available models for generateContent:\n');
        
        if (result.models) {
          result.models
            .filter(model => model.supportedGenerationMethods?.includes('generateContent'))
            .forEach(model => {
              const modelName = model.name.replace('models/', '');
              console.log(`✓ ${modelName}`);
            });
        } else {
          console.log('Raw response:', data);
        }
      } catch (error) {
        console.error('Error parsing response:', error);
        console.log('Raw response:', data);
      }
    });
  });

  req.on('error', (error) => {
    console.error('Error:', error);
  });

  req.end();
}

listModels();