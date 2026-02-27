"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users, Lock } from "lucide-react";
import { Id } from "../../convex/_generated/dataModel";

interface GroupProfileDialogProps {
  open: boolean;
  onClose: () => void;
  conversationId: Id<"conversations">;
  groupName: string;
  participantIds: string[];
}

export default function GroupProfileDialog({
  open,
  onClose,
  conversationId,
  groupName,
  participantIds,
}: GroupProfileDialogProps) {
  // Get all participant details
  const participants = useQuery(api.users.getMultipleUsers, { userIds: participantIds });
  const conversation = useQuery(api.conversations.getConversationById, { conversationId });

  const isEncrypted = conversation?.encryptionKey ? true : false;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Group Info</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Group Header */}
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center text-white">
              <Users className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-semibold">{groupName}</h2>
            <div className="flex items-center justify-center gap-2 mt-2">
              <p className="text-sm text-muted-foreground">
                {participantIds.length} {participantIds.length === 1 ? "member" : "members"}
              </p>
              {isEncrypted && (
                <div className="flex items-center gap-1 text-xs text-green-600">
                  <Lock className="w-3 h-3" />
                  Encrypted
                </div>
              )}
            </div>
          </div>

          {/* Members List */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Members</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {participants ? (
                participants.map((user) => (
                  <div key={user.clerkId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarImage src={user.imageUrl} />
                      <AvatarFallback>{user.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    {user.isOnline && (
                      <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                    )}
                  </div>
                ))
              ) : (
                <div className="flex justify-center py-4">
                  <div className="w-8 h-8 border-2 border-muted-foreground border-t-foreground rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Group Settings Info */}
          <div className="bg-muted p-3 rounded-lg text-xs text-muted-foreground space-y-1">
            <p>• Group created for easier communication</p>
            {isEncrypted && <p>• Messages are end-to-end encrypted</p>}
            <p>• All members can send and receive messages</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
