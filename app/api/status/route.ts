import { NextResponse } from "next/server"
import { ollama } from "@/lib/ollama"
import { getMongoVectorDB } from "@/lib/vector-db"

export async function GET() {
  try {
    const isAvailable = await ollama.isAvailable()
    let models: any[] = []

    if (isAvailable) {
      models = await ollama.getModels()
    }

    // 🔹 MongoDB check
    let mongoStatus = "disconnected"
    try {
      const db = getMongoVectorDB("status-check")
      await db.connect()
      mongoStatus = "connected"
    } catch (err) {
      console.error("MongoDB connection failed:", err)
      mongoStatus = "error"
    }

    return NextResponse.json({
      status: isAvailable ? "connected" : "disconnected",
      message: isAvailable
        ? "Ollama is running and available"
        : 'Ollama is not running. Please start it with "ollama serve"',
      modelCount: models.length,
      models: models.map((m) => m.name),
      mongo: mongoStatus, // ✅ NEW FIELD
    })
  } catch (error) {
    console.error("Status check error:", error)

    return NextResponse.json({
      status: "error",
      message: "Failed to check Ollama status",
      error: error instanceof Error ? error.message : "Unknown error",
      modelCount: 0,
      models: [],
      mongo: "error", // ✅ fallback
    })
  }
}
