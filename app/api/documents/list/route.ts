import { NextResponse } from "next/server"
import { vectorDB } from "@/lib/vector-db"

export async function GET() {
  try {
    const stats = vectorDB.getStats()
    const files = vectorDB.getAllFiles()

    const fileList = (files || []).map((filename) => {
      const fileStats = stats.fileStats?.[filename] || {}
      const chunks = vectorDB.getFileChunks(filename) || []

      return {
        filename,
        chunks: fileStats.chunks || 0,
        totalSize: fileStats.totalSize || 0,
        uploadedAt: chunks[0]?.metadata?.timestamp || new Date().toISOString(),
        fileType: chunks[0]?.metadata?.fileType || "unknown",
      }
    })

    return NextResponse.json({
      files: fileList,
      stats: {
        totalFiles: stats?.totalFiles || 0,
        totalChunks: stats?.totalChunks || 0,
      },
    })
  } catch (error) {
    console.error("Document list error:", error)
    // Always return valid JSON so frontend never crashes
    return NextResponse.json(
      { files: [], stats: { totalFiles: 0, totalChunks: 0 }, error: "Failed to list documents" },
      { status: 500 },
    )
  }
}
