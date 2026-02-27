"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLastSeen } from "@/lib/formatTime";
import { Pencil, Check, X, ImageIcon } from "lucide-react";
import { Id } from "../../convex/_generated/dataModel";

interface UserProfileDialogProps {
  open: boolean;
  onClose: () => void;
  targetClerkId: string;
  currentUserId: string;
}

interface ProfileImageProps {
  storageId: Id<"_storage">;
}

function ProfileImage({ storageId }: ProfileImageProps) {
  const url = useQuery(api.messages.getImageUrl, { storageId });
  if (!url) return <div className="w-20 h-20 bg-muted animate-pulse rounded-lg" />;
  return (
    <img
      src={url}
      alt="shared"
      className="w-20 h-20 object-cover rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
      onClick={() => window.open(url, "_blank")}
    />
  );
}

export default function UserProfileDialog({
  open,
  onClose,
  targetClerkId,
  currentUserId,
}: UserProfileDialogProps) {
  const [editingBio, setEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState("");

  const targetUser = useQuery(api.users.getUserByClerkId, { clerkId: targetClerkId });
  const currentUser = useQuery(api.users.getUserByClerkId, { clerkId: currentUserId });
  const sharedPhotos = useQuery(api.users.getSharedPhotos, {
    userId: currentUserId,
    otherUserId: targetClerkId,
  });
  const updateBio = useMutation(api.users.updateBio);

  const isOwnProfile = targetClerkId === currentUserId;

  const handleEditBio = () => {
    setBioInput(targetUser?.bio || "");
    setEditingBio(true);
  };

  const handleSaveBio = async () => {
    await updateBio({ clerkId: currentUserId, bio: bioInput });
    setEditingBio(false);
  };

  if (!targetUser) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Profile</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 py-2">
          {/* Avatar */}
          <div className="relative">
            <Avatar className="w-20 h-20">
              <AvatarImage src={targetUser.imageUrl} />
              <AvatarFallback className="text-2xl">{targetUser.name[0]}</AvatarFallback>
            </Avatar>
            <span className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-background ${targetUser.isOnline ? "bg-green-500" : "bg-gray-400"}`} />
          </div>

          {/* Name */}
          <div className="text-center">
            <h2 className="text-lg font-semibold">{targetUser.name}</h2>
            <p className="text-sm text-muted-foreground">{targetUser.email}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {targetUser.isOnline ? "🟢 Online" : formatLastSeen(targetUser.lastSeen)}
            </p>
          </div>

          {/* Bio */}
          <div className="w-full bg-muted/30 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Bio</p>
              {isOwnProfile && !editingBio && (
                <button onClick={handleEditBio} className="text-muted-foreground hover:text-primary">
                  <Pencil className="w-3 h-3" />
                </button>
              )}
            </div>

            {editingBio ? (
              <div className="flex gap-2">
                <Input
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Write something about yourself..."
                  className="text-sm h-8"
                  maxLength={120}
                />
                <button onClick={handleSaveBio} className="text-green-500 hover:text-green-600">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => setEditingBio(false)} className="text-muted-foreground hover:text-destructive">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {targetUser.bio || (isOwnProfile ? "Tap the pencil to add a bio..." : "No bio yet.")}
              </p>
            )}
          </div>

          {/* Shared Photos */}
          {!isOwnProfile && (
            <div className="w-full">
              <div className="flex items-center gap-2 mb-2">
                <ImageIcon className="w-4 h-4 text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Shared Photos ({sharedPhotos?.length || 0})
                </p>
              </div>
              {sharedPhotos && sharedPhotos.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {sharedPhotos.slice(0, 9).map((msg) =>
                    msg.imageStorageId ? (
                      <ProfileImage key={msg._id} storageId={msg.imageStorageId} />
                    ) : null
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No shared photos yet
                </p>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}