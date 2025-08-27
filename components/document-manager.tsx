"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RotateCcw, X } from "lucide-react"

interface DocumentManagerProps {
  conversationId: string
}

export default function DocumentManager({ conversationId }: DocumentManagerProps) {
  const [files, setFiles] = useState<any[]>([])
  const [selectedFile, setSelectedFile] = useState<any | null>(null)

  const fetchFiles = async () => {
    if (!conversationId) return
    try {
      const res = await fetch(`/api/documents/list?conversationId=${conversationId}`)
      const data = await res.json()
      if (data.files) setFiles(data.files)
    } catch (err) {
      console.error("Failed to fetch documents:", err)
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [conversationId])

  const handleDeleteFile = async (filename: string) => {
    if (!conversationId) return
    try {
      const res = await fetch(
        `/api/documents/delete?conversationId=${conversationId}&filename=${encodeURIComponent(filename)}`,
        { method: "DELETE" }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to delete file")
      console.log(data.message)
      fetchFiles() // refresh list
      if (selectedFile?.filename === filename) setSelectedFile(null)
    } catch (err) {
      console.error("Failed to delete file:", err)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!conversationId) return
    const inputFiles = event.target.files
    if (!inputFiles || inputFiles.length === 0) return

    const formData = new FormData()
    Array.from(inputFiles).forEach(file => formData.append("files", file))
    formData.append("conversationId", conversationId)

    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed")
      console.log("Files uploaded:", data.results)
      fetchFiles()
    } catch (err) {
      console.error("Upload error:", err)
    }
  }

  return (
    <Card className="p-4 w-full h-full space-y-4 rounded-none">
      <div className="flex items-center justify-between border-b pb-2">
        <h2 className="text-lg font-semibold"> Document Manager</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchFiles}
          className="flex items-center gap-1"
        >
          <RotateCcw size={16} />
          Refresh
        </Button>
      </div>

      {/* Upload section */}
      <div className="p-4 border text-center hover:bg-muted/30 cursor-pointer rounded-none">
        <input
          type="file"
          id="file-upload"
          className="hidden"
          multiple
          onChange={handleFileUpload}
        />
        <label htmlFor="file-upload" className="cursor-pointer text-sm font-medium text-primary">
          Click to upload or drag files here
        </label>
      </div>

      {/* Document list */}
      <div>
        <h3 className="text-md font-medium mb-2">Uploaded Documents</h3>
        {files.length === 0 ? (
          <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
        ) : (
          <ul className="space-y-1">
            {files.map((file) => (
              <li
                key={file.filename}
                className={`p-2 border cursor-pointer hover:bg-muted rounded-none ${
                  selectedFile?.filename === file.filename ? "bg-muted" : ""
                }`}
                onClick={() => setSelectedFile(file)}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm">{file.filename}</span>
                  <span className="text-xs text-muted-foreground">
                    {file.chunks} chunks
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteFile(file.filename)
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Document preview */}
      <div className="p-4 border bg-muted/40 rounded-none">
        {selectedFile ? (
          <div>
            <h3 className="text-md font-medium mb-2">{selectedFile.filename}</h3>
            <p className="text-sm">Type: {selectedFile.fileType}</p>
            <p className="text-sm">Size: {selectedFile.totalSize} bytes</p>
            <p className="text-sm">Chunks: {selectedFile.chunks}</p>
            <p className="text-xs text-muted-foreground mt-2">
              Uploaded: {new Date(selectedFile.uploadedAt).toLocaleString()}
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
              onClick={() => handleDeleteFile(selectedFile.filename)}
            >
              Delete
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select a document to see details
          </p>
        )}
      </div>
    </Card>
  )
}
