interface OllamaResponse {
  model: string
  created_at: string
  response: string
  done: boolean
  context?: number[]
  total_duration?: number
  load_duration?: number
  prompt_eval_count?: number
  prompt_eval_duration?: number
  eval_count?: number
  eval_duration?: number
}

interface OllamaModel {
  name: string
  model: string
  modified_at: string
  size: number
  digest: string
  details: {
    parent_model: string
    format: string
    family: string
    families: string[]
    parameter_size: string
    quantization_level: string
  }
}

export class OllamaClient {
  private baseUrl: string

  constructor(baseUrl = "http://localhost:11434") {
    this.baseUrl = baseUrl
  }

  async isAvailable(): Promise<boolean> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 2000) // 2 second timeout

      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: "GET",
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      return response.ok
    } catch (error) {
      if (error instanceof Error) {
        console.log("Ollama connection status: Not running locally (expected in preview)")
      }
      return false
    }
  }

  async getModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      return data.models || []
    } catch (error) {
      console.error("Error fetching models:", error)
      return []
    }
  }

  async generateResponse(
    model: string,
    prompt: string,
    context?: number[],
    stream = false,
  ): Promise<OllamaResponse | ReadableStream> {
    const requestBody = {
      model,
      prompt,
      context,
      stream,
      options: {
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40,
      },
    }

    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`)
    }

    if (stream) {
      return response.body!
    } else {
      return await response.json()
    }
  }

  async chatCompletion(
    model: string,
    messages: Array<{ role: string; content: string }>,
    stream = false,
  ): Promise<any> {
    const requestBody = {
      model,
      messages,
      stream,
      options: {
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40,
      },
    }

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`)
    }

    if (stream) {
      return response.body!
    } else {
      return await response.json()
    }
  }

  async pullModel(model: string): Promise<ReadableStream> {
    const response = await fetch(`${this.baseUrl}/api/pull`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: model }),
    })

    if (!response.ok) {
      throw new Error(`Failed to pull model: ${response.status} ${response.statusText}`)
    }

    return response.body!
  }
}

export const ollama = new OllamaClient()
