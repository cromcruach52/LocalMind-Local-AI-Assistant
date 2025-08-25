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

export class DocumentProcessor {
  async processFile(file: File): Promise<ProcessedDocument> {
    const fileType = file.type || this.getFileTypeFromName(file.name)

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
        content = await this.processTextFile(file)
        break
      case "application/pdf":
        content = await this.processPDFFile(file)
        break
      case "application/msword":
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        content = await this.processWordFile(file)
        break
      default:
        if (this.isLikelyCodeFile(file.name)) {
          content = await this.processTextFile(file)
        } else {
          throw new Error(`Unsupported file type: ${fileType}`)
        }
    }

    const wordCount = this.countWords(content)

    return {
      content,
      metadata: {
        filename: file.name,
        fileType,
        size: file.size,
        wordCount,
      },
    }
  }

  private async processTextFile(file: File): Promise<string> {
    return await file.text()
  }

  private async processPDFFile(file: File): Promise<string> {
    // For now, we'll return a placeholder since PDF parsing requires additional libraries
    // In a real implementation, you'd use pdf-parse or similar
    throw new Error("PDF processing not yet implemented. Please convert to text format.")
  }

  private async processWordFile(file: File): Promise<string> {
    // For now, we'll return a placeholder since Word parsing requires additional libraries
    // In a real implementation, you'd use mammoth.js or similar
    throw new Error("Word document processing not yet implemented. Please convert to text format.")
  }

  private getFileTypeFromName(filename: string): string {
    const extension = filename.toLowerCase().split(".").pop()

    switch (extension) {
      case "txt":
        return "text/plain"
      case "md":
      case "markdown":
        return "text/markdown"
      case "json":
        return "application/json"
      case "csv":
        return "text/csv"
      case "pdf":
        return "application/pdf"
      case "doc":
        return "application/msword"
      case "docx":
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      case "js":
      case "jsx":
        return "text/javascript"
      case "ts":
      case "tsx":
        return "text/typescript"
      case "py":
        return "text/python"
      case "html":
      case "htm":
        return "text/html"
      case "css":
      case "scss":
      case "sass":
        return "text/css"
      case "xml":
      case "svg":
        return "text/xml"
      case "java":
      case "c":
      case "cpp":
      case "h":
      case "hpp":
      case "cs":
      case "php":
      case "rb":
      case "go":
      case "rs":
      case "swift":
      case "kt":
      case "scala":
      case "r":
      case "sql":
      case "sh":
      case "bash":
      case "zsh":
      case "ps1":
      case "yaml":
      case "yml":
      case "toml":
      case "ini":
      case "cfg":
      case "conf":
        return "text/plain"
      default:
        return "text/plain"
    }
  }

  private isLikelyCodeFile(filename: string): boolean {
    const codeExtensions = [
      "js",
      "jsx",
      "ts",
      "tsx",
      "py",
      "java",
      "c",
      "cpp",
      "h",
      "hpp",
      "cs",
      "php",
      "rb",
      "go",
      "rs",
      "swift",
      "kt",
      "scala",
      "r",
      "sql",
      "sh",
      "bash",
      "zsh",
      "ps1",
      "yaml",
      "yml",
      "toml",
      "ini",
      "cfg",
      "conf",
      "dockerfile",
      "makefile",
      "gradle",
      "pom",
    ]

    const extension = filename.toLowerCase().split(".").pop()
    const basename = filename.toLowerCase().split("/").pop() || ""

    return (
      codeExtensions.includes(extension || "") || ["dockerfile", "makefile", "rakefile", "gemfile"].includes(basename)
    )
  }

  private countWords(text: string): number {
    return text
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0).length
  }

  extractKeywords(text: string, limit = 10): string[] {
    // Simple keyword extraction - in a real implementation you might use TF-IDF
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3)

    const wordCount = new Map<string, number>()

    for (const word of words) {
      wordCount.set(word, (wordCount.get(word) || 0) + 1)
    }

    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word]) => word)
  }

  summarizeDocument(text: string, maxLength = 200): string {
    if (text.length <= maxLength) return text

    // Simple extractive summarization - take first few sentences
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0)
    let summary = ""

    for (const sentence of sentences) {
      if (summary.length + sentence.length > maxLength) break
      summary += sentence.trim() + ". "
    }

    return summary.trim() || text.substring(0, maxLength) + "..."
  }
}

export const documentProcessor = new DocumentProcessor()
