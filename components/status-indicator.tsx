"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CheckCircle, XCircle, AlertCircle, RefreshCw, ExternalLink } from "lucide-react"

interface StatusData {
  status: "connected" | "disconnected" | "error"
  message: string
  modelCount: number
  models: string[]
}

export function StatusIndicator() {
  const [status, setStatus] = useState<StatusData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isPreview, setIsPreview] = useState(false)

  useEffect(() => {
    setIsPreview(typeof window !== "undefined" && window.location.hostname.includes("v0.app"))
  }, [])

  const checkStatus = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/status")
      const data = await response.json()
      setStatus(data)
    } catch (error) {
      setStatus({
        status: "error",
        message: "Failed to check status",
        modelCount: 0,
        models: [],
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkStatus()
    // Check status every 30 seconds
    const interval = setInterval(checkStatus, 30000)
    return () => clearInterval(interval)
  }, [])

  const getStatusIcon = () => {
    if (isLoading) return <RefreshCw className="h-3 w-3 animate-spin" />

    switch (status?.status) {
      case "connected":
        return <CheckCircle className="h-3 w-3" />
      case "disconnected":
        return <XCircle className="h-3 w-3" />
      case "error":
        return <AlertCircle className="h-3 w-3" />
      default:
        return <AlertCircle className="h-3 w-3" />
    }
  }

  const getStatusVariant = () => {
    switch (status?.status) {
      case "connected":
        return "default" as const
      case "disconnected":
        return "destructive" as const
      case "error":
        return "secondary" as const
      default:
        return "secondary" as const
    }
  }

  const getStatusText = () => {
    if (isPreview) return "Preview Mode"

    switch (status?.status) {
      case "connected":
        return "Connected"
      case "disconnected":
        return "Disconnected"
      case "error":
        return "Error"
      default:
        return "Checking..."
    }
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 px-2">
          <Badge variant={getStatusVariant()} className="flex items-center gap-1">
            {getStatusIcon()}
            <span className="text-xs">{getStatusText()}</span>
          </Badge>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Ollama Status</h4>
            <Button variant="ghost" size="icon" onClick={checkStatus} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {isPreview ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-blue-500" />
                <span className="text-sm">Running in Preview Mode</span>
              </div>

              <div className="text-sm text-muted-foreground space-y-2">
                <p>This is a preview of your Local AI Assistant. To use it with real AI models:</p>

                <div className="bg-muted p-3 rounded text-xs space-y-2">
                  <p>
                    <strong>1. Install Ollama:</strong>
                  </p>
                  <p>
                    Visit{" "}
                    <a
                      href="https://ollama.ai"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      ollama.ai <ExternalLink className="h-3 w-3" />
                    </a>
                  </p>

                  <p>
                    <strong>2. Download this project:</strong>
                  </p>
                  <p>Click the three dots → "Download ZIP" in the top right</p>

                  <p>
                    <strong>3. Run locally:</strong>
                  </p>
                  <code className="block bg-background p-1 rounded">
                    ollama serve
                    <br />
                    npm run dev
                  </code>

                  <p>
                    <strong>4. Pull AI models:</strong>
                  </p>
                  <code className="block bg-background p-1 rounded">
                    ollama pull mistral:7b
                    <br />
                    ollama pull nomic-embed-text
                  </code>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <span className="text-sm">{status?.message || "Checking status..."}</span>
              </div>

              {status?.status === "connected" && (
                <div className="text-sm text-muted-foreground">
                  <p>Models available: {status.modelCount}</p>
                  {status.models.length > 0 && (
                    <div className="mt-1">
                      <p className="font-medium">Installed models:</p>
                      <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                        {status.models.slice(0, 5).map((model) => (
                          <li key={model}>{model}</li>
                        ))}
                        {status.models.length > 5 && <li>... and {status.models.length - 5} more</li>}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {status?.status === "disconnected" && (
                <div className="text-sm text-muted-foreground">
                  <p>To start Ollama, run:</p>
                  <code className="bg-muted px-2 py-1 rounded text-xs">ollama serve</code>
                </div>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
