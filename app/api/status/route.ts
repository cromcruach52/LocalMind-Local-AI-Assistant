import { NextResponse } from "next/server"
import { ollama } from "@/lib/ollama"

export async function GET() {
  try {
    const isAvailable = await ollama.isAvailable()

    if (isAvailable) {
      const models = await ollama.getModels()

      return NextResponse.json({
        status: "connected",
        message: "Ollama is running and available",
        modelCount: models.length,
        models: models.map((m) => m.name),
      })
    } else {
      return NextResponse.json({
        status: "disconnected",
        message: 'Ollama is not running. Please start it with "ollama serve"',
        modelCount: 0,
        models: [],
      })
    }
  } catch (error) {
    console.error("Status check error:", error)

    return NextResponse.json({
      status: "error",
      message: "Failed to check Ollama status",
      error: error instanceof Error ? error.message : "Unknown error",
      modelCount: 0,
      models: [],
    })
  }
}
