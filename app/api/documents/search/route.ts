import { type NextRequest, NextResponse } from "next/server"
import { embeddingService } from "@/lib/embeddings"
import { vectorDB } from "@/lib/vector-db"

export async function POST(request: NextRequest) {
  try {
    const { query, files, limit = 5, minSimilarity = 0.1 } = await request.json()

    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Query is required" }, { status: 400 })
    }

    // Generate embedding for the query
    const queryEmbedding = await embeddingService.generateEmbedding(query)

    // Search in vector database
    const searchResults =
      files && files.length > 0
        ? vectorDB.searchByFiles(queryEmbedding, files, limit, minSimilarity)
        : vectorDB.search(queryEmbedding, limit, minSimilarity)

    // Format results
    const results = searchResults.map((result) => ({
      content: result.chunk.content,
      similarity: result.similarity,
      metadata: {
        filename: result.chunk.metadata.filename,
        fileType: result.chunk.metadata.fileType,
        chunkIndex: result.chunk.metadata.chunkIndex,
        totalChunks: result.chunk.metadata.totalChunks,
      },
    }))

    return NextResponse.json({
      query,
      results,
      totalResults: results.length,
      searchStats: {
        totalFiles: vectorDB.getFileCount(),
        totalChunks: vectorDB.getChunkCount(),
      },
    })
  } catch (error) {
    console.error("Document search error:", error)
    return NextResponse.json({ error: "Failed to search documents" }, { status: 500 })
  }
}
