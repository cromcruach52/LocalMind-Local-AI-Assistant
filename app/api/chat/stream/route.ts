import type { NextRequest } from "next/server"
import { ollama } from "@/lib/ollama"

export async function POST(request: NextRequest) {
  try {
    const { message, model, files, history, documentContext, conversationId } = await request.json()

    // Check if Ollama is available
    const isAvailable = await ollama.isAvailable()
    if (!isAvailable) {
      return new Response(
        JSON.stringify({
          error: 'Ollama is not running. Please start Ollama with "ollama serve" command.',
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        },
      )
    }

    // Convert history to Ollama chat format
    const messages = [
      ...history.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
    ]

    // Prepare the user message content
    let userContent = message

    // Add file context if files are provided
    if (files && files.length > 0) {
      const fileContext = files.map((file: any) => `File: ${file.name} (${file.type})`).join("\n")
      userContent = `${fileContext}\n\n${message}`
    }

    // Add document context if provided
    if (documentContext && documentContext.length > 0) {
      const contextText = documentContext.map((doc: any) => 
        `Document: ${doc.filename}\nContent: ${doc.content}`
      ).join("\n\n")
      userContent = `Context from documents:\n${contextText}\n\nQuestion: ${userContent}`
    }

    // Add the final user message
    messages.push({
      role: "user",
      content: userContent,
    })

    // Get response from Ollama (streaming or non-streaming)
    const ollamaResponse = await ollama.chatCompletion(model, messages, true)

    // Check if we got a streaming response or a complete response
    if (ollamaResponse instanceof ReadableStream) {
      // Handle true streaming
      const transformStream = new TransformStream({
        transform(chunk, controller) {
          const decoder = new TextDecoder()
          const text = decoder.decode(chunk)

          const lines = text.split("\n").filter((line) => line.trim())

          for (const line of lines) {
            try {
              const data = JSON.parse(line)

              if (data.message?.content) {
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({ content: data.message.content })}\n\n`
                  )
                )
              }

              if (data.done) {
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({ done: true })}\n\n`
                  )
                )
              }
            } catch {
              // Ignore malformed lines
            }
          }
        },
      })

      return new Response(ollamaResponse.pipeThrough(transformStream), {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      })
    } else {
      // Handle non-streaming response (simulate streaming)
      // Handle non-streaming response (simulate streaming)
      let responseText = ""

      if (typeof ollamaResponse === "string") {
        responseText = ollamaResponse
      } else if (ollamaResponse.response) {
        responseText = ollamaResponse.response
      } else if (ollamaResponse.message?.content) {
        responseText = ollamaResponse.message.content
      } else {
        responseText = "" // fallback, avoid dumping raw object
      }

      // Create a readable stream that simulates streaming
      const stream = new ReadableStream({
        start(controller) {
          // Split response into words for smoother streaming effect
          const words = responseText.split(' ')
          
          let index = 0
          const sendWord = () => {
            if (index < words.length) {
              const word = words[index] + (index < words.length - 1 ? ' ' : '')
              controller.enqueue(
                new TextEncoder().encode(
                  `data: ${JSON.stringify({ content: word })}\n\n`
                )
              )
              index++
              // Small delay between words for streaming effect
              setTimeout(sendWord, 50)
            } else {
              // Send done signal
              controller.enqueue(
                new TextEncoder().encode(
                  `data: ${JSON.stringify({ done: true })}\n\n`
                )
              )
              controller.close()
            }
          }
          
          sendWord()
        },
      })

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      })
    }
  } catch (error) {
    console.error("Streaming chat API error:", error)

    return new Response(
      JSON.stringify({
        error: "Failed to generate streaming response",
        message: "Sorry, I encountered an error while processing your request.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    )
  }
}