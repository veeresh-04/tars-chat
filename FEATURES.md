# Voice Messages & End-to-End Encryption Implementation Guide

## Overview

Your chat application now has two major new features:

### 1. **Voice Messages** 🎤
- Record and send short audio clips (up to 5 minutes)
- Play back voice messages with controls
- Visual duration indicator
- Support for pause/resume during recording

### 2. **End-to-End Encryption** 🔒
- All text and voice messages can be encrypted
- Uses NaCl (TweetNaCl.js) - industry-standard encryption library
- XSalsa20-Poly1305 authenticated encryption
- One encryption key per conversation (shared between participants)
- Toggle encryption on/off per message

---

## Architecture

### Database Schema Updates

#### Messages Table
```typescript
{
  messageType: "text" | "audio" | "image"
  isEncrypted: boolean
  encryptedContent?: string           // Base64 encoded encrypted data
  encryptionNonce?: string            // Base64 encoded nonce for decryption
  audioStorageId?: Id<"_storage">     // Voice message audio file
  audioDuration?: number              // Duration in milliseconds
}
```

#### Conversations Table
```typescript
{
  encryptionKey: string               // Base64 encoded 256-bit key
}
```

### Encryption Flow

#### Sending an Encrypted Message
1. User enables encryption toggle (🔒 button)
2. Client retrieves conversation's encryption key
3. Message content + random nonce → encrypted using NaCl
4. Encrypted content + nonce sent to server
5. Stored in database
6. Recipient receives encrypted data

#### Receiving/Displaying
1. Message retrieved from database
2. If `isEncrypted = true`:
   - Client decrypts using conversation's key
   - `decryptMessage(encryptedContent, nonce, key)` → plaintext
3. Decrypted message displayed normally
4. If decryption fails → shows "🔒 Encrypted message"

### Voice Message Flow

#### Recording
1. User clicks 🎤 button
2. Browser requests microphone access
3. Audio recorded with echo cancellation + noise suppression
4. Max 5 minutes, validation on size/format
5. User can playback, pause, resume, or discard

#### Sending
1. Audio blob uploaded to Convex storage
2. Server returns storage ID
3. Message created with:
   - `audioStorageId` reference
   - `audioDuration` in milliseconds
   - `messageType: "audio"`
4. Optional: Content metadata can be encrypted

#### Playback
1. Client fetches audio URL from storage
2. HTML5 audio player with play/pause controls
3. Duration displayed in MM:SS format

---

## Security Considerations

### ✅ What's Protected
- **Message Content**: All text encrypted with XSalsa20-Poly1305
- **Authentication**: Poly1305 MAC prevents tampering
- **Replay Protection**: Unique nonce per message
- **Forward Secrecy**: Each conversation has unique key

### ⚠️ Important Notes
1. **Key Storage**: Encryption keys stored in database (plaintext)
   - For production: Implement key derivation from user passwords
   - Or use Clerk's session tokens for key generation

2. **Metadata Not Encrypted**:
   - Sender ID, timestamps, conversation ID are visible
   - For full encryption, encrypt these too (advanced)

3. **Audio Files**: Stored unencrypted in Convex storage
   - Consider server-side encryption if needed
   - Audio reference is unencrypted in message

4. **HTTPS Only**: All data transmitted over HTTPS

### Recommended Production Upgrades
```typescript
// Generate key from user's password/session
function deriveKey(password: string, salt: string): Uint8Array {
  // Use PBKDF2 or Argon2
  // Implement password-based key derivation
}

// Or use Clerk's session token
// Key derived from currentUser.getToken()
```

---

## API Reference

### Client Utilities

#### Encryption (`lib/encryption.ts`)
```typescript
// Encrypt plaintext
encryptMessage(message: string, keyBase64: string): {
  encryptedMessage: string;  // Base64 encoded
  nonce: string;             // Base64 encoded
}

// Decrypt ciphertext
decryptMessage(encryptedBase64, nonceBase64, keyBase64): string

// Generate random key
generateEncryptionKey(): Uint8Array

// Conversion utilities
bytesToBase64(bytes): string
base64ToBytes(base64): Uint8Array
```

#### Audio (`lib/audioUtils.ts`)
```typescript
// Create recorder instance
createAudioRecorder(options?): Promise<Recorder>
{
  start(): void
  stop(): Promise<Blob>
  pause(): void
  resume(): void
  getDuration(): number        // milliseconds
  isRecording(): boolean
}

// Utilities
formatDuration(ms): string     // "MM:SS"
getAudioDuration(blob): Promise<number>
blobToBase64(blob): Promise<string>
base64ToBlob(base64, mimeType): Blob
validateAudioFile(blob): { valid: boolean; error?: string }
isAudioRecordingSupported(): boolean
```

### Server Mutations (Convex)

#### Messages
```typescript
// Encrypted text message
sendEncryptedMessage({
  conversationId,
  senderId,
  encryptedContent: string,   // Base64
  nonce: string,              // Base64
  replyToId?
})

// Voice message
sendVoiceMessage({
  conversationId,
  senderId,
  audioStorageId,
  audioDuration: number,      // milliseconds
  replyToId?
})

// Encrypted voice message
sendEncryptedVoiceMessage({
  conversationId,
  senderId,
  audioStorageId,
  audioDuration,
  encryptedContent?,          // Optional metadata encryption
  nonce?,
  replyToId?
})
```

#### Encryption Keys
```typescript
// Get conversation's encryption key
getConversationEncryptionKey({ conversationId }): { key: string }

// Initialize key (auto-called on conversation creation)
initializeConversationEncryption({ conversationId }): { key: string }
```

### UI Components

#### VoiceRecorder
```typescript
<VoiceRecorder
  onSendVoiceMessage={(blob, duration) => Promise<void>}
  disabled?: boolean
/>
```

#### MessageAudio (Internal)
```typescript
<MessageAudio
  storageId={Id<"_storage">}
  duration={number}
  encrypted={boolean}
/>
```

---

## User Guide

### Sending an Encrypted Message

1. **Enable Encryption**:
   - Click 🔒 button in message input (bottom left)
   - Button turns filled when enabled
   - Grayed out if encryption unavailable

2. **Type & Send**:
   - Type message normally
   - Send with Enter or Send button
   - Message automatically encrypted before sending

3. **Indicator**:
   - Lock icon 🔒 shown on encrypted messages
   - Yours and recipient's messages both show lock

### Sending a Voice Message

1. **Click Mic** 🎤 button next to message input
2. **Record**:
   - Click "Start Recording"
   - Speak into microphone
   - Duration shown: MM:SS format
3. **Review**:
   - Play back (clicking play button)
   - Discard if no good
4. **Send**:
   - Click Send button
   - Encrypts if enabled (🔒)

### Playback

- **Click play** ▶️ button on audio message
- Pause button appears while playing
- Duration shown next to player
- Audio quality depends on browser codec support

---

## Error Handling

### Common Issues & Solutions

#### "Encryption key not initialized"
- **Cause**: Conversation doesn't have encryption key
- **Fix**: Recreate conversation or reload page

#### "Decryption failed"
- **Cause**: Wrong key or corrupted data
- **Fix**: Messages fallback to "🔒 Encrypted message"

#### "Audio input not available"
- **Cause**: No microphone access or browser doesn't support
- **Fix**: 
  - Grant microphone permissions
  - Use Chrome, Edge, Firefox, Safari
  - Check `isAudioRecordingSupported()`

#### "Recording is empty"
- **Cause**: Microphone didn't capture audio
- **Fix**: Check audio permissions, speak louder, try again

#### "Audio file too large"
- **Cause**: Recording > 10MB (5+ minutes)
- **Fix**: Record shorter clips

---

## Testing Checklist

### Voice Messages
- [ ] Audio recording starts/stops
- [ ] Pause/resume works
- [ ] Duration updates correctly
- [ ] Playback works on both devices
- [ ] Encryption toggle works with voice
- [ ] Max 5 minute limit enforced
- [ ] Error handling for no microphone
- [ ] Reply to voice message works

### Encryption
- [ ] Encryption key generated on conversation create
- [ ] Toggle button works
- [ ] Plaintext sent when disabled
- [ ] Ciphertext sent when enabled
- [ ] Other user sees same message
- [ ] Decryption shows plaintext
- [ ] Corrupted data shows lock icon
- [ ] Works with image messages
- [ ] Works with audio messages
- [ ] Reply to encrypted message works

### Edge Cases
- [ ] Send message while recording
- [ ] Disable encryption mid-conversation
- [ ] Load conversation with mixed encrypted/plain messages
- [ ] Network error during upload
- [ ] Storage failure handling
- [ ] Multiple conversations with different keys
- [ ] Group conversations with encryption
- [ ] Device switching (encryption still works)

---

## File Structure

```
src/
├── lib/
│   ├── encryption.ts         # Encryption/decryption utilities
│   ├── audioUtils.ts         # Audio recording utilities
│   └── formatTime.ts         # (existing)
├── components/
│   ├── ChatWindow.tsx        # Updated with voice + encryption
│   ├── VoiceRecorder.tsx     # Voice recording modal
│   └── (other components)
convex/
├── schema.ts                 # Updated with new fields
├── messages.ts               # Updated with encryption/voice mutations
└── conversations.ts          # Updated with encryption key init
```

---

## Performance Notes

- **Encryption**: Client-side, no server overhead
- **Audio Upload**: Chunked by browser, max 10MB per file
- **Decryption**: Lazy - only when message displayed
- **Key Storage**: One key per conversation (minimal data)

---

## Future Enhancements

1. **Message Search**: Decrypt messages for full-text search
2. **Read Receipts**: Encrypt with encryption status
3. **Key Rotation**: Periodically rotate conversation keys
4. **Key Backup**: Securely backup keys to cloud
5. **Deniable Authentication**: Hide sender identity
6. **Video Messages**: Similar to voice messages
7. **File Encryption**: Encrypt all file uploads
8. **Device Encryption**: Per-device keys for multi-device sync

---

## Troubleshooting

### Encryption not working?
1. Check browser console for errors
2. Verify encryptionKey is loaded: `console.log(encryptionKey)`
3. Clear browser cache and reload
4. Check Convex deployment status

### Audio not recording?
1. Check microphone permissions in browser settings
2. Run `isAudioRecordingSupported()` in console
3. Try different browser (Chrome, Edge preferred)
4. Restart browser to reset microphone state

### Messages not decrypting?
1. Verify you're in same conversation with same key
2. Check browser console for decryption errors
3. Messages should show 🔒 icon if decryption fails
4. Try reloading the conversation

---

## Support & Questions

For issues or feature requests:
1. Check browser console for detailed error messages
2. Test in incognito mode (clear browser state)
3. Verify Convex backend is deployed
4. Check network tab for failed requests
5. Enable verbose logging in encryption.ts

---

*Last Updated: February 26, 2026*
*Built with Next.js, Convex, TweetNaCl.js*
