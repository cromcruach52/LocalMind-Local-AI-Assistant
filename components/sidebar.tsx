"use client"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, MessageSquare, Trash2 } from "lucide-react"

interface Conversation {
  id: string
  title: string
  messages: any[]
  createdAt: Date | string
  updatedAt: Date | string
}

interface SidebarProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onConversationSelect: (id: string) => void
  onNewConversation: () => void
  onDeleteConversation: (id: string) => void
}

export function Sidebar({
  conversations,
  currentConversationId,
  onConversationSelect,
  onNewConversation,
  onDeleteConversation,
}: SidebarProps) {
  return (
    <div className="w-80 min-w-80 max-w-80 bg-sidebar border-r border-sidebar-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <Button
          onClick={onNewConversation}
          className="w-full bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent/80"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Conversation
        </Button>
      </div>

      {/* Conversations */}
      <ScrollArea className="flex-1 overflow-hidden">
        {/* Horizontal padding here ensures items never touch the sidebar edge */}
        <div className="px-4 py-2 space-y-2 overflow-hidden w-full">
          {conversations.map((conversation) => {
            const isActive = currentConversationId === conversation.id
            const lastMessage =
              conversation.messages?.length > 0
                ? conversation.messages[conversation.messages.length - 1]?.content ?? ""
                : ""

            return (
              <div
                key={conversation.id}
                onClick={() => onConversationSelect(conversation.id)}
                className={[
                  "group cursor-pointer block w-full max-w-full box-border overflow-hidden",
                  "rounded-md border border-sidebar-border",
                  "transition-colors shadow-sm",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "bg-sidebar hover:bg-sidebar-accent/50 text-sidebar-foreground",
                ].join(" ")}
                style={{ maxWidth: 'calc(20rem - 2rem)' }} // 320px - 32px padding
              >
                <div className="flex items-start justify-between gap-2 p-3 min-w-0 max-w-full overflow-hidden">
                  {/* Text column */}
                  <div className="flex-1 min-w-0 max-w-full overflow-hidden">
                    <div className="flex items-center gap-2 mb-1 min-w-0 max-w-full overflow-hidden">
                      <MessageSquare className="h-4 w-4 flex-shrink-0" />
                      <h3 className="font-medium text-sm truncate min-w-0 max-w-full">
                        {conversation.title || "Untitled Conversation"}
                      </h3>
                    </div>

                    <p className="text-xs opacity-75 truncate min-w-0 max-w-full break-words">
                      {lastMessage || "No messages yet"}
                    </p>

                    <p className="text-[10px] opacity-60 mt-1 truncate min-w-0 max-w-full">
                      {new Date(conversation.updatedAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Delete button */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 h-6 w-6 ml-1 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteConversation(conversation.id)
                    }}
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="text-xs text-sidebar-foreground/60 text-center">
          Local AI Assistant v2.0
          <br />
          Powered by Ollama
        </div>
      </div>
    </div>
  )
}