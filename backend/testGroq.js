import Groq from 'groq-sdk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '.env') });

async function testGroq() {
  console.log('='.repeat(50));
  console.log('🧪 Testing Groq API...');
  console.log('Key:', process.env.GROQ_API_KEY?.substring(0, 20) + '...');
  console.log('='.repeat(50));

  try {
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    // Test streaming
    console.log('\n📡 Testing Streaming...\n');
    process.stdout.write('Response: ');

    const stream = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: 'Say hello and introduce yourself briefly' }],
      stream: true,
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || '';
      process.stdout.write(text);
    }

    console.log('\n\n✅ Groq Streaming Works Perfectly!');
    console.log('🚀 You can now use the chatbot!');

  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testGroq();