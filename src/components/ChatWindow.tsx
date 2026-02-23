"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, ChevronDown, Trash2 } from "lucide-react";
import { formatMessageTime } from "@/lib/formatTime";

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢"];

interface ChatWindowProps {
  conversationId: Id<"conversations">;
  currentUserId: string;
  onBack: () => void;
}

export default function ChatWindow({
  conversationId,
  currentUserId,
  onBack,
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const messages = useQuery(api.messages.getMessages, { conversationId });
  const typingUsers = useQuery(api.messages.getTypingUsers, {
    conversationId,
    currentUserId,
  });
  const sendMessage = useMutation(api.messages.sendMessage);
  const deleteMessage = useMutation(api.messages.deleteMessage);
  const toggleReaction = useMutation(api.messages.toggleReaction);
  const setTyping = useMutation(api.messages.setTyping);
  const markAsRead = useMutation(api.conversations.markAsRead);

  const conversations = useQuery(api.conversations.getUserConversations, {
    userId: currentUserId,
  });
  const thisConvo = conversations?.find((c) => c._id === conversationId);
  const otherUser = thisConvo?.otherUsers[0];

  useEffect(() => {
    markAsRead({ conversationId, userId: currentUserId });
  }, [conversationId, currentUserId, markAsRead]);

  useEffect(() => {
    if (isAtBottom && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    } else if (!isAtBottom && messages && messages.length > 0) {
      setShowScrollBtn(true);
    }
  }, [messages, isAtBottom]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    setIsAtBottom(atBottom);
    if (atBottom) setShowScrollBtn(false);
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setIsAtBottom(true);
      setShowScrollBtn(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    setTyping({ conversationId, userId: currentUserId, isTyping: true });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping({ conversationId, userId: currentUserId, isTyping: false });
    }, 2000);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setTyping({ conversationId, userId: currentUserId, isTyping: false });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    await sendMessage({
      conversationId,
      senderId: currentUserId,
      content: input.trim(),
    });
    setInput("");
    setIsAtBottom(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b">
        <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        {otherUser ? (
          <>
            <div className="relative">
              <Avatar className="w-10 h-10">
                <AvatarImage src={otherUser.imageUrl} />
                <AvatarFallback>{otherUser.name[0]}</AvatarFallback>
              </Avatar>
              <span
                className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
                  otherUser.isOnline ? "bg-green-500" : "bg-gray-400"
                }`}
              />
            </div>
            <div>
              <p className="font-semibold text-sm">{otherUser.name}</p>
              <p className="text-xs text-muted-foreground">
                {otherUser.isOnline ? "Online" : "Offline"}
              </p>
            </div>
          </>
        ) : (
          <div className="h-10 w-32 bg-muted animate-pulse rounded" />
        )}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-1"
      >
        {messages === undefined ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
                <div className="h-10 bg-muted animate-pulse rounded-2xl w-48" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <p className="text-sm font-medium">No messages yet</p>
            <p className="text-xs mt-1">Say hello! 👋</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === currentUserId;
            const reactionMap: Record<string, string[]> = {};
            msg.reactions.forEach((r) => {
              if (!reactionMap[r.emoji]) reactionMap[r.emoji] = [];
              reactionMap[r.emoji].push(r.userId);
            });

            return (
              <div
                key={msg._id}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"} group`}
              >
                <div className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                      msg.isDeleted
                        ? "bg-muted text-muted-foreground italic"
                        : isMe
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {msg.isDeleted ? "This message was deleted" : msg.content}
                  </div>

                  {isMe && !msg.isDeleted && (
                    <button
                      onClick={() => deleteMessage({ messageId: msg._id })}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {!msg.isDeleted && (
                  <div className={`flex gap-1 mt-1 flex-wrap ${isMe ? "justify-end" : ""}`}>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() =>
                            toggleReaction({
                              messageId: msg._id,
                              userId: currentUserId,
                              emoji,
                            })
                          }
                          className="text-xs hover:scale-125 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {Object.entries(reactionMap).map(([emoji, users]) => (
                      <button
                        key={emoji}
                        onClick={() =>
                          toggleReaction({
                            messageId: msg._id,
                            userId: currentUserId,
                            emoji,
                          })
                        }
                        className={`text-xs px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                          users.includes(currentUserId)
                            ? "bg-primary/10 border-primary/30"
                            : "bg-muted border-muted-foreground/20"
                        }`}
                      >
                        {emoji} {users.length}
                      </button>
                    ))}
                  </div>
                )}

                <span className="text-xs text-muted-foreground mt-1 px-1">
                  {formatMessageTime(msg._creationTime)}
                </span>
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {typingUsers && typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:300ms]" />
            </div>
            <span className="text-xs">{otherUser?.name} is typing...</span>
          </div>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <div className="absolute bottom-20 right-6">
          <Button size="sm" onClick={scrollToBottom} className="rounded-full shadow-lg gap-1">
            <ChevronDown className="w-4 h-4" />
            New messages
          </Button>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t flex gap-2">
        <Input
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={!input.trim()} size="icon">
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}