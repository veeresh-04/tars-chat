# Tars Chat

A modern, real-time chat application built with Next.js, React, TypeScript, and Convex backend. Features end-to-end encrypted messaging, voice messages, group chats, and user profiles.

## Features

- **Real-time Messaging**: Instant message delivery with WebSocket support
- **Voice Messages**: Record and send voice messages with playback controls
- **Group Chats**: Create and manage group conversations with multiple participants
- **User Profiles**: View and manage user profiles with bio and avatar
- **Group Profiles**: View group details and member information
- **End-to-End Encryption**: Optional message encryption for privacy
- **Message Reactions**: React to messages with emojis
- **Image Sharing**: Send and view images in conversations
- **Message Replies**: Reply to specific messages with quoted context
- **Read Receipts**: See when messages have been read
- **Online Status**: Real-time online/offline status indicators
- **Theme Support**: Light and dark theme support

## Tech Stack

- **Frontend**: Next.js 16, React, TypeScript, TailwindCSS
- **Backend**: Convex (serverless backend)
- **Authentication**: Clerk
- **Audio Processing**: Web Audio API
- **Encryption**: TweetNaCl.js
- **UI Components**: shadcn/ui

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- Clerk account for authentication
- Convex account for backend

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd tars-chat
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file with:
```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<your-clerk-key>
CLERK_SECRET_KEY=<your-clerk-secret>
NEXT_PUBLIC_CONVEX_URL=<your-convex-url>
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
src/
├── app/                 # Next.js app directory
│   ├── page.tsx        # Main page
│   ├── layout.tsx      # Root layout
│   └── sign-in/        # Authentication pages
├── components/          # React components
│   ├── ChatWindow.tsx   # Main chat interface
│   ├── ChatLayout.tsx   # Chat layout wrapper
│   ├── Sidebar.tsx      # Conversation sidebar
│   ├── VoiceRecorder.tsx # Voice recording component
│   ├── GroupProfileDialog.tsx # Group profile view
│   ├── UserProfileDialog.tsx  # User profile view
│   └── ui/             # shadcn/ui components
├── lib/                 # Utility functions
│   ├── encryption.ts   # Message encryption utilities
│   ├── audioUtils.ts   # Audio processing utilities
│   └── formatTime.ts   # Time formatting utilities
└── middleware.ts       # Authentication middleware

convex/
├── schema.ts          # Database schema
├── users.ts           # User queries and mutations
├── conversations.ts   # Conversation queries and mutations
├── messages.ts        # Message queries and mutations
└── auth.config.ts     # Authentication configuration
```

## Key Features Implementation

### Voice Messages
- Record voice messages up to 5 minutes
- Automatic validation and conversion
- Playback with duration display
- Optional encryption support

### Group Chats
- Create groups with multiple participants
- View group information and member list
- See member online status
- Manage group conversations

### User Profiles
- Display user information and bio
- Show online status
- View shared photos in conversations
- One-click access from chat window

### Message Encryption
- Optional end-to-end encryption per conversation
- Toggle encryption on/off
- Secure key storage in Convex
- Fallback to unencrypted if needed

## Development

### Build
```bash
npm run build
```

### Run Tests
```bash
npm run test
```

### Lint
```bash
npm run lint
```

## Recent Updates

### Group Profile View
- Added `GroupProfileDialog` component for viewing group details
- Display member list with online status
- Show encryption status for group conversations
- Click on group name in chat header to open profile

### Backend Queries
- `getMultipleUsers`: Fetch multiple user details by Clerk IDs
- `getConversationById`: Fetch conversation details including encryption status

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email support@tarschat.com or open an issue on GitHub.
