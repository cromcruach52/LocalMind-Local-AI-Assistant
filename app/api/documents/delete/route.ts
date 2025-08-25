import { type NextRequest, NextResponse } from "next/server"
import { vectorDB } from "@/lib/vector-db"

export async function DELETE(request: NextRequest) {
  try {
    const { filename } = await request.json()

    if (!filename) {
      return NextResponse.json({ error: "Filename is required" }, { status: 400 })
    }

    // Remove file from vector database
    vectorDB.removeFile(filename)

    return NextResponse.json({
      message: `File ${filename} deleted successfully`,
      stats: {
        totalFiles: vectorDB.getFileCount(),
        totalChunks: vectorDB.getChunkCount(),
      },
    })
  } catch (error) {
    console.error("Document delete error:", error)
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 })
  }
}
