import { MongoClient, Db, Collection } from 'mongodb'
import type { DocumentChunk } from "./embeddings"

export interface SearchResult {
  chunk: DocumentChunk
  similarity: number
}

export interface MongoDocumentChunk extends Omit<DocumentChunk, 'id'> {
  _id?: string
  embedding: number[]
  conversationId: string // Add conversation isolation
}

export class MongoVectorDatabase {
  private client: MongoClient | null = null
  private db: Db | null = null
  private collection: Collection<MongoDocumentChunk> | null = null
  private connectionString: string
  private dbName: string
  private conversationId: string

  constructor(conversationId: string, connectionString = 'mongodb://localhost:27017', dbName = 'vectordb') {
    this.conversationId = conversationId
    this.connectionString = connectionString
    this.dbName = dbName
  }

  async connect(): Promise<void> {
    if (this.client && this.db && this.collection) {
      return // Already connected
    }

    try {
      this.client = new MongoClient(this.connectionString)
      await this.client.connect()
      this.db = this.client.db(this.dbName)
      this.collection = this.db.collection<MongoDocumentChunk>('chunks')

      // Create indexes for better performance
      await this.createIndexes()
      
      console.log('Connected to MongoDB')
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error)
      throw error
    }
  }

  private async createIndexes(): Promise<void> {
    if (!this.collection) throw new Error('Collection not initialized')

    try {
      // Index on conversationId for isolation
      await this.collection.createIndex({ conversationId: 1 })
      
      // Index on filename within conversation
      await this.collection.createIndex({ 
        conversationId: 1,
        'metadata.filename': 1 
      })
      
      // Index on timestamp within conversation
      await this.collection.createIndex({ 
        conversationId: 1,
        'metadata.timestamp': -1 
      })
      
      // Compound index for file-specific searches within conversation
      await this.collection.createIndex({ 
        conversationId: 1,
        'metadata.filename': 1, 
        'metadata.chunkIndex': 1 
      })

      console.log('Indexes created successfully')
    } catch (error) {
      console.error('Error creating indexes:', error)
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close()
      this.client = null
      this.db = null
      this.collection = null
    }
  }

  async addChunks(chunks: DocumentChunk[]): Promise<void> {
    if (!this.collection) throw new Error('Database not connected')

    const mongoChunks: MongoDocumentChunk[] = chunks.map(chunk => ({
      content: chunk.content,
      metadata: chunk.metadata,
      embedding: chunk.embedding || [],
      conversationId: this.conversationId
    }))

    try {
      await this.collection.insertMany(mongoChunks)
    } catch (error) {
      console.error('Error adding chunks:', error)
      throw error
    }
  }

  async removeFile(filename: string): Promise<void> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      await this.collection.deleteMany({ 
        conversationId: this.conversationId,
        'metadata.filename': filename 
      })
    } catch (error) {
      console.error('Error removing file:', error)
      throw error
    }
  }

  async getFileChunks(filename: string): Promise<DocumentChunk[]> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const chunks = await this.collection
        .find({ 
          conversationId: this.conversationId,
          'metadata.filename': filename 
        })
        .sort({ 'metadata.chunkIndex': 1 })
        .toArray()

      return chunks.map(chunk => ({
        id: chunk._id!.toString(),
        content: chunk.content,
        metadata: chunk.metadata,
        embedding: chunk.embedding
      }))
    } catch (error) {
      console.error('Error getting file chunks:', error)
      return []
    }
  }

  async getAllFiles(): Promise<string[]> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const filenames = await this.collection.distinct('metadata.filename', {
        conversationId: this.conversationId
      })
      return filenames
    } catch (error) {
      console.error('Error getting all files:', error)
      return []
    }
  }

  async getChunkCount(): Promise<number> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      return await this.collection.countDocuments({
        conversationId: this.conversationId
      })
    } catch (error) {
      console.error('Error getting chunk count:', error)
      return 0
    }
  }

  async getFileCount(): Promise<number> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const filenames = await this.collection.distinct('metadata.filename', {
        conversationId: this.conversationId
      })
      return filenames.length
    } catch (error) {
      console.error('Error getting file count:', error)
      return 0
    }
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

  // MongoDB Atlas Vector Search (preferred for large datasets)
  async vectorSearch(queryEmbedding: number[], limit = 5): Promise<SearchResult[]> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const pipeline = [
        {
          $vectorSearch: {
            index: 'vector_index',
            path: 'embedding',
            queryVector: queryEmbedding,
            numCandidates: limit * 10,
            limit: limit
          }
        },
        {
          $project: {
            content: 1,
            metadata: 1,
            embedding: 1,
            score: { $meta: 'vectorSearchScore' }
          }
        }
      ]

      const results = await this.collection.aggregate(pipeline).toArray()
      
      return results.map(result => ({
        chunk: {
          id: result._id!.toString(),
          content: result.content,
          metadata: result.metadata,
          embedding: result.embedding
        },
        similarity: result.score || 0
      }))
    } catch (error) {
      console.log('Vector search failed, falling back to manual similarity calculation')
      return this.search(queryEmbedding, limit)
    }
  }

  // Fallback manual similarity search
  async search(queryEmbedding: number[], limit = 5, minSimilarity = 0.1): Promise<SearchResult[]> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const chunks = await this.collection
        .find({ 
          conversationId: this.conversationId,
          embedding: { $exists: true, $ne: [] }
        })
        .toArray()

      const results: SearchResult[] = []

      for (const chunk of chunks) {
        const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding)
        
        if (similarity >= minSimilarity) {
          results.push({
            chunk: {
              id: chunk._id!.toString(),
              content: chunk.content,
              metadata: chunk.metadata,
              embedding: chunk.embedding
            },
            similarity
          })
        }
      }

      return results.sort((a, b) => b.similarity - a.similarity).slice(0, limit)
    } catch (error) {
      console.error('Error in search:', error)
      return []
    }
  }

  async searchByFiles(queryEmbedding: number[], filenames: string[], limit = 5, minSimilarity = 0.1): Promise<SearchResult[]> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const chunks = await this.collection
        .find({ 
          conversationId: this.conversationId,
          'metadata.filename': { $in: filenames },
          embedding: { $exists: true, $ne: [] }
        })
        .toArray()

      const results: SearchResult[] = []

      for (const chunk of chunks) {
        const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding)
        
        if (similarity >= minSimilarity) {
          results.push({
            chunk: {
              id: chunk._id!.toString(),
              content: chunk.content,
              metadata: chunk.metadata,
              embedding: chunk.embedding
            },
            similarity
          })
        }
      }

      return results.sort((a, b) => b.similarity - a.similarity).slice(0, limit)
    } catch (error) {
      console.error('Error in searchByFiles:', error)
      return []
    }
  }

  async clear(): Promise<void> {
    if (!this.collection) throw new Error('Database not connected')

    try {
      await this.collection.deleteMany({})
    } catch (error) {
      console.error('Error clearing database:', error)
      throw error
    }
  }

  async getStats() {
    if (!this.collection) throw new Error('Database not connected')

    try {
      const pipeline = [
        {
          $group: {
            _id: '$metadata.filename',
            chunks: { $sum: 1 },
            totalSize: { $sum: { $strLenCP: '$content' } }
          }
        }
      ]

      const fileStats = await this.collection.aggregate(pipeline).toArray()
      const totalFiles = fileStats.length
      const totalChunks = await this.collection.countDocuments()

      const fileStatsObject = fileStats.reduce((acc, stat) => {
        acc[stat._id] = {
          chunks: stat.chunks,
          totalSize: stat.totalSize
        }
        return acc
      }, {} as Record<string, { chunks: number; totalSize: number }>)

      return {
        totalFiles,
        totalChunks,
        fileStats: fileStatsObject
      }
    } catch (error) {
      console.error('Error getting stats:', error)
      return {
        totalFiles: 0,
        totalChunks: 0,
        fileStats: {}
      }
    }
  }
}

// Singleton instance cache
let mongoVectorDBInstances: Record<string, MongoVectorDatabase> = {}

export const getMongoVectorDB = (conversationId: string): MongoVectorDatabase => {
  if (!mongoVectorDBInstances[conversationId]) {
    const connectionString = process.env.MONGODB_URI || "mongodb://localhost:27017"
    const dbName = process.env.MONGODB_DB || "vectordb"

    // ✅ correct order: (conversationId, connectionString, dbName)
    mongoVectorDBInstances[conversationId] = new MongoVectorDatabase(
      conversationId,
      connectionString,
      dbName
    )
  }
  return mongoVectorDBInstances[conversationId]
}

