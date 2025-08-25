#!/usr/bin/env node

const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")

console.log("🤖 AI Agent Setup Checker\n")

// Check Node.js version
console.log("📦 Checking Node.js version...")
const nodeVersion = process.version
const majorVersion = Number.parseInt(nodeVersion.slice(1).split(".")[0])
if (majorVersion >= 18) {
  console.log(`✅ Node.js ${nodeVersion} (compatible)`)
} else {
  console.log(`❌ Node.js ${nodeVersion} (requires 18+)`)
  process.exit(1)
}

// Check if Ollama is installed
console.log("\n🦙 Checking Ollama installation...")
try {
  const ollamaVersion = execSync("ollama --version", { encoding: "utf8", stdio: "pipe" })
  console.log(`✅ Ollama installed: ${ollamaVersion.trim()}`)
} catch (error) {
  console.log("❌ Ollama not found. Please install from https://ollama.ai")
  console.log("   After installation, run: ollama serve")
  process.exit(1)
}

// Check if Ollama service is running
console.log("\n🔄 Checking Ollama service...")
try {
  const response = execSync("curl -s http://localhost:11434/api/tags", { encoding: "utf8", stdio: "pipe" })
  const models = JSON.parse(response)
  console.log(`✅ Ollama service running with ${models.models?.length || 0} models`)

  if (models.models?.length > 0) {
    console.log("📋 Installed models:")
    models.models.forEach((model) => {
      console.log(`   - ${model.name}`)
    })
  }
} catch (error) {
  console.log("❌ Ollama service not running. Please run: ollama serve")
  console.log("   Then install models: ollama pull mistral:7b")
}

// Check required models
console.log("\n🧠 Checking required models...")
const requiredModels = ["mistral:7b", "nomic-embed-text"]
try {
  const response = execSync("curl -s http://localhost:11434/api/tags", { encoding: "utf8", stdio: "pipe" })
  const models = JSON.parse(response)
  const installedModels = models.models?.map((m) => m.name) || []

  requiredModels.forEach((model) => {
    if (installedModels.some((installed) => installed.includes(model.split(":")[0]))) {
      console.log(`✅ ${model} (or variant) installed`)
    } else {
      console.log(`❌ ${model} missing. Run: ollama pull ${model}`)
    }
  })
} catch (error) {
  console.log("⚠️  Cannot check models (Ollama service not running)")
}

// Check project dependencies
console.log("\n📚 Checking project dependencies...")
const packageJsonPath = path.join(process.cwd(), "package.json")
if (fs.existsSync(packageJsonPath)) {
  const nodeModulesPath = path.join(process.cwd(), "node_modules")
  if (fs.existsSync(nodeModulesPath)) {
    console.log("✅ Dependencies installed")
  } else {
    console.log("❌ Dependencies not installed. Run: npm install")
  }
} else {
  console.log("❌ package.json not found")
}

console.log('\n🚀 Setup complete! Run "npm run dev" to start the application.')
