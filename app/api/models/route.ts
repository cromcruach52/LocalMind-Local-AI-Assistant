import { NextResponse } from "next/server"
import { ollama } from "@/lib/ollama"

export async function GET() {
  try {
    // Check if Ollama is available
    const isAvailable = await ollama.isAvailable()
    if (!isAvailable) {
      return NextResponse.json(
        {
          error: "Ollama is not running",
          models: [],
        },
        { status: 503 },
      )
    }

    // Get available models from Ollama
    const models = await ollama.getModels()

    // Transform models to our format
    const formattedModels = models.map((model) => ({
      id: model.name,
      name: model.name
        .split(":")[0]
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase()),
      description: getModelDescription(model.name),
      size: formatBytes(model.size),
      family: model.details?.family || "Unknown",
    }))

    return NextResponse.json(formattedModels)
  } catch (error) {
    console.error("Models API error:", error)

    // Fall back to your actual installed models
    const defaultModels = [
      {
        id: "nomic-embed-text:latest",
        name: "Nomic Embed Text",
        description: "Text embeddings for semantic search & retrieval",
        size: "274 MB",
        family: "nomic",
      },
      {
        id: "deepseek-r1:8b",
        name: "DeepSeek R1 8B",
        description: "Reasoning-focused LLM",
        size: "5.2 GB",
        family: "deepseek",
      },
      {
        id: "codellama:7b",
        name: "Code Llama 7B",
        description: "Code generation & programming tasks",
        size: "3.8 GB",
        family: "llama",
      },
      {
        id: "mistral:latest",
        name: "Mistral (Latest)",
        description: "Fast, efficient general-purpose model",
        size: "4.4 GB",
        family: "mistral",
      },
    ]

    return NextResponse.json(defaultModels)
  }
}

function getModelDescription(modelName: string): string {
  const name = modelName.toLowerCase()

  if (name.includes("mistral")) return "Fast, efficient general-purpose model"
  if (name.includes("codellama")) return "Code generation & programming tasks"
  if (name.includes("deepseek")) return "Reasoning-focused LLM"
  if (name.includes("nomic-embed")) return "Text embeddings for semantic search & retrieval"

  return "AI language model"
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return "Unknown"

  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}
