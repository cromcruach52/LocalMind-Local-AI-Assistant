"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ChevronDown, Cpu } from "lucide-react"

interface ModelSelectorProps {
  selectedModel: string
  onModelChange: (model: string) => void
}

const DEFAULT_MODELS = [
  { id: "nomic-embed-text:latest", name: "Nomic Embed Text", description: "Text embeddings for semantic search & retrieval" },
  { id: "deepseek-r1:8b", name: "DeepSeek R1 8B", description: "Reasoning-focused LLM" },
  { id: "codellama:7b", name: "Code Llama 7B", description: "Code generation & programming tasks" },
  { id: "mistral:latest", name: "Mistral (Latest)", description: "Fast, efficient general-purpose model" },
]

export function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  const [availableModels, setAvailableModels] = useState(DEFAULT_MODELS)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    fetchAvailableModels()
  }, [])

  const fetchAvailableModels = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/models")
      if (response.ok) {
        const models = await response.json()
        setAvailableModels(models.length > 0 ? models : DEFAULT_MODELS)
      }
    } catch (error) {
      console.error("Failed to fetch models:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const selectedModelInfo = availableModels.find((m) => m.id === selectedModel) || availableModels[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2 bg-transparent">
          <Cpu className="h-4 w-4" />
          <span className="hidden sm:inline">{selectedModelInfo.name}</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {availableModels.map((model) => (
          <DropdownMenuItem
            key={model.id}
            onClick={() => onModelChange(model.id)}
            className={selectedModel === model.id ? "bg-accent" : ""}
          >
            <div className="flex flex-col">
              <span className="font-medium">{model.name}</span>
              <span className="text-xs text-muted-foreground">{model.description}</span>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
