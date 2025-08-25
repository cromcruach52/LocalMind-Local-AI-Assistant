import type { NextRequest } from "next/server"
import { ollama } from "@/lib/ollama"

export async function POST(request: NextRequest) {
  try {
    const { message, model, files, history } = await request.json()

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
      {
        role: "user",
        content: message,
      },
    ]

    // Add file context if files are provided
    if (files && files.length > 0) {
      const fileContext = files.map((file: any) => `File: ${file.name} (${file.type})`).join("\n")
      messages[messages.length - 1].content = `${fileContext}\n\n${message}`
    }

    // Get streaming response from Ollama
    const stream = (await ollama.chatCompletion(model, messages, true)) as ReadableStream

    // Create a transform stream to parse Ollama's streaming format
    const transformStream = new TransformStream({
      transform(chunk, controller) {
        const decoder = new TextDecoder()
        const text = decoder.decode(chunk)

        // Parse each line as JSON (Ollama sends one JSON object per line)
        const lines = text.split("\n").filter((line) => line.trim())

        for (const line of lines) {
          try {
            const data = JSON.parse(line)
            if (data.message?.content) {
              controller.enqueue(
                new TextEncoder().encode(
                  `data: ${JSON.stringify({
                    content: data.message.content,
                    done: data.done,
                  })}\n\n`,
                ),
              )
            }
          } catch (e) {
            // Skip invalid JSON lines
          }
        }
      },
    })

    return new Response(stream.pipeThrough(transformStream), {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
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
