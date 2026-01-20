/**
 * Configuration module for the AI Assistant Backend
 * Loads environment variables from .env file
 */

require('dotenv').config();

const config = {
  // Google Gemini API Key
  apiKey: process.env.API_KEY,
  
  // Server port (defaults to 3000)
  port: parseInt(process.env.PORT, 10) || 3000,
  
  // Gemini model to use
  model: 'gemini-2.5-flash',
};

// Validate required configuration
if (!config.apiKey) {
  console.error('❌ ERROR: API_KEY is required in .env file');
  console.error('📝 Create a .env file based on .env.example');
  process.exit(1);
}

module.exports = config;
