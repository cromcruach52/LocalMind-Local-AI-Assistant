import { type NextRequest, NextResponse } from "next/server"
import { ollama } from "@/lib/ollama"

export async function POST(request: NextRequest) {
  try {
    const { message, model, files, history, documentContext } = await request.json()

    // Check if Ollama is available
    const isAvailable = await ollama.isAvailable()
    if (!isAvailable) {
      return NextResponse.json(
        {
          error: 'Ollama is not running. Please start Ollama with "ollama serve" command.',
          response: "Sorry, I cannot connect to the local AI model. Please make sure Ollama is running on your system.",
        },
        { status: 503 },
      )
    }

    // Convert history to Ollama chat format
    const messages = [
      ...history.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
    ]

    let enhancedMessage = message
    let usedDocumentModel = false

    if (documentContext && documentContext.length > 0) {
      // Use a specialized model for document analysis (e.g., codellama for code files)
      const documentModel = getDocumentModel(documentContext)

      if (documentModel !== model) {
        try {
          // First pass: Document analysis with specialized model
          const documentAnalysisPrompt = `Analyze the following documents and extract key information relevant to this question: "${message}"

Documents:
${documentContext
  .map((source: any, index: number) => `[Document ${index + 1}: ${source.filename}]\n${source.content}`)
  .join("\n\n")}

Please provide a structured summary of the relevant information from these documents.`

          const docMessages = [
            {
              role: "user",
              content: documentAnalysisPrompt,
            },
          ]

          const docResponse = await ollama.chatCompletion(documentModel, docMessages, false)
          const documentSummary = docResponse.message?.content || ""

          // Enhanced message for the main reasoning model
          enhancedMessage = `Based on the document analysis below, please answer the user's question: "${message}"

Document Analysis:
${documentSummary}

Original Question: ${message}

Please provide a comprehensive answer that references the document analysis where relevant.`

          usedDocumentModel = true
        } catch (error) {
          console.error("Error with document model:", error)
          // Fall back to original approach if document model fails
        }
      }
    }

    // If no specialized document processing was done, use original approach
    if (!usedDocumentModel && documentContext && documentContext.length > 0) {
      const contextText = documentContext
        .map((source: any, index: number) => `[Document ${index + 1}: ${source.filename}]\n${source.content}`)
        .join("\n\n")

      enhancedMessage = `Context from uploaded documents:
${contextText}

Based on the above context and your knowledge, please answer the following question:
${message}

If the context is relevant, please reference it in your response. If the context doesn't contain relevant information, please answer based on your general knowledge and mention that the uploaded documents don't contain specific information about this topic.`
    }

    // Add file context if files are provided
    if (files && files.length > 0) {
      const fileContext = files.map((file: any) => `File: ${file.name} (${file.type})`).join("\n")
      enhancedMessage = `${fileContext}\n\n${enhancedMessage}`
    }

    // Add the enhanced message to the conversation
    messages.push({
      role: "user",
      content: enhancedMessage,
    })

    const response = await ollama.chatCompletion(model, messages, false)

    return NextResponse.json({
      response: response.message?.content || "No response generated",
      model: response.model,
      done: response.done,
      usedContext: documentContext && documentContext.length > 0,
      usedDocumentModel, // Indicate if we used a specialized document model
    })
  } catch (error) {
    console.error("Chat API error:", error)

    return NextResponse.json(
      {
        error: "Failed to generate response",
        response:
          "Sorry, I encountered an error while processing your request. Please check that Ollama is running and try again.",
      },
      { status: 500 },
    )
  }
}

function getDocumentModel(documentContext: any[]): string {
  // Check if we have code files
  const hasCodeFiles = documentContext.some((doc: any) =>
    doc.filename.match(/\.(py|js|ts|tsx|jsx|java|cpp|c|cs|php|rb|go|rs|swift|kt|scala|r|sql|sh|bash)$/i),
  )

  if (hasCodeFiles) {
    return "codellama:7b" // Use CodeLlama for code analysis
  }

  // Check if we have structured documents
  const hasStructuredDocs = documentContext.some((doc: any) =>
    doc.filename.match(/\.(pdf|docx|md|txt|json|xml|yaml|yml)$/i),
  )

  if (hasStructuredDocs) {
    return "mistral:7b" // Use Mistral for general document analysis
  }

  return "mistral:7b" // Default fallback
}
