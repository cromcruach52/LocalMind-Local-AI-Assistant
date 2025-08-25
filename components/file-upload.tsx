"use client"

import { useCallback, useState } from "react"
import { useDropzone } from "react-dropzone"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Upload, File, X, CheckCircle, AlertCircle } from "lucide-react"

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void
  selectedFiles: File[]
  onFilesProcessed?: (results: any[]) => void
  showProcessButton?: boolean
}

interface ProcessingStatus {
  filename: string
  status: "processing" | "success" | "error"
  message?: string
}

export function FileUpload({
  onFilesSelected,
  selectedFiles,
  onFilesProcessed,
  showProcessButton = false,
}: FileUploadProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus[]>([])

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      onFilesSelected([...selectedFiles, ...acceptedFiles])
    },
    [selectedFiles, onFilesSelected],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/*": [
        ".txt",
        ".md",
        ".json",
        ".csv",
        ".js",
        ".jsx",
        ".ts",
        ".tsx",
        ".py",
        ".java",
        ".c",
        ".cpp",
        ".h",
        ".hpp",
        ".cs",
        ".php",
        ".rb",
        ".go",
        ".rs",
        ".swift",
        ".kt",
        ".scala",
        ".r",
        ".sql",
        ".sh",
        ".bash",
        ".yaml",
        ".yml",
        ".toml",
        ".ini",
        ".cfg",
        ".conf",
        ".html",
        ".css",
        ".scss",
        ".sass",
        ".xml",
        ".svg",
      ],
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/javascript": [".js", ".jsx"],
      "application/typescript": [".ts", ".tsx"],
      "text/x-python": [".py"],
      "text/x-java-source": [".java"],
      "text/x-c": [".c", ".h"],
      "text/x-c++": [".cpp", ".hpp"],
      "text/x-csharp": [".cs"],
      "text/x-php": [".php"],
      "text/x-ruby": [".rb"],
      "text/x-go": [".go"],
      "text/x-rust": [".rs"],
      "text/x-swift": [".swift"],
      "text/x-kotlin": [".kt"],
      "text/x-scala": [".scala"],
      "text/x-r": [".r"],
      "text/x-sql": [".sql"],
      "text/x-shellscript": [".sh", ".bash"],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const removeFile = (index: number) => {
    onFilesSelected(selectedFiles.filter((_, i) => i !== index))
  }

  const processFiles = async () => {
  if (selectedFiles.length === 0) return

    setIsProcessing(true)
    setProcessingStatus(
      selectedFiles.map((file) => ({
        filename: file.name,
        status: "processing",
      })),
    )

    try {
      const formData = new FormData()
      selectedFiles.forEach((file) => {
        formData.append("files", file)
      })

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      })

      // 🔹 safer parsing (avoids "Unexpected end of JSON input")
      let data: any = {}
      try {
        const text = await response.text()
        data = text ? JSON.parse(text) : {}
      } catch (err) {
        console.error("Failed to parse response JSON:", err)
        data = {}
      }

      if (response.ok) {
        const newStatus = (data.results || []).map((result: any) => ({
          filename: result.filename,
          status: result.status,
          message:
            result.status === "success"
              ? `Processed ${result.chunks} chunks, ${result.wordCount} words`
              : result.error,
        }))

        setProcessingStatus(newStatus)
        onFilesProcessed?.(data.results || [])
      } else {
        setProcessingStatus(
          selectedFiles.map((file) => ({
            filename: file.name,
            status: "error",
            message: data.error || "Processing failed",
          })),
        )
      }
    } catch (error) {
      console.error("Error processing files:", error)
      setProcessingStatus(
        selectedFiles.map((file) => ({
          filename: file.name,
          status: "error",
          message: "Network error",
        })),
      )
    } finally {
      setIsProcessing(false)
    }
  }


  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="space-y-4">
      <Card
        {...getRootProps()}
        className={`p-6 border-2 border-dashed cursor-pointer transition-colors ${
          isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        }`}
      >
        <input {...getInputProps()} />
        <div className="text-center">
          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          {isDragActive ? (
            <p className="text-primary">Drop the files here...</p>
          ) : (
            <div>
              <p className="text-foreground mb-1">Drag & drop files here, or click to select</p>
              <p className="text-sm text-muted-foreground">
                Supports: Code files (JS, TS, PY, JAVA, C++, etc.), Documents (TXT, MD, PDF, DOC), Data (JSON, CSV,
                YAML) (max 10MB)
              </p>
            </div>
          )}
        </div>
      </Card>

      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-foreground">Selected Files:</h4>
            {showProcessButton && (
              <Button
                onClick={processFiles}
                disabled={isProcessing}
                size="sm"
                className="bg-primary text-primary-foreground"
              >
                {isProcessing ? "Processing..." : "Process Files"}
              </Button>
            )}
          </div>

          {selectedFiles.map((file, index) => {
            const status = processingStatus.find((s) => s.filename === file.name)

            return (
              <Card key={index} className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <File className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)} • {file.type || "Unknown type"}
                      </p>
                      {status && (
                        <div className="flex items-center gap-1 mt-1">
                          {status.status === "processing" && (
                            <div className="animate-spin h-3 w-3 border border-primary border-t-transparent rounded-full" />
                          )}
                          {status.status === "success" && <CheckCircle className="h-3 w-3 text-green-500" />}
                          {status.status === "error" && <AlertCircle className="h-3 w-3 text-red-500" />}
                          <span
                            className={`text-xs ${
                              status.status === "success"
                                ? "text-green-600"
                                : status.status === "error"
                                  ? "text-red-600"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {status.message || status.status}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  {!isProcessing && (
                    <Button variant="ghost" size="icon" onClick={() => removeFile(index)} className="h-6 w-6">
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
