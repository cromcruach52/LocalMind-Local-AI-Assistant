# 🤖 Local AI Assistant

A ChatGPT-like interface running completely local on your GTX 1080 using Ollama and React/Next.js.

## 🎯 Features

- Full-stack React app with file upload and "chat with files" functionality
- **Completely Local**: No API costs, tested on GTX 1080 PC 
- **Multiple Models**: Switch between Mistral, Code Llama, DeepSeek, etc.
- **File Upload**: Chat with PDFs, documents, and code files
- **Vector Search**: Semantic search through uploaded documents
- **Modern UI**: Dark theme, responsive design, real-time chat

## 🚀 Quick Start

### 1. Install Ollama
\`\`\`bash
# Visit https://ollama.ai and install for your OS
ollama --version  # Verify installation
\`\`\`

### 2. Install Required Models
\`\`\`bash
# Start Ollama service
ollama serve

Current tested models:

```bash
# General-purpose reasoning
ollama pull mistral:7b

# LLaMA2 base model
ollama pull llama2:7b

# Embeddings for search
ollama pull nomic-embed-text
```
\`\`\`

### 3. Setup React Project
\`\`\`bash
# Install Node.js dependencies
npm install

# Run setup verification
npm run setup

# Start development server
npm run dev
\`\`\`

### 4. Access the App
Open http://localhost:3000 in your browser


## 🏗️ Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, Node.js
- **AI**: Ollama (local models)
- **Vector DB**: In-memory with persistence
- **File Processing**: pdf-parse, mammoth, marked
- **UI Components**: shadcn/ui, Radix UI

## 🗃️ Data Storage

\`\`\`
./data/
├── documents/     # Original uploaded files
├── embeddings/    # Vector embeddings
└── chunks/        # Text chunks for search
\`\`\`

## 🛠️ Development Scripts

\`\`\`bash
npm run dev          # Start development server
npm run build        # Build for production
npm run setup        # Verify system setup
npm run check-ollama # Check Ollama connection
\`\`\`


"# LocalMind---Local-AI-Assistant" 
