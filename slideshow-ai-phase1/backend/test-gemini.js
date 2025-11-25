require('dotenv').config();

async function test() {
  try {
    const fetch = (await import('node-fetch')).default;
    
    const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + process.env.GEMINI_API_KEY;
    console.log('Fetching available models...\n');
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.models) {
      console.log('✅ Available models:');
      data.models.forEach(m => {
        console.log(`  - ${m.name}`);
        if (m.supportedGenerationMethods) {
          console.log(`    Methods: ${m.supportedGenerationMethods.join(', ')}`);
        }
      });
    } else {
      console.log('❌ Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error('❌ ERROR:', error.message);
  }
}

test();
