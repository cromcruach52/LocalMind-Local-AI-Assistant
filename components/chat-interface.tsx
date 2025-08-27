"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Sidebar } from "@/components/sidebar"
import { FileUpload } from "@/components/file-upload"
import { ModelSelector } from "@/components/model-selector"
import  DocumentManager from "@/components/document-manager"
import { Send, Paperclip, Settings, FileText, MessageSquare, Info, ExternalLink, Edit2, Check, X, Loader2 } from "lucide-react"
import { StatusIndicator } from "@/components/status-indicator"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  files?: File[]
  context?: {
    sources: Array<{
      filename: string
      similarity: number
      content: string
    }>
  }
  modelUsed?: string
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [processingFiles, setProcessingFiles] = useState(false)
  const [selectedModel, setSelectedModel] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ai-chat-selected-model") || "mistral:latest"
    }
    return "mistral:latest"
  })
  const [showFileUpload, setShowFileUpload] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [useDocumentContext, setUseDocumentContext] = useState(true)
  const [isPreview, setIsPreview] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState("")
  const [mounted, setMounted] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    setIsPreview(typeof window !== "undefined" && window.location.hostname.includes("v0.app"))
    loadConversations()
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("ai-chat-selected-model", selectedModel)
    }
  }, [selectedModel])

  // Debug file state changes
  useEffect(() => {
    console.log('Uploaded files changed:', uploadedFiles.length, uploadedFiles.map(f => f.name))
  }, [uploadedFiles])

  const loadConversations = () => {
    if (typeof window === "undefined") return

    try {
      const saved = localStorage.getItem("ai-chat-conversations")
      if (saved) {
        const parsed = JSON.parse(saved) as any[]
        const conversations: Conversation[] = parsed.map((conv) => ({
          ...conv,
          createdAt: new Date(conv.createdAt),
          updatedAt: new Date(conv.updatedAt),
          messages: conv.messages.map((msg: any) => ({
            ...msg,
            timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          })),
        }))

        setConversations(conversations)

        if (conversations.length > 0) {
          const recent = conversations[0]
          setCurrentConversationId(recent.id)
          setMessages(recent.messages)
        }
      }
    } catch (error) {
      console.error("Error loading conversations:", error)
    }
  }

  const saveConversations = (updatedConversations: Conversation[]) => {
    if (typeof window === "undefined") return
    try {
      localStorage.setItem("ai-chat-conversations", JSON.stringify(updatedConversations))
      setConversations(updatedConversations)
    } catch (error) {
      console.error("Error saving conversations:", error)
    }
  }

  const createNewConversation = () => {
    const newConv: Conversation = {
      id: Date.now().toString(),
      title: "New Chat",
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    const updated = [newConv, ...conversations]
    saveConversations(updated)
    setCurrentConversationId(newConv.id)
    setMessages([])
  }

  const updateCurrentConversation = (newMessages: Message[]) => {
    if (!currentConversationId) {
      const title =
        newMessages.length > 0
          ? newMessages[0].content.slice(0, 50) + (newMessages[0].content.length > 50 ? "..." : "")
          : "New Chat"
      const newConv: Conversation = {
        id: Date.now().toString(),
        title,
        messages: newMessages,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      const updated = [newConv, ...conversations]
      saveConversations(updated)
      setCurrentConversationId(newConv.id)
      return
    }

    const updated = conversations.map((conv) => {
      if (conv.id === currentConversationId) {
        return {
          ...conv,
          messages: newMessages,
          updatedAt: new Date(),
          title:
            conv.title === "New Chat" && newMessages.length > 0
              ? newMessages[0].content.slice(0, 50) + (newMessages[0].content.length > 50 ? "..." : "")
              : conv.title,
        }
      }
      return conv
    })
    updated.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    saveConversations(updated)
  }

  const updateMessages = (newMessages: Message[]) => {
    setMessages(newMessages)
    updateCurrentConversation(newMessages)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!input.trim() && uploadedFiles.length === 0) return

    // Store files reference before creating message
    const currentFiles = [...uploadedFiles]
    
    const newMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
      files: currentFiles.length > 0 ? currentFiles : undefined,
    }

    const updatedMessages = [...messages, newMessage]
    updateMessages(updatedMessages)
    
    // Clear input but keep files until processing is complete
    setInput("")
    setIsLoading(true)
    
    // Set processing files if we have files
    if (currentFiles.length > 0) {
      setProcessingFiles(true)
    }

    try {
      if (isPreview) {
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const mockResponse: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `This is a preview of your Local AI Assistant. In the actual application running locally with Ollama, I would process your message: "${input}"${currentFiles.length > 0 ? ` and ${currentFiles.length} file(s)` : ""}`,
          timestamp: new Date(),
          modelUsed: selectedModel,
        }
        updateMessages([...updatedMessages, mockResponse])
        
        // Clear files only after successful processing
        setUploadedFiles([])
        setProcessingFiles(false)
        return
      }

      let documentContext = null
      if (useDocumentContext && input.trim()) {
        try {
          const searchResponse = await fetch("/api/documents/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              query: input, 
              limit: 3, 
              minSimilarity: 0.2, 
              conversationId: currentConversationId 
            }),
          })

          if (searchResponse.ok) {
            const searchData = await searchResponse.json()
            if (searchData.results && searchData.results.length > 0) {
              documentContext = {
                sources: searchData.results.map((result: any) => ({
                  filename: result.metadata.filename,
                  similarity: result.similarity,
                  content: result.content,
                })),
              }
            }
          }
        } catch (error) {
          console.error("Error searching documents:", error)
        }
      }

const response = await fetch("/api/chat/stream", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
    message: input,
    model: selectedModel,
    files: currentFiles.map((f) => ({ name: f.name, size: f.size, type: f.type })),
    history: messages,
    documentContext: documentContext?.sources || null,
    conversationId: currentConversationId,
  }),
})

if (!response.ok || !response.body) {
  throw new Error(`HTTP error! status: ${response.status}`)
}

const reader = response.body.getReader()
const decoder = new TextDecoder()
let partial = ""

  // Create a placeholder assistant message so we can “stream” content into it
  const assistantMessage: Message = {
    id: (Date.now() + 1).toString(),
    role: "assistant",
    content: "",
    timestamp: new Date(),
    context: documentContext ?? undefined,
    modelUsed: selectedModel,
  }
  updateMessages([...updatedMessages, assistantMessage])

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    partial += decoder.decode(value, { stream: true })

    // SSE events are separated by double newlines
    const events = partial.split("\n\n")
    partial = events.pop() || ""

    for (const event of events) {
      if (!event.startsWith("data: ")) continue
      const json = JSON.parse(event.slice(6))

      if (json.content) {
        assistantMessage.content += json.content
        // update last message in state
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = { ...assistantMessage }
          return updated
        })
      }

      if (json.done) {
        break
      }
    }
  }

  // ✅ clear files after successful streaming
  setUploadedFiles([])

      
    } catch (error) {
      console.error("Error sending message:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Sorry, I encountered an error. Please make sure Ollama is running locally.",
        timestamp: new Date(),
        modelUsed: selectedModel,
      }
      updateMessages([...updatedMessages, errorMessage])
      
      // Don't clear files on error - user can retry
      console.log("Keeping files due to error for retry")
      
    } finally {
      setIsLoading(false)
      setProcessingFiles(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleEditMessage = (messageId: string, currentContent: string) => {
    setEditingMessageId(messageId)
    setEditingContent(currentContent)
  }

  const handleSaveEdit = async (messageId: string) => {
  const updatedMessages = messages.map((msg) =>
    msg.id === messageId ? { ...msg, content: editingContent } : msg
  )

  setEditingMessageId(null)
  setEditingContent("")

  const msgIndex = updatedMessages.findIndex((m) => m.id === messageId)
  let prunedMessages = [...updatedMessages]
  if (
    msgIndex !== -1 &&
    msgIndex + 1 < updatedMessages.length &&
    updatedMessages[msgIndex + 1].role === "assistant"
  ) {
    prunedMessages.splice(msgIndex + 1, 1)
  }

  updateMessages(prunedMessages)

  const editedMessage = prunedMessages.find((msg) => msg.id === messageId)
  if (editedMessage?.role === "user") {
    setIsLoading(true)

    const lastAssistantBefore =
      prunedMessages
        .slice(0, msgIndex)
        .reverse()
        .find((m) => m.role === "assistant" && m.modelUsed)

    const modelForEdit =
      lastAssistantBefore?.modelUsed ||
      (typeof window !== "undefined" ? localStorage.getItem("ai-chat-selected-model") : null) ||
      selectedModel

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: editedMessage.content,
          model: modelForEdit,
          history: prunedMessages.slice(0, msgIndex + 1),
        }),
      })

      if (!response.ok || !response.body) throw new Error("Streaming error")

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let partial = ""

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
        modelUsed: modelForEdit,
      }
      updateMessages([...prunedMessages, assistantMessage])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        partial += decoder.decode(value, { stream: true })

        const events = partial.split("\n\n")
        partial = events.pop() || ""

        for (const event of events) {
          if (!event.startsWith("data: ")) continue
          const json = JSON.parse(event.slice(6))

          if (json.content) {
            assistantMessage.content += json.content
            setMessages(prev => {
              const updated = [...prev]
              updated[updated.length - 1] = { ...assistantMessage }
              return updated
            })
          }
        }
      }
    } catch (err) {
      console.error("Error reprocessing edit:", err)
    } finally {
      setIsLoading(false)
    }
  }
}

  const handleCancelEdit = () => {
    setEditingMessageId(null)
    setEditingContent("")
  }

  const handleRemoveFile = (indexToRemove: number) => {
    setUploadedFiles(files => files.filter((_, index) => index !== indexToRemove))
  }

  if (!mounted) {
    return <div className="flex h-screen bg-background">Loading...</div>
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onConversationSelect={(id) => {
          const conv = conversations.find((c) => c.id === id)
          if (conv) {
            setCurrentConversationId(id)
            setMessages(conv.messages)
          }
        }}
        onNewConversation={createNewConversation}
        onDeleteConversation={(id) => {
          const updated = conversations.filter((c) => c.id !== id)
          saveConversations(updated)
          if (currentConversationId === id) {
            if (updated.length > 0) {
              setCurrentConversationId(updated[0].id)
              setMessages(updated[0].messages)
            } else {
              setCurrentConversationId(null)
              setMessages([])
            }
          }
        }}
      />

      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold text-foreground">LocalMind: Local AI Assistant</h1>
            <ModelSelector selectedModel={selectedModel} onModelChange={setSelectedModel} />
          </div>
          <div className="flex items-center gap-2">
            <StatusIndicator />
            <Button variant="ghost" size="icon">
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {isPreview && (
          <Alert className="m-4 border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Preview Mode:</strong> This is a demo of your Local AI Assistant.
              <a
                href="https://ollama.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline inline-flex items-center gap-1 ml-1"
              >
                Install Ollama <ExternalLink className="h-3 w-3" />
              </a>
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        <div className="flex-1 flex min-h-0">
          {/* Chat Area */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 scrollable-chat">
              <div className="space-y-4 max-w-4xl mx-auto">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground py-12">
                    <h2 className="text-2xl font-semibold mb-2">Welcome to your Local AI Assistant</h2>
                    <p>Start a conversation or upload files to chat with your documents.</p>
                  </div>
                )}

                {messages.map((message) => (
                  <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    <Card className={`max-w-[80%] p-4 relative group ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground"}`}>
                      {message.role === "user" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                          onClick={() => handleEditMessage(message.id, message.content)}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                      )}

                      {editingMessageId === message.id ? (
                        <div className="space-y-2">
                          <Input
                            value={editingContent}
                            onChange={(e) => setEditingContent(e.target.value)}
                            className="w-full"
                            onKeyPress={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                handleSaveEdit(message.id)
                              }
                            }}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleSaveEdit(message.id)}>
                              <Check className="h-3 w-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="whitespace-pre-wrap">{message.content}</div>
                          
                          {/* Display attached files */}
                          {message.files && message.files.length > 0 && (
                            <div className="mt-3 pt-2 border-t border-opacity-20 space-y-1">
                              <div className="text-xs opacity-75 font-medium">Attached files:</div>
                              {message.files.map((file, index) => (
                                <div key={index} className="flex items-center gap-2 text-xs opacity-75">
                                  <FileText className="h-3 w-3" />
                                  <span>{file.name}</span>
                                  <span className="text-xs opacity-50">({(file.size / 1024).toFixed(1)} KB)</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Display context sources */}
                          {message.context?.sources && message.context.sources.length > 0 && (
                            <div className="mt-3 pt-2 border-t border-opacity-20 space-y-1">
                              <div className="text-xs opacity-75 font-medium">Referenced documents:</div>
                              {message.context.sources.map((source, index) => (
                                <div key={index} className="flex items-center gap-2 text-xs opacity-75">
                                  <FileText className="h-3 w-3" />
                                  <span>{source.filename}</span>
                                  <span className="text-xs opacity-50">({Math.round(source.similarity * 100)}% match)</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="text-xs opacity-50 mt-2 flex items-center justify-between">
                        <span>{message.timestamp.toLocaleTimeString()}</span>
                        {message.modelUsed && (
                          <span className="text-xs opacity-40">{message.modelUsed}</span>
                        )}
                      </div>
                    </Card>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <Card className="bg-card text-card-foreground p-4">
                      <div className="flex items-center gap-2">
                        <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
                        {isPreview ? "Generating preview response..." : "Thinking..."}
                      </div>
                    </Card>
                  </div>
                )}
              </div>
              <div ref={messagesEndRef} />
            </div>

            {/* File Upload */}
            {showFileUpload && (
              <div className="border-t border-border p-4">
                <FileUpload
                  onFilesSelected={setUploadedFiles}
                  selectedFiles={uploadedFiles}
                  showProcessButton={!isPreview}
                  conversationId={currentConversationId ?? ""}
                />
              </div>
            )}

            {/* Show selected files in input area */}
            {uploadedFiles.length > 0 && (
              <div className="border-t border-border p-2 bg-muted/30">
                <div className="max-w-4xl mx-auto">
                  <div className="text-xs font-medium text-muted-foreground mb-2">Selected files:</div>
                  <div className="flex flex-wrap gap-2">
                    {uploadedFiles.map((file, index) => (
                      <div key={index} className="flex items-center gap-2 bg-background border rounded-md px-2 py-1 text-xs">
                        <FileText className="h-3 w-3" />
                        <span>{file.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => handleRemoveFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-4">
              <div className="max-w-4xl mx-auto flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowFileUpload(!showFileUpload)}
                  className={showFileUpload ? "bg-accent text-accent-foreground" : ""}
                >
                  <Paperclip className="h-5 w-5" />
                </Button>

                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isPreview ? "Try asking something (preview mode)..." : "Type your message... (Shift+Enter for new line)"}
                  className="flex-1"
                  disabled={isLoading || processingFiles}
                />

                <Button 
                  onClick={handleSendMessage} 
                  disabled={isLoading || processingFiles}
                >
                  {isLoading || processingFiles ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Document Manager */}
          <div className="w-96 border-l border-border">
            {currentConversationId ? (
              <DocumentManager conversationId={currentConversationId} />
            ) : (
              <div className="p-4 text-sm text-muted-foreground">
                Select a conversation to see documents
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}