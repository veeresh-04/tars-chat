"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, ChevronDown, Trash2, Smile, ImagePlus, X, Reply, Check, CheckCheck, Users } from "lucide-react";
import { formatLastSeen, formatMessageTime } from "@/lib/formatTime";
import UserProfileDialog from "./UserProfileDialog";

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢"];
const EMOJI_PICKER = [
  "😀","😂","😍","🥰","😎","🤔","😅","🙏","🔥","✨",
  "🎉","💯","👏","🫡","😭","😤","🥹","😇","🤩","😏",
  "👀","💀","🫶","❤️","💙","💚","💛","🖤","🤝","👋",
  "🍕","🎮","🏆","🚀","🌟","💡","📸","🎵","🌈","⚡"
];

interface MessageImageProps {
  storageId: Id<"_storage">;
}

function MessageImage({ storageId }: MessageImageProps) {
  const url = useQuery(api.messages.getImageUrl, { storageId });
  if (!url) return <div className="w-48 h-32 bg-muted animate-pulse rounded-lg" />;
  return (
    <img
      src={url}
      alt="shared image"
      className="max-w-xs max-h-64 rounded-lg object-cover cursor-pointer"
      onClick={() => window.open(url, "_blank")}
    />
  );
}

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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: Id<"messages">; content: string; senderName: string } | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const messages = useQuery(api.messages.getMessages, { conversationId });
  const typingUsers = useQuery(api.messages.getTypingUsers, { conversationId, currentUserId });
  const readReceipts = useQuery(api.conversations.getReadReceipts, { conversationId });
  const sendMessage = useMutation(api.messages.sendMessage);
  const deleteMessage = useMutation(api.messages.deleteMessage);
  const toggleReaction = useMutation(api.messages.toggleReaction);
  const setTyping = useMutation(api.messages.setTyping);
  const markAsRead = useMutation(api.conversations.markAsRead);
  const generateUploadUrl = useMutation(api.messages.generateUploadUrl);
  const sendImageMessage = useMutation(api.messages.sendImageMessage);

  const conversations = useQuery(api.conversations.getUserConversations, { userId: currentUserId });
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
      replyToId: replyTo?.id,
    });
    setInput("");
    setReplyTo(null);
    setIsAtBottom(true);
    setShowEmojiPicker(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === "Escape") setReplyTo(null);
  };

  const handleEmojiClick = (emoji: string) => {
    setInput((prev) => prev + emoji);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageSend = async () => {
    if (!imageFile) return;
    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": imageFile.type },
        body: imageFile,
      });
      const { storageId } = await result.json();
      await sendImageMessage({ conversationId, senderId: currentUserId, storageId });
      setImagePreview(null);
      setImageFile(null);
      setIsAtBottom(true);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
    }
  };

  const cancelImage = () => {
    setImagePreview(null);
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const messagesMap = new Map(messages?.map((m) => [m._id, m]));

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b">
        <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        {thisConvo ? (
          <>
            <button
              onClick={() => !thisConvo.isGroup && setShowProfile(true)}
              className={`flex items-center gap-3 ${!thisConvo.isGroup ? "hover:opacity-80 cursor-pointer" : "cursor-default"} transition-opacity`}
            >
              <div className="relative">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={!thisConvo.isGroup ? otherUser?.imageUrl : undefined} />
                  <AvatarFallback>
                    {thisConvo.isGroup ? <Users className="w-5 h-5" /> : otherUser?.name[0]}
                  </AvatarFallback>
                </Avatar>
                {!thisConvo.isGroup && (
                  <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${otherUser?.isOnline ? "bg-green-500" : "bg-gray-400"}`} />
                )}
              </div>
              <div className="text-left">
                <p className="font-semibold text-sm">
                  {thisConvo.isGroup ? thisConvo.groupName : otherUser?.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {thisConvo.isGroup
                    ? `${thisConvo.participants.length} members`
                    : otherUser?.isOnline
                    ? "Online"
                    : otherUser?.lastSeen
                    ? formatLastSeen(otherUser.lastSeen)
                    : "Offline"}
                </p>
              </div>
            </button>
          </>
        ) : (
          <div className="h-10 w-32 bg-muted animate-pulse rounded" />
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto p-4 space-y-1">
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
            const repliedMsg = msg.replyToId ? messagesMap.get(msg.replyToId) : null;
            const isSeen = readReceipts?.some(
              (r) => r.userId !== currentUserId && r.lastReadTime >= msg._creationTime
            );

            return (
              <div key={msg._id} className={`flex flex-col ${isMe ? "items-end" : "items-start"} group`}>
                {/* Reply preview */}
                {repliedMsg && (
                  <div className={`text-xs px-3 py-1 mb-1 rounded-lg border-l-2 border-primary bg-muted/50 max-w-xs truncate ${isMe ? "self-end" : "self-start"}`}>
                    <span className="font-medium">{repliedMsg.senderId === currentUserId ? "You" : otherUser?.name}</span>
                    <p className="truncate text-muted-foreground">{repliedMsg.isDeleted ? "Deleted message" : repliedMsg.content || "📷 Photo"}</p>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                  {msg.isDeleted ? (
                    <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm bg-muted text-muted-foreground italic">
                      This message was deleted
                    </div>
                  ) : msg.imageStorageId ? (
                    <MessageImage storageId={msg.imageStorageId} />
                  ) : (
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${isMe ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {msg.content}
                    </div>
                  )}

                  {!msg.isDeleted && (
                    <div className={`opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 ${isMe ? "flex-row-reverse" : ""}`}>
                      <button
                        onClick={() => setReplyTo({
                          id: msg._id,
                          content: msg.content || "📷 Photo",
                          senderName: msg.senderId === currentUserId ? "You" : otherUser?.name || "User",
                        })}
                        className="p-1 text-muted-foreground hover:text-primary"
                      >
                        <Reply className="w-3 h-3" />
                      </button>
                      {isMe && (
                        <button
                          onClick={() => deleteMessage({ messageId: msg._id })}
                          className="p-1 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {!msg.isDeleted && (
                  <div className={`flex gap-1 mt-1 flex-wrap ${isMe ? "justify-end" : ""}`}>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => toggleReaction({ messageId: msg._id, userId: currentUserId, emoji })}
                          className="text-xs hover:scale-125 transition-transform"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    {Object.entries(reactionMap).map(([emoji, users]) => (
                      <button
                        key={emoji}
                        onClick={() => toggleReaction({ messageId: msg._id, userId: currentUserId, emoji })}
                        className={`text-xs px-2 py-0.5 rounded-full border flex items-center gap-1 ${users.includes(currentUserId) ? "bg-primary/10 border-primary/30" : "bg-muted border-muted-foreground/20"}`}
                      >
                        {emoji} {users.length}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1 mt-1 px-1">
                  <span className="text-xs text-muted-foreground">
                    {formatMessageTime(msg._creationTime)}
                  </span>
                  {isMe && !msg.isDeleted && (
                    isSeen
                      ? <CheckCheck className="w-3 h-3 text-blue-500" />
                      : <Check className="w-3 h-3 text-muted-foreground" />
                  )}
                </div>
              </div>
            );
          })
        )}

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

      {/* Scroll button */}
      {showScrollBtn && (
        <div className="absolute bottom-20 right-6">
          <Button size="sm" onClick={scrollToBottom} className="rounded-full shadow-lg gap-1">
            <ChevronDown className="w-4 h-4" />
            New messages
          </Button>
        </div>
      )}

      {/* Reply preview bar */}
      {replyTo && (
        <div className="px-4 py-2 border-t flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <Reply className="w-4 h-4 text-primary" />
            <div>
              <p className="text-xs font-medium text-primary">{replyTo.senderName}</p>
              <p className="text-xs text-muted-foreground truncate max-w-xs">{replyTo.content}</p>
            </div>
          </div>
          <button onClick={() => setReplyTo(null)} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Image preview */}
      {imagePreview && (
        <div className="px-4 py-2 border-t flex items-center gap-3">
          <img src={imagePreview} alt="preview" className="h-20 w-20 object-cover rounded-lg" />
          <div className="flex gap-2">
            <Button onClick={handleImageSend} disabled={uploading} size="sm">
              {uploading ? "Sending..." : "Send Photo"}
            </Button>
            <Button onClick={cancelImage} variant="ghost" size="sm">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Emoji picker */}
      {showEmojiPicker && (
        <div className="absolute bottom-16 left-4 bg-background border rounded-xl shadow-lg p-3 grid grid-cols-10 gap-1 z-10">
          {EMOJI_PICKER.map((emoji) => (
            <button
              key={emoji}
              onClick={() => handleEmojiClick(emoji)}
              className="text-xl hover:scale-125 transition-transform p-1"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t flex gap-2 items-center">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
        <Button variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} className="flex-shrink-0">
          <ImagePlus className="w-5 h-5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setShowEmojiPicker((prev) => !prev)} className="flex-shrink-0">
          <Smile className="w-5 h-5" />
        </Button>
        <Input
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={replyTo ? `Replying to ${replyTo.senderName}...` : "Type a message..."}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={!input.trim()} size="icon">
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {/* User Profile Dialog */}
      {!thisConvo?.isGroup && otherUser && (
        <UserProfileDialog
          open={showProfile}
          onClose={() => setShowProfile(false)}
          targetClerkId={otherUser.clerkId}
          currentUserId={currentUserId}
        />
      )}
    </div>
  );
}