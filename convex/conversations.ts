import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getOrCreateConversation = mutation({
  args: {
    currentUserId: v.string(),
    otherUserId: v.string(),
    encryptionKey: v.string(),
  },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("conversations").collect();
    const existing = all.find(
      (c) =>
        !c.isGroup &&
        c.participants.includes(args.currentUserId) &&
        c.participants.includes(args.otherUserId)
    );
    if (existing) return existing._id;

    return await ctx.db.insert("conversations", {
      participants: [args.currentUserId, args.otherUserId],
      isGroup: false,
      lastMessageTime: Date.now(),
      encryptionKey: args.encryptionKey,
    });
  },
});

export const createGroupConversation = mutation({
  args: {
    creatorId: v.string(),
    memberIds: v.array(v.string()),
    groupName: v.string(),
    encryptionKey: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("conversations", {
      participants: [args.creatorId, ...args.memberIds],
      isGroup: true,
      groupName: args.groupName,
      lastMessageTime: Date.now(),
      encryptionKey: args.encryptionKey,
    });
  },
});

export const getUserConversations = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("conversations")
      .withIndex("by_last_message")
      .order("desc")
      .collect();

    const userConvos = all.filter((c) => c.participants.includes(args.userId));

    return Promise.all(
      userConvos.map(async (convo) => {
        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q) =>
            q.eq("conversationId", convo._id)
          )
          .order("desc")
          .first();

        const otherParticipantIds = convo.participants.filter(
          (p) => p !== args.userId
        );

        const otherUsers = await Promise.all(
          otherParticipantIds.map((id) =>
            ctx.db
              .query("users")
              .withIndex("by_clerk_id", (q) => q.eq("clerkId", id))
              .first()
          )
        );

        const readReceipt = await ctx.db
          .query("readReceipts")
          .withIndex("by_conversation_user", (q) =>
            q.eq("conversationId", convo._id).eq("userId", args.userId)
          )
          .first();

        const unreadCount = readReceipt
          ? (
              await ctx.db
                .query("messages")
                .withIndex("by_conversation", (q) =>
                  q.eq("conversationId", convo._id)
                )
                .collect()
            ).filter(
              (m) =>
                m.senderId !== args.userId &&
                m._creationTime > readReceipt.lastReadTime
            ).length
          : (
              await ctx.db
                .query("messages")
                .withIndex("by_conversation", (q) =>
                  q.eq("conversationId", convo._id)
                )
                .collect()
            ).filter((m) => m.senderId !== args.userId).length;

        return {
          ...convo,
          lastMessage,
          otherUsers: otherUsers.filter(Boolean),
          unreadCount,
        };
      })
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

export const getReadReceipts = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("readReceipts")
      .withIndex("by_conversation_user", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .collect();
  },
});

export const getConversationById = query({
  args: { conversationId: v.string() },
  handler: async (ctx, args) => {
    const conversation = await ctx.db
      .query("conversations")
      .filter((q) => q.eq("_id", args.conversationId))
      .first();
    return conversation;
  },
});