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
  mongo?: "connected" | "disconnected" | "error"   
  totalFiles?: number                              
  totalChunks?: number                             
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
        mongo: "error",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkStatus()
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
            <h4 className="font-medium">System Status</h4>
            <Button variant="ghost" size="icon" onClick={checkStatus} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {isPreview ? (
            // unchanged preview block…
            <div>…</div>
          ) : (
            <div className="space-y-2">
              {/* Ollama */}
              <div className="flex items-center gap-2">
                {getStatusIcon()}
                <span className="text-sm">{status?.message || "Checking status..."}</span>
              </div>

              {/* ✅ MongoDB status */}
              {status?.mongo && (
                <div className="text-sm text-muted-foreground">
                  MongoDB:{" "}
                  <span
                    className={
                      status.mongo === "connected"
                        ? "text-green-600"
                        : status.mongo === "error"
                        ? "text-red-600"
                        : "text-orange-600"
                    }
                  >
                    {status.mongo}
                  </span>
                </div>
              )}

              {/* ✅ File stats (if provided) */}
              {status?.mongo === "connected" && (
                <div className="text-sm text-muted-foreground">
                  <p>Total Files: {status.totalFiles ?? 0}</p>
                  <p>Total Chunks: {status.totalChunks ?? 0}</p>
                </div>
              )}

              {/* Ollama models */}
              {status?.status === "connected" && (
                <div className="text-sm text-muted-foreground">
                  <p>Models available: {status.modelCount}</p>
                  {status.models.length > 0 && (
                    <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                      {status.models.slice(0, 5).map((model) => (
                        <li key={model}>{model}</li>
                      ))}
                      {status.models.length > 5 && <li>... and {status.models.length - 5} more</li>}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
