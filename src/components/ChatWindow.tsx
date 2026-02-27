"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, ChevronDown, Trash2, Smile, ImagePlus, X, Reply, Check, CheckCheck, Users, Lock, LockOpen, Play, Pause, Volume2 } from "lucide-react";
import { formatLastSeen, formatMessageTime } from "@/lib/formatTime";
import { encryptMessage, decryptMessage, base64ToBytes } from "@/lib/encryption";
import { formatDuration, blobToBase64, base64ToBlob, getAudioDuration } from "@/lib/audioUtils";
import UserProfileDialog from "./UserProfileDialog";
import GroupProfileDialog from "./GroupProfileDialog";
import VoiceRecorder from "./VoiceRecorder";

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

interface MessageAudioProps {
  storageId: Id<"_storage">;
  duration: number;
  encrypted?: boolean;
}

function MessageAudio({ storageId, duration, encrypted = false }: MessageAudioProps) {
  const url = useQuery(api.messages.getAudioUrl, { storageId });
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  console.log('[MessageAudio] Rendering with storageId:', storageId, 'url:', url);

  if (!url) return <div className="w-40 h-10 bg-muted animate-pulse rounded-full" />;

  return (
    <div className="flex items-center gap-2 bg-muted px-4 py-2 rounded-full">
      {encrypted && <Lock className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
      <button
        onClick={() => {
          if (audioRef.current) {
            if (isPlaying) {
              audioRef.current.pause();
            } else {
              audioRef.current.play().catch((err) => {
                console.error('[MessageAudio] Play error:', err);
                setError(err.message || 'Failed to play audio');
              });
            }
          }
        }}
        className="p-1 hover:bg-muted-foreground/10 rounded-full transition"
        title={error ? `Error: ${error}` : ""}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
      </button>
      <audio
        ref={audioRef}
        src={url}
        crossOrigin="anonymous"
        onPlay={() => {
          setIsPlaying(true);
          setError(null);
          console.log('[MessageAudio] Playing');
        }}
        onPause={() => {
          setIsPlaying(false);
          console.log('[MessageAudio] Paused');
        }}
        onEnded={() => {
          setIsPlaying(false);
          console.log('[MessageAudio] Ended');
        }}
        onError={(e) => {
          const errorMsg = `Audio error: ${(e.currentTarget as HTMLAudioElement).error?.message || 'Unknown error'}`;
          setError(errorMsg);
          setIsPlaying(false);
          console.error('[MessageAudio] Error event:', (e.currentTarget as HTMLAudioElement).error);
        }}
        className="hidden"
      />
      <span className="text-xs text-muted-foreground min-w-fit">
        {formatDuration(duration)}
      </span>
    </div>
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
  const [showGroupProfile, setShowGroupProfile] = useState(false);
  const [enableEncryption, setEnableEncryption] = useState(false);
  const [encryptionKey, setEncryptionKey] = useState<string | null>(null);
  const [encryptionError, setEncryptionError] = useState<string | null>(null);
  const [hasEncryptionKey, setHasEncryptionKey] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const messages = useQuery(api.messages.getMessages, { conversationId });
  const typingUsers = useQuery(api.messages.getTypingUsers, { conversationId, currentUserId });
  const readReceipts = useQuery(api.conversations.getReadReceipts, { conversationId });
  const encryptionKeyData = useQuery(api.messages.getConversationEncryptionKey, {
    conversationId,
  });
  const sendMessage = useMutation(api.messages.sendMessage);
  const sendEncryptedMessage = useMutation(api.messages.sendEncryptedMessage);
  const sendVoiceMessage = useMutation(api.messages.sendVoiceMessage);
  const sendEncryptedVoiceMessage = useMutation(api.messages.sendEncryptedVoiceMessage);
  const deleteMessage = useMutation(api.messages.deleteMessage);
  const toggleReaction = useMutation(api.messages.toggleReaction);
  const setTyping = useMutation(api.messages.setTyping);
  const markAsRead = useMutation(api.messages.markAsRead);
  const generateUploadUrl = useMutation(api.messages.generateUploadUrl);
  const sendImageMessage = useMutation(api.messages.sendImageMessage);

  const conversations = useQuery(api.conversations.getUserConversations, { userId: currentUserId });
  const thisConvo = conversations?.find((c) => c._id === conversationId);
  const otherUser = thisConvo?.otherUsers[0];

  // Initialize encryption key on component mount
  useEffect(() => {
    if (encryptionKeyData !== undefined) {
      if (encryptionKeyData?.key && !encryptionKey) {
        setEncryptionKey(encryptionKeyData.key);
        setHasEncryptionKey(true);
        setEnableEncryption(true);
        setEncryptionError(null);
      } else if (!encryptionKeyData?.key) {
        // No encryption key for this conversation (backwards compatibility)
        setHasEncryptionKey(false);
        setEnableEncryption(false);
        setEncryptionKey(null);
      }
    }
  }, [encryptionKeyData, encryptionKey]);

  useEffect(() => {
    markAsRead({ conversationId, userId: currentUserId });
  }, [conversationId, currentUserId, markAsRead]);

  // Cleanup image preview URL on unmount or when clearing preview
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, []);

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

    try {
      if (enableEncryption && encryptionKey) {
        try {
          const { encryptedMessage, nonce } = encryptMessage(input.trim(), encryptionKey);
          await sendEncryptedMessage({
            conversationId,
            senderId: currentUserId,
            encryptedContent: encryptedMessage,
            nonce,
            replyToId: replyTo?.id,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Encryption failed";
          setEncryptionError(message);
          console.error("Encryption error:", err);
          // Fallback to unencrypted
          await sendMessage({
            conversationId,
            senderId: currentUserId,
            content: input.trim(),
            replyToId: replyTo?.id,
          });
        }
      } else {
        await sendMessage({
          conversationId,
          senderId: currentUserId,
          content: input.trim(),
          replyToId: replyTo?.id,
        });
      }

      setInput("");
      setReplyTo(null);
      setIsAtBottom(true);
      setShowEmojiPicker(false);
    } catch (err) {
      console.error("Send error:", err);
    }
  };

  const handleSendVoiceMessage = async (audioBlob: Blob, duration: number) => {
    console.log('[ChatWindow] Voice message received:', { size: audioBlob.size, type: audioBlob.type, duration });
    try {
      setEncryptionError(null);
      const uploadUrl = await generateUploadUrl();
      console.log('[ChatWindow] Got upload URL');
      
      const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": audioBlob.type },
        body: audioBlob,
      });

      if (!result.ok) {
        throw new Error(`Upload failed with status ${result.status}`);
      }

      console.log('[ChatWindow] Fetch response status:', result.status);
      const { storageId } = await result.json();
      console.log('[ChatWindow] Got storage ID:', storageId);

      if (enableEncryption && encryptionKey) {
        try {
          // For voice messages, we'll store the audio on the server
          // Optional: You can encrypt metadata if needed
          await sendEncryptedVoiceMessage({
            conversationId,
            senderId: currentUserId,
            audioStorageId: storageId,
            audioDuration: duration,
            replyToId: replyTo?.id,
          });
          console.log('[ChatWindow] Encrypted voice message sent');
        } catch (err) {
          const message = err instanceof Error ? err.message : "Voice encryption failed";
          setEncryptionError(message);
          console.error("Voice encryption error:", err);
          // Fallback to unencrypted
          await sendVoiceMessage({
            conversationId,
            senderId: currentUserId,
            audioStorageId: storageId,
            audioDuration: duration,
            replyToId: replyTo?.id,
          });
          console.log('[ChatWindow] Fallback to unencrypted voice message sent');
        }
      } else {
        await sendVoiceMessage({
          conversationId,
          senderId: currentUserId,
          audioStorageId: storageId,
          audioDuration: duration,
          replyToId: replyTo?.id,
        });
        console.log('[ChatWindow] Voice message sent');
      }

      setReplyTo(null);
      setIsAtBottom(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send voice message";
      setEncryptionError(message);
      console.error("Voice message error:", err);
    }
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

      if (!result.ok) {
        throw new Error(`Upload failed with status ${result.status}`);
      }

      const { storageId } = await result.json();
      await sendImageMessage({ conversationId, senderId: currentUserId, storageId });
      // Clean up object URL to prevent memory leak
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
      setImagePreview(null);
      setImageFile(null);
      setIsAtBottom(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Image upload failed";
      setEncryptionError(message);
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const cancelImage = () => {
    // Revoke the preview URL to prevent memory leak
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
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
              onClick={() => thisConvo.isGroup ? setShowGroupProfile(true) : setShowProfile(true)}
              className={`flex items-center gap-3 ${thisConvo.isGroup || !thisConvo.isGroup ? "hover:opacity-80 cursor-pointer" : "cursor-default"} transition-opacity`}
            >
              <div className="relative">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={!thisConvo.isGroup ? otherUser?.imageUrl : undefined} />
                  <AvatarFallback>
                    {thisConvo.isGroup ? <Users className="w-5 h-5" /> : (otherUser?.name?.[0] || "?")}
                  </AvatarFallback>
                </Avatar>
                {!thisConvo.isGroup && (
                  <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${otherUser?.isOnline ? "bg-green-500" : "bg-gray-400"}`} />
                )}
              </div>
              <div className="text-left">
                <p className="font-semibold text-sm">
                  {thisConvo.isGroup ? thisConvo.groupName : (otherUser?.name || "Unknown User")}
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
                    <span className="font-medium">{repliedMsg.senderId === currentUserId ? "You" : (otherUser?.name || "User")}</span>
                    <p className="truncate text-muted-foreground">{repliedMsg.isDeleted ? "Deleted message" : repliedMsg.content || "📷 Photo"}</p>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : ""}`}>
                  {msg.isDeleted ? (
                    <div className="max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm bg-muted text-muted-foreground italic">
                      This message was deleted
                    </div>
                  ) : msg.audioStorageId ? (
                    <MessageAudio
                      storageId={msg.audioStorageId}
                      duration={msg.audioDuration || 0}
                      encrypted={msg.isEncrypted}
                    />
                  ) : msg.imageStorageId ? (
                    <MessageImage storageId={msg.imageStorageId} />
                  ) : (
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${isMe ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      <div className="flex items-center gap-2">
                        {msg.isEncrypted && <Lock className="w-3 h-3 flex-shrink-0" />}
                        <span>
                          {msg.isEncrypted && encryptionKey && msg.encryptedContent && msg.encryptionNonce
                            ? (() => {
                                try {
                                  return decryptMessage(
                                    msg.encryptedContent,
                                    msg.encryptionNonce,
                                    encryptionKey
                                  );
                                } catch (err) {
                                  console.error("Decryption error:", err);
                                  return "🔒 Encrypted message";
                                }
                              })()
                            : msg.content}
                        </span>
                      </div>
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
            <span className="text-xs">{(otherUser?.name || "User")} is typing...</span>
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
      )}      {/* Encryption error notification */}
      {encryptionError && (
        <div className="px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20 text-xs text-yellow-700 dark:text-yellow-300">
          ⚠️ {encryptionError}
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t flex gap-2 items-center">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => fileInputRef.current?.click()}
          className="flex-shrink-0"
          disabled={uploading}
          title="Send image"
        >
          <ImagePlus className="w-5 h-5" />
        </Button>

        <VoiceRecorder
          onSendVoiceMessage={handleSendVoiceMessage}
          disabled={uploading}
        />

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          className="flex-shrink-0"
          title="Emoji picker"
        >
          <Smile className="w-5 h-5" />
        </Button>

        <Button
          variant={enableEncryption && hasEncryptionKey ? "default" : "ghost"}
          size="icon"
          onClick={() => hasEncryptionKey && setEnableEncryption(!enableEncryption)}
          disabled={!hasEncryptionKey}
          className="flex-shrink-0"
          title={hasEncryptionKey ? (enableEncryption ? "Encryption enabled (click to disable)" : "Encryption disabled (click to enable)") : "Encryption not available for this conversation"}
        >
          {enableEncryption && hasEncryptionKey ? (
            <Lock className="w-5 h-5" />
          ) : (
            <LockOpen className="w-5 h-5" />
          )}
        </Button>

        <Input
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={replyTo ? `Replying to ${replyTo.senderName}...` : "Type a message..."}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={!input.trim()} size="icon" title="Send message">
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

      {/* Group Profile Dialog */}
      {thisConvo?.isGroup && (
        <GroupProfileDialog
          open={showGroupProfile}
          onClose={() => setShowGroupProfile(false)}
          conversationId={conversationId}
          groupName={thisConvo.groupName || "Group"}
          participantIds={thisConvo.participants}
        />
      )}
    </div>
  );
}