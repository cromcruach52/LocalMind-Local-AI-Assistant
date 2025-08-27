import { type NextRequest, NextResponse } from "next/server"
import { embeddingService } from "@/lib/embeddings"
import { getMongoVectorDB } from "@/lib/vector-db"

export async function POST(request: NextRequest) {
  try {
    const { query, files, limit = 5, minSimilarity = 0.1, conversationId } = await request.json()

    if (!query || typeof query !== "string" || !conversationId) {
      return NextResponse.json({ error: "Query and conversationId are required" }, { status: 400 })
    }

    const db = getMongoVectorDB(conversationId)
    await db.connect()

    const queryEmbedding = await embeddingService.generateEmbedding(query)

    const searchResults =
      files && files.length > 0
        ? await db.searchByFiles(queryEmbedding, files, limit, minSimilarity)
        : await db.search(queryEmbedding, limit, minSimilarity)

    const results = searchResults.map((result) => ({
      content: result.chunk.content,
      similarity: result.similarity,
      metadata: result.chunk.metadata,
    }))

    return NextResponse.json({
      query,
      results,
      totalResults: results.length,
      searchStats: {
        totalFiles: await db.getFileCount(),
        totalChunks: await db.getChunkCount(),
      },
    })
  } catch (error) {
    console.error("Document search error:", error)
    return NextResponse.json({ error: "Failed to search documents" }, { status: 500 })
  }
}
