"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { generateEncryptionKey, bytesToBase64 } from "@/lib/encryption";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Id } from "../../convex/_generated/dataModel";
import { Check } from "lucide-react";

interface CreateGroupDialogProps {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  onGroupCreated: (id: Id<"conversations">) => void;
}

export default function CreateGroupDialog({
  open,
  onClose,
  currentUserId,
  onGroupCreated,
}: CreateGroupDialogProps) {
  const [groupName, setGroupName] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allUsers = useQuery(api.users.getAllUsers, { currentClerkId: currentUserId });
  const createGroup = useMutation(api.conversations.createGroupConversation);

  const toggleUser = (clerkId: string) => {
    setSelectedIds((prev) =>
      prev.includes(clerkId) ? prev.filter((id) => id !== clerkId) : [...prev, clerkId]
    );
  };

  const handleCreate = async () => {
    if (!groupName.trim() || selectedIds.length < 2) return;
    const encryptionKey = generateEncryptionKey();
    const id = await createGroup({
      creatorId: currentUserId,
      memberIds: selectedIds,
      groupName: groupName.trim(),
      encryptionKey: bytesToBase64(encryptionKey),
    });
    onGroupCreated(id);
    onClose();
    setGroupName("");
    setSelectedIds([]);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Group Chat</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Group name..."
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Select at least 2 members:</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {allUsers?.map((u) => (
              <button
                key={u._id}
                onClick={() => toggleUser(u.clerkId)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={u.imageUrl} />
                  <AvatarFallback>{u.name[0]}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-left text-sm">{u.name}</span>
                {selectedIds.includes(u.clerkId) && (
                  <Check className="w-4 h-4 text-primary" />
                )}
              </button>
            ))}
          </div>
          <Button
            onClick={handleCreate}
            disabled={!groupName.trim() || selectedIds.length < 2}
            className="w-full"
          >
            Create Group ({selectedIds.length} selected)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}