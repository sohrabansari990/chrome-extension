const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = 3000;

// Gemini API configuration
const API_KEY = 'AIzaSyA-D9sVybsO-g8pSRKTNEgTDHaLknEzCgU';
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Assistant Backend is running' });
});

// AI question endpoint
app.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question || typeof question !== 'string') {
      return res.status(400).send('Question is required');
    }

    console.log(`[${new Date().toISOString()}] Question received: ${question.substring(0, 100)}...`);

    const result = await model.generateContent(question);
    const response = result.response;
    const text = response.text();

    console.log(`[${new Date().toISOString()}] Response generated successfully`);
    
    res.send(text);
    // console.log("here is the response from the ai:",text)
  } catch (error) {
    console.error('Error generating response:', error);
    res.status(500).send(`Error: ${error.message}`);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 AI Assistant Backend running at http://localhost:${PORT}`);
  console.log(`📡 API endpoint: POST http://localhost:${PORT}/ask`);
  console.log(`💚 Health check: GET http://localhost:${PORT}/health\n`);
});
