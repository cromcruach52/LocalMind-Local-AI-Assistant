import { type NextRequest, NextResponse } from "next/server"
import { documentProcessor } from "@/lib/document-processor"
import { embeddingService } from "@/lib/embeddings"
import { vectorDB } from "@/lib/vector-db"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll("files") as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    const results = []

    for (const file of files) {
      try {
        // Process the document
        const processedDoc = await documentProcessor.processFile(file)

        // Generate embeddings and chunks
        const chunks = await embeddingService.processDocument(
          processedDoc.content,
          processedDoc.metadata.filename,
          processedDoc.metadata.fileType,
        )

        // Store in vector database
        await vectorDB.addChunks(chunks)

        results.push({
          filename: processedDoc.metadata.filename,
          status: "success",
          chunks: chunks.length,
          wordCount: processedDoc.metadata.wordCount,
          size: processedDoc.metadata.size,
        })
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
        results.push({
          filename: file.name,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        })
      }
    }

    return NextResponse.json({
      message: "Files processed",
      results,
      totalFiles: await vectorDB.getFileCount(),
      totalChunks: await vectorDB.getChunkCount(),
    })
  } catch (error) {
    console.error("Document upload error:", error)
    return NextResponse.json({ error: "Failed to process documents" }, { status: 500 })
  }
}
