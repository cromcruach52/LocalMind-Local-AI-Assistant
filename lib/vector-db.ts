import type { DocumentChunk } from "./embeddings"
import { promises as fs } from "fs"
import path from "path"

export interface SearchResult {
  chunk: DocumentChunk
  similarity: number
}

export class VectorDatabase {
  private chunks: Map<string, DocumentChunk> = new Map()
  private fileChunks: Map<string, string[]> = new Map() // filename -> chunk IDs
  private isServer: boolean
  private dbPath: string

  constructor() {
    this.isServer = typeof window === "undefined"
    this.dbPath = path.join(process.cwd(), "data", "vectordb.json")
    this.loadFromStorage()
  }

  private async saveToStorage() {
    try {
      const data = {
        chunks: Array.from(this.chunks.entries()),
        fileChunks: Array.from(this.fileChunks.entries()),
      }

      if (this.isServer) {
        const dataDir = path.dirname(this.dbPath)
        await fs.mkdir(dataDir, { recursive: true })
        await fs.writeFile(this.dbPath, JSON.stringify(data, null, 2))
      } else {
        localStorage.setItem("vectordb", JSON.stringify(data))
      }
    } catch (error) {
      console.error("Error saving vector database:", error)
    }
  }

  private async loadFromStorage() {
    try {
      let stored: string | null = null

      if (this.isServer) {
        try {
          stored = await fs.readFile(this.dbPath, "utf-8")
        } catch (error) {
          // File doesn't exist yet, that's okay
          return
        }
      } else {
        stored = localStorage.getItem("vectordb")
      }

      if (stored) {
        const data = JSON.parse(stored)
        this.chunks = new Map(data.chunks || [])
        this.fileChunks = new Map(data.fileChunks || [])
      }
    } catch (error) {
      console.error("Error loading vector database:", error)
    }
  }

  async addChunks(chunks: DocumentChunk[]) {
    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk)

      // Track chunks by filename
      const filename = chunk.metadata.filename
      if (!this.fileChunks.has(filename)) {
        this.fileChunks.set(filename, [])
      }
      this.fileChunks.get(filename)!.push(chunk.id)
    }

    await this.saveToStorage()
  }

  async removeFile(filename: string) {
    const chunkIds = this.fileChunks.get(filename) || []

    for (const chunkId of chunkIds) {
      this.chunks.delete(chunkId)
    }

    this.fileChunks.delete(filename)
    await this.saveToStorage()
  }

  getFileChunks(filename: string): DocumentChunk[] {
    const chunkIds = this.fileChunks.get(filename) || []
    return chunkIds.map((id) => this.chunks.get(id)).filter((chunk): chunk is DocumentChunk => chunk !== undefined)
  }

  getAllFiles(): string[] {
    return Array.from(this.fileChunks.keys())
  }

  getChunkCount(): number {
    return this.chunks.size
  }

  getFileCount(): number {
    return this.fileChunks.size
  }

  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length || a.length === 0) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    if (normA === 0 || normB === 0) return 0

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  search(queryEmbedding: number[], limit = 5, minSimilarity = 0.1): SearchResult[] {
    const results: SearchResult[] = []

    for (const chunk of this.chunks.values()) {
      if (!chunk.embedding || chunk.embedding.length === 0) continue

      const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding)

      if (similarity >= minSimilarity) {
        results.push({ chunk, similarity })
      }
    }

    // Sort by similarity (highest first) and limit results
    return results.sort((a, b) => b.similarity - a.similarity).slice(0, limit)
  }

  searchByFiles(queryEmbedding: number[], filenames: string[], limit = 5, minSimilarity = 0.1): SearchResult[] {
    const results: SearchResult[] = []
    const targetChunkIds = new Set<string>()

    // Get all chunk IDs for the specified files
    for (const filename of filenames) {
      const chunkIds = this.fileChunks.get(filename) || []
      chunkIds.forEach((id) => targetChunkIds.add(id))
    }

    // Search only in the specified chunks
    for (const chunkId of targetChunkIds) {
      const chunk = this.chunks.get(chunkId)
      if (!chunk || !chunk.embedding || chunk.embedding.length === 0) continue

      const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding)

      if (similarity >= minSimilarity) {
        results.push({ chunk, similarity })
      }
    }

    return results.sort((a, b) => b.similarity - a.similarity).slice(0, limit)
  }

  async clear() {
    this.chunks.clear()
    this.fileChunks.clear()
    await this.saveToStorage()
  }

  getStats() {
    const fileStats = new Map<string, { chunks: number; totalSize: number }>()

    for (const [filename, chunkIds] of this.fileChunks) {
      const chunks = chunkIds.map((id) => this.chunks.get(id)).filter(Boolean) as DocumentChunk[]
      const totalSize = chunks.reduce((sum, chunk) => sum + chunk.content.length, 0)

      fileStats.set(filename, {
        chunks: chunks.length,
        totalSize,
      })
    }

    return {
      totalFiles: this.fileChunks.size,
      totalChunks: this.chunks.size,
      fileStats: Object.fromEntries(fileStats),
    }
  }
}

let vectorDBInstance: VectorDatabase | null = null

export const getVectorDB = (): VectorDatabase => {
  if (!vectorDBInstance) {
    vectorDBInstance = new VectorDatabase()
  }
  return vectorDBInstance
}

export const vectorDB = getVectorDB()
