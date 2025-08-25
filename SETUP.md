# AI Agent Local Setup Guide

## Prerequisites

### 1. Install Ollama
Download and install Ollama from [https://ollama.ai](https://ollama.ai)

**Windows:**
\`\`\`bash
# Download the installer from ollama.ai and run it
# Or use winget:
winget install Ollama.Ollama
\`\`\`

**macOS:**
\`\`\`bash
# Download from ollama.ai or use Homebrew:
brew install ollama
\`\`\`

**Linux:**
\`\`\`bash
curl -fsSL https://ollama.ai/install.sh | sh
\`\`\`

### 2. Install Node.js
Download Node.js 18+ from [https://nodejs.org](https://nodejs.org)

## Setup Steps

### 1. Start Ollama Service
\`\`\`bash
# Start the Ollama service (keep this terminal open)
ollama serve
\`\`\`

### 2. Install AI Models
Open a new terminal and install the recommended models:

\`\`\`bash
# Install Mistral 7B (recommended for general chat)
ollama pull mistral:7b

# Install Code Llama (recommended for coding tasks)
ollama pull codellama:7b

# Install embedding model (required for file uploads)
ollama pull nomic-embed-text

# Optional: Install other models
ollama pull llama2:7b
ollama pull phi:2.7b
\`\`\`

### 3. Install Project Dependencies
\`\`\`bash
# Install Node.js dependencies
npm install

# Or if you prefer yarn:
yarn install
\`\`\`

### 4. Start the Development Server
\`\`\`bash
# Start the Next.js development server
npm run dev

# Or with yarn:
yarn dev
\`\`\`

### 5. Open the Application
Open your browser and go to [http://localhost:3000](http://localhost:3000)

## Verification

### Test Ollama Connection
You can test if Ollama is working by running:
\`\`\`bash
# Test basic functionality
ollama list

# Test a simple chat
ollama run mistral:7b "Hello, how are you?"
\`\`\`

### Check Application Status
- The status indicator in the top-right should show "Connected" (green)
- You should see your installed models in the model selector dropdown
- File upload should work for PDF, TXT, and Markdown files

## Troubleshooting

### Ollama Not Starting
- **Windows**: Check if the Ollama service is running in Task Manager
- **macOS/Linux**: Try `sudo ollama serve` if you get permission errors
- Make sure port 11434 is not blocked by firewall

### Models Not Loading
\`\`\`bash
# Check if models are installed
ollama list

# Re-pull a model if needed
ollama pull mistral:7b
\`\`\`

### File Upload Issues
- Make sure `nomic-embed-text` model is installed for embeddings
- Check browser console for any JavaScript errors
- Supported file types: PDF, TXT, MD (max 10MB each)

### Performance Tips for GTX 1080
- Use 7B models for best performance (mistral:7b, codellama:7b)
- Avoid larger models like 13B or 70B variants
- Close other GPU-intensive applications while using the AI agent

## Usage

1. **Basic Chat**: Type messages and get AI responses
2. **Model Switching**: Use the dropdown to switch between installed models
3. **File Upload**: Drag & drop files or click the upload button
4. **Chat with Files**: After uploading, ask questions about your documents
5. **Document Management**: View and delete uploaded files in the sidebar

## Next Steps

- Experiment with different models for different tasks
- Upload your documents and try the "chat with files" feature
- Customize the system prompts in the code if needed
- Consider adding more specialized models for specific use cases
\`\`\`

```json file="" isHidden
