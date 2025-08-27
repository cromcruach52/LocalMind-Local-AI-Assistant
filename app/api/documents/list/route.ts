import { NextResponse } from "next/server"
import { getMongoVectorDB } from "@/lib/vector-db"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const conversationId = searchParams.get("conversationId")

    if (!conversationId) {
      return NextResponse.json({ error: "conversationId is required" }, { status: 400 })
    }

    const db = getMongoVectorDB(conversationId)
    await db.connect()

    const stats = await db.getStats()
    const files = await db.getAllFiles()

    const fileList = await Promise.all(
      (files || []).map(async (filename) => {
        const fileStats = stats.fileStats?.[filename] || {}
        const chunks = await db.getFileChunks(filename)

        return {
          filename,
          chunks: fileStats.chunks || 0,
          totalSize: fileStats.totalSize || 0,
          uploadedAt: chunks[0]?.metadata?.timestamp || new Date().toISOString(),
          fileType: chunks[0]?.metadata?.fileType || "unknown",
        }
      }),
    )

    return NextResponse.json({
      files: fileList,
      stats: {
        totalFiles: stats.totalFiles || 0,
        totalChunks: stats.totalChunks || 0,
      },
    })
  } catch (error) {
    console.error("Document list error:", error)
    return NextResponse.json(
      { files: [], stats: { totalFiles: 0, totalChunks: 0 }, error: "Failed to list documents" },
      { status: 500 },
    )
  }
}
