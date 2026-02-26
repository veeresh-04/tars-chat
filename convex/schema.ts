import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
  clerkId: v.string(),
  name: v.string(),
  email: v.string(),
  imageUrl: v.string(),
  isOnline: v.boolean(),
  lastSeen: v.number(),
  bio: v.optional(v.string()),
}).index("by_clerk_id", ["clerkId"]),

  conversations: defineTable({
    participants: v.array(v.string()), // clerkIds
    isGroup: v.boolean(),
    groupName: v.optional(v.string()),
    lastMessageTime: v.number(),
  }).index("by_last_message", ["lastMessageTime"]),

  messages: defineTable({
  conversationId: v.id("conversations"),
  senderId: v.string(),
  content: v.string(),
  isDeleted: v.boolean(),
  reactions: v.array(
    v.object({ emoji: v.string(), userId: v.string() })
  ),
  imageStorageId: v.optional(v.id("_storage")),
  replyToId: v.optional(v.id("messages")),
}).index("by_conversation", ["conversationId"]),

  typingIndicators: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(),
    updatedAt: v.number(),
  }).index("by_conversation", ["conversationId"]),

  readReceipts: defineTable({
    conversationId: v.id("conversations"),
    userId: v.string(),
    lastReadTime: v.number(),
  }).index("by_conversation_user", ["conversationId", "userId"]),
});