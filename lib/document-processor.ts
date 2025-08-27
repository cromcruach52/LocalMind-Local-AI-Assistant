import pdf from "pdf-parse"
import mammoth from "mammoth"

export interface ProcessedDocument {
  content: string
  metadata: {
    filename: string
    fileType: string
    size: number
    pageCount?: number
    wordCount: number
  }
}

type FileInput =
  | File // Browser/undici File
  | {
      name: string
      type: string
      size: number
      buffer: ArrayBuffer | Uint8Array | Buffer
    }

type NormalizedFile = {
  name: string
  type: string
  size: number
  buffer: Buffer
}

export class DocumentProcessor {
  async processFile(file: FileInput): Promise<ProcessedDocument> {
    const nf = await this.normalize(file)
    const fileType = nf.type || this.getFileTypeFromName(nf.name)

    let content: string
    switch (fileType) {
      case "text/plain":
      case "text/markdown":
      case "application/json":
      case "text/csv":
      case "text/javascript":
      case "text/typescript":
      case "text/python":
      case "text/html":
      case "text/css":
      case "text/xml":
      case "application/javascript":
      case "application/typescript":
        content = this.processTextBuffer(nf.buffer)
        break
      case "application/pdf":
        content = await this.processPDFBuffer(nf.buffer, nf.name)
        break
      case "application/msword":
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        content = await this.processWordBuffer(nf.buffer, nf.name)
        break
      default:
        if (this.isLikelyCodeFile(nf.name)) {
          content = this.processTextBuffer(nf.buffer)
        } else {
          throw new Error(`Unsupported file type: ${fileType}`)
        }
    }

    return {
      content,
      metadata: {
        filename: nf.name,
        fileType,
        size: nf.size,
        wordCount: this.countWords(content),
      },
    }
  }

  // --- Normalization: ALWAYS return a Node Buffer ---
  private async normalize(file: FileInput): Promise<NormalizedFile> {
    // Ensure we're on Node (pdf-parse/mammoth require it)
    if (typeof Buffer === "undefined") {
      throw new Error("Buffer is not available (Edge runtime?). Use Node.js runtime.")
    }

    if (file instanceof File) {
      const ab = await file.arrayBuffer()
      return {
        name: file.name,
        type: file.type || this.getFileTypeFromName(file.name),
        size: file.size,
        buffer: Buffer.from(ab),
      }
    } else {
      const { name, type, size } = file
      const src = file.buffer as unknown

      let buffer: Buffer
      if (Buffer.isBuffer(src)) {
        buffer = src
      } else if (src instanceof ArrayBuffer) {
        buffer = Buffer.from(src)
      } else if (src && ArrayBuffer.isView(src as any)) {
        buffer = Buffer.from((src as ArrayBufferView).buffer)
      } else {
        throw new Error(
          `Invalid buffer provided for "${name}". Received: ${Object.prototype.toString.call(src)}`
        )
      }

      return {
        name,
        type: type || this.getFileTypeFromName(name),
        size,
        buffer,
      }
    }
  }

  // --- Text ---
  private processTextBuffer(buf: Buffer): string {
    return buf.toString("utf-8")
  }

  // --- PDF ---
  private async processPDFBuffer(buf: Buffer, name: string): Promise<string> {
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      throw new Error(`PDF buffer for "${name}" is empty or invalid`)
    }
    const data = await pdf(buf) // strictly Buffer → never a path
    return data.text
  }

  // --- Word (doc/docx) ---
  private async processWordBuffer(buf: Buffer, name: string): Promise<string> {
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
      throw new Error(`Word buffer for "${name}" is empty or invalid`)
    }
    const result = await mammoth.extractRawText({ buffer: buf })
    return result.value
  }

  private getFileTypeFromName(filename: string): string {
    const extension = filename.toLowerCase().split(".").pop()
    switch (extension) {
      case "txt": return "text/plain"
      case "md":
      case "markdown": return "text/markdown"
      case "json": return "application/json"
      case "csv": return "text/csv"
      case "pdf": return "application/pdf"
      case "doc": return "application/msword"
      case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      case "js":
      case "jsx": return "text/javascript"
      case "ts":
      case "tsx": return "text/typescript"
      case "py": return "text/python"
      case "html":
      case "htm": return "text/html"
      case "css":
      case "scss":
      case "sass": return "text/css"
      case "xml":
      case "svg": return "text/xml"
      default: return "text/plain"
    }
  }

  private isLikelyCodeFile(filename: string): boolean {
    const codeExtensions = [
      "js","jsx","ts","tsx","py","java","c","cpp","h","hpp","cs","php","rb","go","rs","swift",
      "kt","scala","r","sql","sh","bash","zsh","ps1","yaml","yml","toml","ini","cfg","conf",
      "dockerfile","makefile","gradle","pom"
    ]
    const extension = filename.toLowerCase().split(".").pop()
    const basename = filename.toLowerCase().split("/").pop() || ""
    return (
      codeExtensions.includes(extension || "") ||
      ["dockerfile","makefile","rakefile","gemfile"].includes(basename)
    )
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter((w) => w.length > 0).length
  }

  extractKeywords(text: string, limit = 10): string[] {
    const words = text.toLowerCase().replace(/[^\w\s]/g, " ").split(/\s+/).filter((w) => w.length > 3)
    const freq = new Map<string, number>()
    for (const w of words) freq.set(w, (freq.get(w) || 0) + 1)
    return Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([w]) => w)
  }

  summarizeDocument(text: string, maxLength = 200): string {
    if (text.length <= maxLength) return text
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0)
    let summary = ""
    for (const s of sentences) {
      if (summary.length + s.length > maxLength) break
      summary += s.trim() + ". "
    }
    return summary.trim() || text.substring(0, maxLength) + "..."
  }
}

export const documentProcessor = new DocumentProcessor()
