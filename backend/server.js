const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const config = require('./config');

const app = express();

// Allow requests from any origin (you can restrict this to your frontend domain later)
app.use(cors());

// Gemini API configuration (loaded from .env via config.js)
const genAI = new GoogleGenerativeAI(config.apiKey);
const model = genAI.getGenerativeModel({ model: config.model });

// Middleware
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'the sever is working' });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Assistant Backend is running' });
});

// AI question endpoint
app.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'Question is required' });
    }

    console.log(`[${new Date().toISOString()}] Question received: ${question.substring(0, 100)}...`);

    const result = await model.generateContent(question);
    const response = result.response;
    const text = response.text();

    console.log(`[${new Date().toISOString()}] Response generated successfully`);
    
    res.json({ answer: text });
    // console.log("here is the response from the ai:",text)
  } catch (error) {
    console.error('Error generating response:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export for Vercel serverless
module.exports = app;

// Start server (only for local development)
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`\n🚀 AI Assistant Backend running at http://localhost:${config.port}`);
    console.log(`📡 API endpoint: POST http://localhost:${config.port}/ask`);
    console.log(`💚 Health check: GET http://localhost:${config.port}/health\n`);
  });
}
