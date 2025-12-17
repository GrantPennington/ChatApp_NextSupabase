# Chat App

A real-time chat application built with Next.js 15 and Supabase. Features include user authentication, multiple chat rooms, and real-time message updates.

## Features

- User authentication (sign up/sign in)
- Create and join chat rooms
- Real-time messaging with Supabase Realtime
- Responsive design with Tailwind CSS
- Dark mode support
- TypeScript for type safety

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL database, Authentication, Realtime)
- **Deployment**: Ready for Vercel deployment

## Prerequisites

- Node.js 18+ and npm
- A Supabase account (free tier works)

## Setup Instructions

### 1. Clone the repository

```bash
cd chat-app
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready (this may take a few minutes)
3. Go to Project Settings > API
4. Copy your project URL and anon/public key

### 4. Configure environment variables

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

### 5. Set up the database schema

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy the contents of `supabase/schema.sql`
4. Paste it into the SQL Editor and run it
5. This will create all necessary tables, policies, and triggers

### 6. Enable Realtime

1. In your Supabase dashboard, go to Database > Replication
2. Make sure the following tables have Realtime enabled:
   - `messages`
   - `rooms`
   - `room_members`

### 7. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Sign Up**: Create a new account with your email and password
2. **Create a Room**: Click "+ Create Room" to create a new chat room
3. **Join Rooms**: Select any room from the list to join and start chatting
4. **Send Messages**: Type your message and hit Send or press Enter
5. **Real-time Updates**: Messages appear instantly for all users in the room

## Project Structure

```
chat-app/
├── app/
│   ├── auth/              # Authentication page
│   ├── chat/              # Main chat interface
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Landing page
│   └── globals.css        # Global styles
├── components/
│   ├── LogoutButton.tsx   # Logout functionality
│   ├── MessageInput.tsx   # Message input component
│   ├── MessageList.tsx    # Message display component
│   └── RoomList.tsx       # Room selection sidebar
├── lib/
│   └── supabase/          # Supabase client configuration
│       ├── client.ts      # Browser client
│       ├── server.ts      # Server client
│       └── middleware.ts  # Auth middleware
├── types/
│   ├── database.types.ts  # Database type definitions
│   └── index.ts           # General type definitions
├── supabase/
│   └── schema.sql         # Database schema
└── middleware.ts          # Next.js middleware
```

## Database Schema

The application uses four main tables:

- **profiles**: User profiles (extends Supabase auth.users)
- **rooms**: Chat rooms
- **messages**: Chat messages
- **room_members**: Tracks room membership

Row Level Security (RLS) policies ensure users can only access rooms they're members of.

## Key Features Explained

### Real-time Updates

The app uses Supabase Realtime to subscribe to database changes:
- New messages appear instantly
- Room list updates when rooms are created
- No polling required

### Authentication

- Email/password authentication via Supabase Auth
- Automatic profile creation on signup
- Protected routes using Next.js middleware
- Session management with cookies

### Room Management

- Users can create unlimited rooms
- Automatic room membership on creation
- Join any room by clicking on it
- Room creator has special permissions

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the project in Vercel
3. Add environment variables in Vercel project settings
4. Deploy

### Environment Variables for Production

Make sure to add these in your Vercel project settings:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Development Tips

- Use `npm run lint` to check for code issues
- The app uses Turbopack for faster development builds
- Check browser console for real-time subscription status
- Monitor Supabase dashboard for database activity

## Troubleshooting

### Messages not appearing in real-time
- Check that Realtime is enabled for the messages table in Supabase
- Verify your RLS policies allow reading messages
- Check browser console for subscription errors

### Can't create rooms or send messages
- Verify RLS policies are set up correctly
- Check that you're authenticated (refresh the page)
- Look for errors in the browser console

### Authentication issues
- Clear browser cookies and local storage
- Check that your Supabase URL and keys are correct
- Verify email confirmation if required by your Supabase settings

## Future Enhancements

Possible features to add:
- File/image sharing
- User presence (online/offline status)
- Direct messages between users
- Message editing and deletion
- Push notifications
- Message search
- User profiles and avatars
- Typing indicators
- Message reactions

## License

MIT

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.
