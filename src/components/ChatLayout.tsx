"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { generateEncryptionKey, bytesToBase64 } from "@/lib/encryption";
import UserSync from "./UserSync";
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";

export default function ChatLayout() {
  const { user } = useUser();
  const [activeConversationId, setActiveConversationId] =
    useState<Id<"conversations"> | null>(null);
  const [showChat, setShowChat] = useState(false);

  const getOrCreate = useMutation(api.conversations.getOrCreateConversation);

  const handleSelectUser = async (otherClerkId: string) => {
    if (!user) return;
    const encryptionKey = generateEncryptionKey();
    const convoId = await getOrCreate({
      currentUserId: user.id,
      otherUserId: otherClerkId,
      encryptionKey: bytesToBase64(encryptionKey),
    });
    setActiveConversationId(convoId);
    setShowChat(true);
  };

  const handleSelectConversation = (id: Id<"conversations">) => {
    setActiveConversationId(id);
    setShowChat(true);
  };

  const handleBack = () => {
    setShowChat(false);
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-background">
      <UserSync />
      {/* Sidebar */}
      <div
        className={`${
          showChat ? "hidden md:flex" : "flex"
        } w-full md:w-80 lg:w-96 flex-col border-r`}
      >
        <Sidebar
          currentUserId={user.id}
          activeConversationId={activeConversationId}
          onSelectUser={handleSelectUser}
          onSelectConversation={handleSelectConversation}
        />
      </div>

      {/* Chat area */}
      <div className={`${showChat ? "flex" : "hidden md:flex"} flex-1 flex-col`}>
        {activeConversationId ? (
          <ChatWindow
            conversationId={activeConversationId}
            currentUserId={user.id}
            onBack={handleBack}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <div className="text-center">
              <p className="text-lg font-medium">Welcome to Tars Chat</p>
              <p className="text-sm mt-1">Select a conversation or find a user to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}