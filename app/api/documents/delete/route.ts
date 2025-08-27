import { type NextRequest, NextResponse } from "next/server"
import { getMongoVectorDB } from "@/lib/vector-db"

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filename = searchParams.get("filename")
    const conversationId = searchParams.get("conversationId")

    if (!filename || !conversationId) {
      return NextResponse.json(
        { error: "Filename and conversationId are required" },
        { status: 400 }
      )
    }

    const db = getMongoVectorDB(conversationId)
    await db.connect()

    await db.removeFile(filename)

    return NextResponse.json({
      message: `File ${filename} deleted successfully`,
      stats: {
        totalFiles: await db.getFileCount(),
        totalChunks: await db.getChunkCount(),
      },
    })
  } catch (error) {
    console.error("Document delete error:", error)
    return NextResponse.json({ error: "Failed to delete document" }, { status: 500 })
  }
}
