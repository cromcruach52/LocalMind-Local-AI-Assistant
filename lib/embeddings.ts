import { ollama } from "./ollama"

export interface DocumentChunk {
  id: string
  content: string
  metadata: {
    filename: string
    fileType: string
    chunkIndex: number
    totalChunks: number
    timestamp: Date
  }
  embedding?: number[]
}

export interface EmbeddingModel {
  name: string
  dimensions: number
  description: string
}

export class EmbeddingService {
  private defaultModel = "nomic-embed-text"

  async getAvailableEmbeddingModels(): Promise<EmbeddingModel[]> {
    try {
      const models = await ollama.getModels()
      const embeddingModels = models
        .filter(
          (model) => model.name.includes("embed") || model.name.includes("embedding") || model.name.includes("nomic"),
        )
        .map((model) => ({
          name: model.name,
          dimensions: this.getModelDimensions(model.name),
          description: this.getModelDescription(model.name),
        }))

      // Add default models if none found
      if (embeddingModels.length === 0) {
        return [
          {
            name: "nomic-embed-text",
            dimensions: 768,
            description: "High-quality text embeddings",
          },
        ]
      }

      return embeddingModels
    } catch (error) {
      console.error("Error fetching embedding models:", error)
      return [
        {
          name: "nomic-embed-text",
          dimensions: 768,
          description: "High-quality text embeddings",
        },
      ]
    }
  }

  private getModelDimensions(modelName: string): number {
    if (modelName.includes("nomic")) return 768
    if (modelName.includes("all-minilm")) return 384
    if (modelName.includes("bge")) return 1024
    return 768 // default
  }

  private getModelDescription(modelName: string): string {
    if (modelName.includes("nomic")) return "High-quality text embeddings"
    if (modelName.includes("all-minilm")) return "Fast and lightweight embeddings"
    if (modelName.includes("bge")) return "High-performance multilingual embeddings"
    return "Text embedding model"
  }

  async generateEmbedding(text: string, model?: string): Promise<number[]> {
    try {
      const embeddingModel = model || this.defaultModel

      const response = await fetch("http://localhost:11434/api/embeddings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: embeddingModel,
          prompt: text,
        }),
      })

      if (!response.ok) {
        throw new Error(`Embedding API error: ${response.status}`)
      }

      const data = await response.json()
      return data.embedding || []
    } catch (error) {
      console.error("Error generating embedding:", error)
      throw new Error("Failed to generate embedding")
    }
  }

  async generateEmbeddings(texts: string[], model?: string): Promise<number[][]> {
    const embeddings: number[][] = []

    for (const text of texts) {
      try {
        const embedding = await this.generateEmbedding(text, model)
        embeddings.push(embedding)
      } catch (error) {
        console.error(`Error generating embedding for text: ${text.substring(0, 50)}...`, error)
        // Add empty embedding as placeholder
        embeddings.push([])
      }
    }

    return embeddings
  }

  chunkText(text: string, maxChunkSize = 1000, overlap = 200): string[] {
    if (text.length <= maxChunkSize) {
      return [text]
    }

    const chunks: string[] = []
    let start = 0

    while (start < text.length) {
      let end = start + maxChunkSize

      // Try to break at sentence boundaries
      if (end < text.length) {
        const sentenceEnd = text.lastIndexOf(".", end)
        const questionEnd = text.lastIndexOf("?", end)
        const exclamationEnd = text.lastIndexOf("!", end)

        const bestEnd = Math.max(sentenceEnd, questionEnd, exclamationEnd)
        if (bestEnd > start + maxChunkSize * 0.5) {
          end = bestEnd + 1
        }
      }

      chunks.push(text.slice(start, end).trim())
      start = end - overlap
    }

    return chunks.filter((chunk) => chunk.length > 0)
  }

  async processDocument(
    content: string,
    filename: string,
    fileType: string,
    embeddingModel?: string,
  ): Promise<DocumentChunk[]> {
    // Chunk the document
    const textChunks = this.chunkText(content)

    // Generate embeddings for each chunk
    const embeddings = await this.generateEmbeddings(textChunks, embeddingModel)

    // Create document chunks
    const documentChunks: DocumentChunk[] = textChunks.map((chunk, index) => ({
      id: `${filename}-${index}-${Date.now()}`,
      content: chunk,
      metadata: {
        filename,
        fileType,
        chunkIndex: index,
        totalChunks: textChunks.length,
        timestamp: new Date(),
      },
      embedding: embeddings[index] || [],
    }))

    return documentChunks
  }
}

export const embeddingService = new EmbeddingService()
