# UI Guide - Voice Messages & Encryption

## Message Input Bar - New Controls

### Before (Original)
```
[📎 Images] [😊 Emoji] [Text input...] [✉️ Send]
```

### After (Enhanced)
```
[📎 Images] [🎤 Voice] [😊 Emoji] [🔒 Crypto] [Text input...] [✉️ Send]
```

#### New Button 1: 🎤 Voice Recorder
- **Location**: Left side of message input
- **Icon**: Microphone icon
- **Click**: Opens voice recording modal
- **Status**: 
  - Enabled: Normal color
  - Recording: Disabled
  - Error: Disabled

#### New Button 2: 🔒 Encryption Toggle  
- **Location**: Left-center of message input
- **Icon**: Lock icon (filled when enabled)
- **Click**: Toggle encryption on/off
- **Status**:
  - Enabled (Locked): Filled lock icon
  - Disabled: Open lock icon
  - Unavailable: Grayed out
  - Tooltip: Shows key status

---

## Voice Recorder Modal

### State 1: Idle (Initial)
```
┌─────────────────────────────────┐
│   Record Voice Message          │
│                                 │
│  ┌─────────────────────────────┐│
│  │                             ││
│  │    🎙️  START RECORDING      ││
│  │                             ││
│  └─────────────────────────────┘│
│                                 │
│              [Close]            │
└─────────────────────────────────┘
```

### State 2: Recording
```
┌─────────────────────────────────┐
│   Record Voice Message          │
│                                 │
│  ┌─────────────────────────────┐│
│  │  🔴  00:15                   ││
│  │                             ││
│  │  [⏸️ Pause]   [⏹️ Stop]     ││
│  │                             ││
│  └─────────────────────────────┘│
│                                 │
│              [Close]            │
└─────────────────────────────────┘
```

### State 3: Paused
```
┌─────────────────────────────────┐
│   Record Voice Message          │
│                                 │
│  ┌─────────────────────────────┐│
│  │  ⏸️  00:15 (PAUSED)          ││
│  │                             ││
│  │  [▶️ Resume]    [⏹️ Stop]   ││
│  │                             ││
│  └─────────────────────────────┘│
│                                 │
│              [Close]            │
└─────────────────────────────────┘
```

### State 4: Playback
```
┌─────────────────────────────────┐
│   Record Voice Message          │
│                                 │
│  Recording (00:15)              │
│  ┌─────────────────────────────┐│
│  │ [▶️ Play]      00:15        ││
│  │                             ││
│  │ [🗑️ Discard]   [📤 Send]   ││
│  │                             ││
│  └─────────────────────────────┘│
│                                 │
│              [Close]            │
└─────────────────────────────────┘
```

### Error States
```
┌─────────────────────────────────┐
│   Record Voice Message          │
│                                 │
│  ┌─────────────────────────────┐│
│  │  ⚠️ Audio input not available││
│  │  Grant microphone permissions││
│  └─────────────────────────────┘│
│                                 │
│  ┌─────────────────────────────┐│
│  │  🎙️  START RECORDING        │
│  │                             ││
│  └─────────────────────────────┘│
│                                 │
│              [Close]            │
└─────────────────────────────────┘
```

---

## Message Display - Audio Messages

### Unencrypted Voice Message
```
┌──────────────────────────────┐
│ John (10:30 AM)              │
│                              │
│ ┌──────────────────────────┐ │
│ │ [▶️]  00:45             │ │
│ └──────────────────────────┘ │
│ ✓  (seen)                    │
└──────────────────────────────┘
```

### Encrypted Voice Message
```
┌──────────────────────────────┐
│ John (10:30 AM)              │
│                              │
│ ┌──────────────────────────┐ │
│ │ 🔒 [▶️]  00:45          │ │
│ └──────────────────────────┘ │
│ ✓✓ (seen)                    │
└──────────────────────────────┘
```

### Playback Controls
- **Play Button [▶️]**: Starts playback
- **Pause Button [⏸️]**: Appears while playing
- **Duration**: "MM:SS" format
- **Lock Icon 🔒**: Only on encrypted

---

## Message Display - Text Messages

### Unencrypted Text
```
┌──────────────────────────────┐
│ John (10:30 AM)              │
│                              │
│ Hello, how are you?          │
│                              │
│ ✓  (sent, not seen)          │
└──────────────────────────────┘
```

### Encrypted Text
```
┌──────────────────────────────┐
│ John (10:30 AM)              │
│                              │
│ 🔒 Hello, how are you?       │
│                              │
│ ✓✓ (sent and seen)           │
└──────────────────────────────┘
```

### Failed Decryption (Fallback)
```
┌──────────────────────────────┐
│ John (10:30 AM)              │
│                              │
│ 🔒 Encrypted message         │
│                              │
│ ✓✓ (seen)                    │
└──────────────────────────────┘
```

---

## Encryption Toggle States

### Encryption ENABLED (Default)
```
Message Input Bar:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[📎] [🎤] [😊] [🔒 FILLED] [Text...] [Send]
                    ↑
                Encryption ON
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Tooltip: "🔒 Encryption enabled (click to disable)"
Color: Primary color (filled lock)
```

### Encryption DISABLED
```
Message Input Bar:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[📎] [🎤] [😊] [🔓 OUTLINE] [Text...] [Send]
                    ↑
                Encryption OFF
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Tooltip: "🔓 Encryption disabled (click to enable)"
Color: Ghost/muted color (open lock)
```

### Encryption UNAVAILABLE
```
Message Input Bar:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[📎] [🎤] [😊] [🔓 GRAYED] [Text...] [Send]
                    ↑
            Key not loaded
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Tooltip: "⚠️ Encryption unavailable"
Color: Disabled/gray
Status: Button disabled, can't click
```

---

## Error Notification Banner

### Encryption Error
```
┌─────────────────────────────────────┐
│ ⚠️ Encryption key not initialized   │
└─────────────────────────────────────┘
[Message input continues below]
```

### Voice Recording Error
```
┌─────────────────────────────────────┐
│ ⚠️ Audio input not available         │
│   Grant microphone permissions       │
└─────────────────────────────────────┘
[Message input continues below]
```

---

## Full Example Conversation

### Chat History View
```
════════════════════════════════════
      John's Chat  [Online 🟢]
════════════════════════════════════

[Morning Messages]

You (8:30 AM):
📤 Good morning! Hope you're doing well
✓✓ (seen)

John (8:31 AM):
🔒📤 Hey! All good here, you?
✓✓ (seen)

You (8:32 AM):
🔒📤 Same, just working on some stuff
✓ (seen)

[Afternoon - Voice Messages]

You (2:15 PM):
🔒 [▶️] 00:23    ← Voice message, encrypted
✓✓ (seen)

John (2:16 PM):
🔒 [▶️] 00:18    ← Voice message, encrypted
✓✓ (seen)

[Image & Text Mixed]

You (3:00 PM):
🔒📷 [Image preview]    ← Encrypted image
✓ (seen)

You (3:01 PM):
🔒 That's what I was talking about
✓✓ (seen)

John (3:02 PM):
Perfect! Let me try something similar
✓ (sent)

[Latest]

════════════════════════════════════
[📎] [🎤] [😊] [🔒] [Type a message...] [Send]
════════════════════════════════════
```

---

## Navigation & Interaction

### Recording a Message

```
1. User clicks [🎤]
   ↓
2. Modal appears (Idle state)
   ↓
3. User clicks "Start Recording"
   ↓
4. Recording state (timer running, 🔴 indicator)
   ↓
5. User clicks "Stop"
   ↓
6. Playback state (preview with [▶️])
   ↓
7. User click "Send"
   ↓
8. Modal closes, message appears in chat
```

### Sending Encrypted Message

```
1. Check: Is [🔒] filled/enabled?
   ↓
   YES: Proceed with encryption
   NO: Skip to step 3
2. Client encrypts: plaintext → ciphertext + nonce
   ↓
3. Send message (encrypted or plain)
   ↓
4. Server stores in database
   ↓
5. Recipients load and decrypt (if encrypted)
   ↓
6. Display with 🔒 icon (encrypted) or plain
```

---

## Accessibility Features

### Keyboard Shortcuts
- **Enter**: Send message
- **Shift+Enter**: New line
- **Escape**: Close modal/dismiss
- **Tab**: Navigate buttons

### Screen Readers
- All buttons have aria-labels
- Icons have title attributes
- Error messages announced
- Modal has role="dialog"

### Color Indicators
- 🔒 Lock icon (clear visual)
- 🎤 Microphone icon (clear visual)
- 🔴 Recording indicator (distinctive)
- Tooltip hints for each button

---

## Mobile Responsiveness

### On Mobile (iPhone/Android)
```
Landscape 900px:
[📎] [🎤] [😊] [🔒] [Input: 50%] [Send]

Portrait 375px:
[📎] [🎤] 
[😊] [🔒]
[Input: 100%]
[Send: 100%]

Modal behavior:
- Full screen or bottom sheet
- Touch-friendly buttons (44px minimum)
- Keyboard doesn't overlap modal
```

---

## Component Hierarchy

```
ChatWindow
├── Header
│   └── User info + Online status
├── Messages Container
│   ├── MessageAudio (new)
│   │   ├── Audio player [▶️]
│   │   ├── Duration display
│   │   └── Lock icon 🔒
│   ├── MessageImage (existing)
│   └── Text message (enhanced)
│       └── Lock icon 🔒 + decryption
├── TypingIndicator
├── ScrollButton
├── ReplyPreview
├── ImagePreview
├── EmojiPicker
├── ErrorBanner (new)
│   └── Encryption/voice errors
├── InputBar (enhanced)
│   ├── Button: [📎] Images
│   ├── Button: [🎤] Voice (new)
│   ├── Button: [😊] Emoji
│   ├── Button: [🔒] Encryption (new)
│   ├── Input: Message text
│   └── Button: [Send]
└── VoiceRecorder Modal (new)
    ├── Status display
    ├── Controls
    ├── Playback preview
    └── Error handling

UserProfileDialog (existing)
```

---

## Visual Feedback

### Button States

#### Voice Button [🎤]
```
🎤 Default    → Normal color
🎤 Hover      → Slight opacity change
🎤 Disabled   → Grayed out (greyed during recording)
🎤 Loading    → Spinner inside
```

#### Encryption Button [🔒]
```
🔒 Enabled    → Filled lock, primary color
🔓 Disabled   → Open lock, ghost color
🔓 Unavailable → Open lock, grayed (disabled)
🔒 Toggling   → Brief animation
```

### Animations
- Recording indicator pulses 🔴
- Message appears with slide-in
- Loading spinners on send
- Smooth transitions (<200ms)

---

## Performance Indicators

### No Perceivable Lag
- Encryption: <10ms (imperceptible)
- Decryption: <10ms (imperceptible)  
- Audio upload: 1-5s (user sees progress)
- Message display: Instant

### Smooth Interactions
- Recording timer updates 10x/sec
- Playback scrubbing instant
- Message appears within 500ms
- Reactions update instantly

---

## Accessibility Compliance

### WCAG 2.1 Level AA
- ✅ Keyboard navigable
- ✅ Screen reader compatible
- ✅ Color not only indicator
- ✅ Sufficient contrast
- ✅ Touch targets ≥44px
- ✅ Focus indicators visible
- ✅ Error messages clear

---

*UI Guide Complete ✅*
*Visual references for all new features*
*Cross-platform responsive design*
