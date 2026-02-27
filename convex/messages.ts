import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    content: v.string(),
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: args.content,
      isDeleted: false,
      reactions: [],
      messageType: "text",
      isEncrypted: false,
      replyToId: args.replyToId,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});

/**
 * Send an encrypted text message
 * The message content should be pre-encrypted on the client
 */
export const sendEncryptedMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    encryptedContent: v.string(),
    nonce: v.string(),
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    // Validate inputs
    if (!args.encryptedContent || !args.nonce) {
      throw new Error("Invalid encrypted message data");
    }

    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "", // Empty for encrypted messages
      encryptedContent: args.encryptedContent,
      encryptionNonce: args.nonce,
      isDeleted: false,
      reactions: [],
      messageType: "text",
      isEncrypted: true,
      replyToId: args.replyToId,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});

/**
 * Send a voice message
 * Audio is pre-uploaded to storage
 */
export const sendVoiceMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    audioStorageId: v.id("_storage"),
    audioDuration: v.number(),
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    // Validate duration
    if (args.audioDuration <= 0 || args.audioDuration > 300000) {
      // Max 5 minutes
      throw new Error("Invalid audio duration. Must be between 0ms and 5 minutes");
    }

    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "",
      audioStorageId: args.audioStorageId,
      audioDuration: args.audioDuration,
      isDeleted: false,
      reactions: [],
      messageType: "audio",
      isEncrypted: false,
      replyToId: args.replyToId,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});

/**
 * Send an encrypted voice message
 */
export const sendEncryptedVoiceMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    audioStorageId: v.id("_storage"),
    audioDuration: v.number(),
    encryptedContent: v.optional(v.string()),
    nonce: v.optional(v.string()),
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    // Validate duration
    if (args.audioDuration <= 0 || args.audioDuration > 300000) {
      throw new Error("Invalid audio duration. Must be between 0ms and 5 minutes");
    }

    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "",
      audioStorageId: args.audioStorageId,
      audioDuration: args.audioDuration,
      encryptedContent: args.encryptedContent,
      isDeleted: false,
      reactions: [],
      messageType: "audio",
      isEncrypted: !!args.encryptedContent,
      replyToId: args.replyToId,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});

export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("asc")
      .collect();
  },
});

export const deleteMessage = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.messageId, { isDeleted: true, content: "" });
  },
});

export const toggleReaction = mutation({
  args: {
    messageId: v.id("messages"),
    userId: v.string(),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message) return;

    const existing = message.reactions.find(
      (r) => r.emoji === args.emoji && r.userId === args.userId
    );

    const updatedReactions = existing
      ? message.reactions.filter(
          (r) => !(r.emoji === args.emoji && r.userId === args.userId)
        )
      : [...message.reactions, { emoji: args.emoji, userId: args.userId }];

    await ctx.db.patch(args.messageId, { reactions: updatedReactions });
  },
});

export const setTyping = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: v.string(),
    isTyping: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .filter((q) => q.eq(q.field("userId"), args.userId))
      .first();

    if (args.isTyping) {
      if (existing) {
        await ctx.db.patch(existing._id, { updatedAt: Date.now() });
      } else {
        await ctx.db.insert("typingIndicators", {
          conversationId: args.conversationId,
          userId: args.userId,
          updatedAt: Date.now(),
        });
      }
    } else {
      if (existing) await ctx.db.delete(existing._id);
    }
  },
});

export const getTypingUsers = query({
  args: {
    conversationId: v.id("conversations"),
    currentUserId: v.string(),
  },
  handler: async (ctx, args) => {
    const indicators = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .collect();

    const cutoff = Date.now() - 3000;
    return indicators.filter(
      (i) => i.userId !== args.currentUserId && i.updatedAt > cutoff
    );
  },
});

export const markAsRead = mutation({
  args: {
    conversationId: v.id("conversations"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("readReceipts")
      .withIndex("by_conversation_user", (q) =>
        q.eq("conversationId", args.conversationId).eq("userId", args.userId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { lastReadTime: Date.now() });
    } else {
      await ctx.db.insert("readReceipts", {
        conversationId: args.conversationId,
        userId: args.userId,
        lastReadTime: Date.now(),
      });
    }
  },
});

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const sendImageMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "",
      isDeleted: false,
      reactions: [],
      messageType: "image",
      isEncrypted: false,
      imageStorageId: args.storageId,
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});

export const getImageUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.storageId);
  },
});

/**
 * Get audio URL from storage
 */
export const getAudioUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    try {
      console.log('[getAudioUrl] Getting URL for storage ID:', args.storageId);
      const url = await ctx.storage.getUrl(args.storageId);
      console.log('[getAudioUrl] Got URL:', url);
      return url;
    } catch (e) {
      console.error("[getAudioUrl] Error getting audio URL:", e, "for storageId:", args.storageId);
      throw new Error(`Failed to retrieve audio URL: ${e instanceof Error ? e.message : "Unknown error"}`);
    }
  },
});

/**
 * Get encryption key for a conversation
 */
export const getConversationEncryptionKey = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    // Return null if encryption key doesn't exist (for backward compatibility with existing conversations)
    if (!("encryptionKey" in conversation) || !conversation.encryptionKey) {
      return { key: null };
    }

    return { key: conversation.encryptionKey };
  },
});