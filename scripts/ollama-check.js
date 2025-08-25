#!/usr/bin/env node

const { execSync } = require("child_process")

console.log("🦙 Ollama Quick Check\n")

async function checkOllama() {
  try {
    // Check if Ollama is running
    const response = await fetch("http://localhost:11434/api/tags")
    const data = await response.json()

    console.log("✅ Ollama is running")
    console.log(`📊 Models installed: ${data.models?.length || 0}`)

    if (data.models?.length > 0) {
      console.log("\n📋 Available models:")
      data.models.forEach((model) => {
        const size = model.size ? `(${(model.size / 1024 / 1024 / 1024).toFixed(1)}GB)` : ""
        console.log(`   - ${model.name} ${size}`)
      })
    } else {
      console.log("\n⚠️  No models installed. Install with:")
      console.log("   ollama pull mistral:7b")
      console.log("   ollama pull nomic-embed-text")
    }

    // Test a simple generation
    console.log("\n🧪 Testing model response...")
    const testResponse = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral:7b",
        prompt: "Say hello in one word.",
        stream: false,
      }),
    })

    if (testResponse.ok) {
      const testData = await testResponse.json()
      console.log(`✅ Model test successful: "${testData.response?.trim()}"`)
    } else {
      console.log("❌ Model test failed")
    }
  } catch (error) {
    console.log("❌ Ollama not accessible at http://localhost:11434")
    console.log("   Make sure to run: ollama serve")
  }
}

checkOllama()
