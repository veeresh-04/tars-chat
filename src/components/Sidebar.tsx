"use client";

import { useState } from "react";
import { useUser, UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useTheme } from "next-themes";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Search, MessageSquare, Moon, Sun, Users } from "lucide-react";
import { formatMessageTime, formatLastSeen } from "@/lib/formatTime";
import CreateGroupDialog from "./CreateGroupDialog";

interface SidebarProps {
  currentUserId: string;
  activeConversationId: Id<"conversations"> | null;
  onSelectUser: (clerkId: string) => void;
  onSelectConversation: (id: Id<"conversations">) => void;
}

export default function Sidebar({
  currentUserId,
  activeConversationId,
  onSelectUser,
  onSelectConversation,
}: SidebarProps) {
  const [search, setSearch] = useState("");
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const { theme, setTheme } = useTheme();

  const allUsers = useQuery(api.users.getAllUsers, { currentClerkId: currentUserId });
  const conversations = useQuery(api.conversations.getUserConversations, { userId: currentUserId });

  const filteredUsers = (allUsers || []).filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  const showUserSearch = search.trim().length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          <div>
            <span className="font-semibold text-lg">Tars Chat</span>
            <p className="text-xs text-muted-foreground">by Veeresh</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowGroupDialog(true)}
            title="Create group chat"
          >
            <Users className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title="Toggle dark mode"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {showUserSearch ? (
          <div>
            <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Users
            </p>
            {filteredUsers.length === 0 ? (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                No users found for "{search}"
              </div>
            ) : (
              filteredUsers.map((u) => (
                <button
                  key={u._id}
                  onClick={() => onSelectUser(u.clerkId)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="relative">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={u.imageUrl} />
                      <AvatarFallback>{u.name[0]}</AvatarFallback>
                    </Avatar>
                    <span
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
                        u.isOnline ? "bg-green-500" : "bg-gray-400"
                      }`}
                    />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{u.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {u.isOnline ? "Online" : formatLastSeen(u.lastSeen)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div>
            <p className="px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Messages
            </p>
            {conversations === undefined ? (
              <div className="space-y-1 px-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg">
                    <div className="w-10 h-10 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted animate-pulse rounded w-24" />
                      <div className="h-3 bg-muted animate-pulse rounded w-36" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-4 py-12 text-center text-muted-foreground">
                <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">No conversations yet</p>
                <p className="text-xs mt-1">Search for a user above to start chatting</p>
              </div>
            ) : (
              conversations.map((convo) => {
                const displayName = convo.isGroup
                  ? convo.groupName
                  : convo.otherUsers[0]?.name || "Unknown";
                const displayImage = convo.otherUsers[0]?.imageUrl;
                const isOnline = !convo.isGroup && convo.otherUsers[0]?.isOnline;
                const isActive = convo._id === activeConversationId;

                return (
                  <button
                    key={convo._id}
                    onClick={() => onSelectConversation(convo._id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left ${
                      isActive ? "bg-muted" : ""
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      <Avatar className="w-11 h-11">
                        <AvatarImage src={displayImage} />
                        <AvatarFallback>
                          {convo.isGroup ? <Users className="w-5 h-5" /> : displayName?.[0] || "?"}
                        </AvatarFallback>
                      </Avatar>
                      {!convo.isGroup && (
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
                            isOnline ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm truncate">{displayName}</p>
                        {convo.lastMessage && (
                          <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
                            {formatMessageTime(convo.lastMessage._creationTime)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground truncate">
                          {convo.lastMessage
                            ? convo.lastMessage.isDeleted
                              ? "This message was deleted"
                              : convo.lastMessage.audioStorageId
                              ? "🎤 Voice message"
                              : convo.lastMessage.imageStorageId
                              ? "📷 Photo"
                              : convo.lastMessage.content || "📷 Photo"
                            : "No messages yet"}
                        </p>
                        {convo.unreadCount > 0 && (
                          <Badge className="ml-2 flex-shrink-0 h-5 min-w-5 text-xs">
                            {convo.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <CreateGroupDialog
        open={showGroupDialog}
        onClose={() => setShowGroupDialog(false)}
        currentUserId={currentUserId}
        onGroupCreated={(id: Id<"conversations">) => {
          onSelectConversation(id);
          setShowGroupDialog(false);
        }}
      />
    </div>
  );
}