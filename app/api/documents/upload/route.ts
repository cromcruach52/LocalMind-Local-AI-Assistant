import { type NextRequest, NextResponse } from "next/server"
import { documentProcessor } from "@/lib/document-processor"
import { embeddingService } from "@/lib/embeddings"
import { getMongoVectorDB } from "@/lib/vector-db"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll("files") as File[]
    const conversationId = formData.get("conversationId") as string

    if (!files || files.length === 0 || !conversationId) {
      return NextResponse.json(
        { error: "Files and conversationId are required" },
        { status: 400 },
      )
    }

    const db = getMongoVectorDB(conversationId)
    await db.connect()

    const fileList = []

    for (const file of files) {
      try {
        // ✅ Convert Web File → Buffer
        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        const processedDoc = await documentProcessor.processFile({
          name: file.name,
          type: file.type,
          size: file.size,
          buffer,
        })

        const chunks = await embeddingService.processDocument(
          processedDoc.content,
          processedDoc.metadata.filename,
          processedDoc.metadata.fileType,
        )

        await db.addChunks(chunks)

        fileList.push({
          filename: processedDoc.metadata.filename,
          chunks: chunks.length,
          totalSize: processedDoc.metadata.size,
          uploadedAt: new Date().toISOString(),
          fileType: processedDoc.metadata.fileType,
        })
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
        fileList.push({
          filename: file.name,
          error: error instanceof Error ? error.message : "Unknown error",
          chunks: 0,
          totalSize: 0,
          uploadedAt: new Date().toISOString(),
          fileType: "unknown",
        })
      }
    }

    // ✅ Return the same structure as /list so the frontend can use it directly
    return NextResponse.json({
      files: fileList,
      stats: {
        totalFiles: await db.getFileCount(),
        totalChunks: await db.getChunkCount(),
      },
    })
  } catch (error) {
    console.error("Document upload error:", error)
    return NextResponse.json(
      { error: "Failed to process documents" },
      { status: 500 },
    )
  }
}
