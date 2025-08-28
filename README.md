# 🤖 LocalMind - Local AI Assistant
A ChatGPT-like web interface running completely local using Ollama and React/Next.js.

## 🎯 Features
- Full-stack React app with file upload and "chat with files" functionality
- **Completely Local**: No API costs, runs on local hardware
- **Multiple Models**: Switch between any Ollama-compatible language models (hardware dependent)
- **File Upload**: Chat with PDFs, documents, and code files
- **Vector Search**: Semantic search through uploaded documents
- **Web Search**: Real-time web search integration via SerpaAPI
- **Persistent Storage**: MongoDB for data storage
- **Modern UI**: Dark theme, responsive design, real-time chat

## 🚀 Quick Start

### 1. Install Ollama
```bash
# Visit https://ollama.ai and install for your OS
ollama --version  # Verify installation
```

### 2. Install AI Models
```bash
# Start Ollama service
ollama serve

# Pull any language model (hardware dependent)
ollama pull model-name
# Example: ollama pull llama2, ollama pull mistral, etc.
```

### 3. Setup MongoDB
```bash
# Install MongoDB Community Edition
# Visit https://www.mongodb.com/try/download/community

# Start MongoDB service
mongod
```

### 4. Setup Environment Variables
Create a `.env.local` file:
```env
# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/localmind

# SerpaAPI Configuration
SERPA_API_KEY=your_serpa_api_key_here

# Ollama Configuration (optional)
OLLAMA_API_URL=http://localhost:11434
```

### 5. Setup React Project
```bash
# Install Node.js dependencies
npm install

# Run setup verification
npm run setup

# Start development server
npm run dev
```

### 6. Access the App
Open http://localhost:3000 in your browser

## 🏗️ Tech Stack
- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, Node.js
- **Database**: MongoDB
- **AI**: Ollama (local models)
- **Web Search**: SerpaAPI
- **File Processing**: pdf-parse, mammoth, marked
- **UI Components**: shadcn/ui, Radix UI

## 🛠️ Development Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run setup        # Verify system setup
npm run check-ollama # Check Ollama connection
```

## 📝 Project Name
LocalMind - Local AI Assistant
