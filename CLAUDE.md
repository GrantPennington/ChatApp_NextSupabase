# CLAUDE.md - Project Context for AI Assistant

## Project Overview

This is a **real-time chat application** built with Next.js 15 and Supabase. It supports multiple users, chat rooms, and instant messaging with WebSocket-based real-time updates.

**Status**: ✅ **FULLY WORKING** - Core features implemented and tested with real-time messaging working across multiple users.

## Tech Stack & Architecture

### Frontend
- **Next.js 15** (App Router) - React framework
- **React 19** - UI library
- **TypeScript** - Type safety throughout
- **Tailwind CSS** - Styling and responsive design

### Backend
- **Supabase** - Backend-as-a-Service
  - PostgreSQL database
  - Authentication (email/password)
  - Realtime subscriptions (WebSocket)
  - Row Level Security (RLS) policies

### Key Architecture Decisions

1. **App Router over Pages Router**: Using Next.js 15's App Router for better performance and server components
2. **Client Components for Real-time**: Chat UI uses 'use client' for Supabase Realtime subscriptions
3. **SSR for Auth**: Middleware handles authentication checks server-side
4. **Automatic Room Joining**: Users auto-join rooms when they click on them
5. **Profile Auto-creation**: Database trigger creates user profile on signup

## Project Structure

```
chat-app/
├── app/                        # Next.js App Router
│   ├── auth/page.tsx          # Login/signup page (client component)
│   ├── chat/page.tsx          # Main chat interface (client component)
│   ├── layout.tsx             # Root layout with metadata
│   ├── page.tsx               # Landing page with CTA
│   └── globals.css            # Tailwind styles
│
├── components/                 # Reusable React components
│   ├── LogoutButton.tsx       # Handles sign out
│   ├── MessageInput.tsx       # Message compose + send
│   ├── MessageList.tsx        # Displays messages with auto-scroll
│   └── RoomList.tsx           # Sidebar with rooms + create form
│
├── lib/supabase/              # Supabase client configuration
│   ├── client.ts              # Browser client (for 'use client' components)
│   ├── server.ts              # Server client (for server components/actions)
│   └── middleware.ts          # Auth helpers for middleware
│
├── types/                      # TypeScript definitions
│   ├── database.types.ts      # Generated from Supabase schema
│   └── index.ts               # App-level types (User, Room, Message)
│
├── supabase/
│   └── schema.sql             # Complete DB schema with RLS policies
│
└── middleware.ts              # Next.js middleware for auth protection
```

## Database Schema

### Tables

1. **profiles** (extends auth.users)
   - `id` (UUID, references auth.users)
   - `username` (TEXT, unique)
   - `avatar_url` (TEXT, nullable)
   - `created_at`, `updated_at` (TIMESTAMPTZ)

2. **rooms**
   - `id` (UUID)
   - `name` (TEXT)
   - `description` (TEXT, nullable)
   - `created_by` (UUID, references profiles)
   - `created_at`, `updated_at` (TIMESTAMPTZ)

3. **messages**
   - `id` (UUID)
   - `room_id` (UUID, references rooms)
   - `user_id` (UUID, references profiles)
   - `content` (TEXT)
   - `created_at` (TIMESTAMPTZ)

4. **room_members** (join table)
   - `id` (UUID)
   - `room_id` (UUID)
   - `user_id` (UUID)
   - `joined_at` (TIMESTAMPTZ)
   - Unique constraint on (room_id, user_id)

### Row Level Security (RLS)

- **Profiles**: Public read, users can insert/update their own
- **Rooms**: Public read, authenticated users can create, creators can update/delete
- **Messages**: Only visible to room members, members can insert, users can delete own
- **Room Members**: Public read (corrected from recursive policy), users can join/leave

**IMPORTANT NOTE**: The initial schema had a recursive RLS policy on `room_members` that caused infinite recursion. This was fixed by changing the SELECT policy to allow public read access:

```sql
-- CORRECTED POLICY (use this):
CREATE POLICY "Room members are viewable by everyone"
    ON public.room_members FOR SELECT
    USING (true);

-- DO NOT USE (causes infinite recursion):
CREATE POLICY "Room members are viewable by room members"
    ON public.room_members FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.room_members AS rm
            WHERE rm.room_id = room_members.room_id
            AND rm.user_id = auth.uid()
        )
    );
```

### Database Triggers

- `on_auth_user_created`: Auto-creates profile when user signs up
- `on_profile_updated` / `on_room_updated`: Auto-updates `updated_at` timestamp

### Realtime Publications

- `messages` - For instant message delivery
- `rooms` - For room list updates
- `room_members` - For membership changes

## Authentication Flow

1. User visits `/auth` page
2. Signs up or signs in with email/password
3. Supabase creates auth.users record
4. Database trigger creates profile record
5. Middleware checks auth on protected routes
6. Redirects to `/chat` on success, `/auth` on failure

## Real-time Implementation

### Message Updates (app/chat/page.tsx:115-142)

```typescript
const messagesChannel = supabase
  .channel(`room-${currentRoom.id}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'messages',
    filter: `room_id=eq.${currentRoom.id}`
  }, async (payload) => {
    // Fetch user profile and add to messages
  })
  .subscribe()
```

### Room Updates (app/chat/page.tsx:73-92)

Subscribes to all room changes (INSERT, UPDATE, DELETE) to keep room list synchronized.

## Current Features

✅ User authentication (email/password)
✅ User profiles with auto-creation
✅ Create chat rooms
✅ Join rooms automatically
✅ Send/receive messages in real-time
✅ Multiple rooms support
✅ Responsive UI with dark mode
✅ Protected routes with middleware
✅ Row-level security on all tables
✅ Auto-scroll to latest messages

## Environment Variables Required

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

See `.env.example` for template.

## Important Code Patterns

### Using Supabase Clients

- **Client components** (`'use client'`): Use `lib/supabase/client.ts`
- **Server components/actions**: Use `lib/supabase/server.ts`
- **Middleware**: Use `lib/supabase/middleware.ts`

### Type Safety

- Import types from `@/types` for app-level types (User, Room, Message)
- Import `Database` type from `@/types/database.types` for Supabase client
- All Supabase clients are typed: `createClient<Database>()`

### Real-time Subscriptions

Always clean up subscriptions in useEffect:

```typescript
return () => {
  supabase.removeChannel(channel)
}
```

## Known Limitations / TODOs

- Email confirmation is disabled by default (check Supabase settings)
- No file/image uploads yet
- No message editing or deletion UI
- No typing indicators
- No user presence (online/offline)
- No direct messages (DMs)
- No message search
- No pagination (loads all messages)

## Future Enhancement Ideas

- [ ] File sharing with Supabase Storage
- [ ] User avatars
- [ ] Typing indicators
- [ ] User presence (online/offline status)
- [ ] Direct messages
- [ ] Message reactions
- [ ] Message editing/deletion
- [ ] Message search
- [ ] Infinite scroll/pagination
- [ ] Push notifications
- [ ] Read receipts
- [ ] Voice/video calls
- [ ] Rich text editor
- [ ] Code syntax highlighting
- [ ] @mentions
- [ ] Room permissions/roles

## Development Commands

```bash
npm run dev          # Start dev server (with Turbopack)
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
```

## Deployment Notes

- Ready to deploy to Vercel
- Add environment variables in Vercel dashboard
- Supabase project must be set up first
- Run `supabase/schema.sql` in Supabase SQL editor
- Enable Realtime for messages, rooms, room_members tables

## Troubleshooting Tips

- **Messages not updating**: Check Realtime is enabled in Supabase
- **Can't create rooms**: Verify RLS policies are set up correctly
- **Auth redirect loops**: Clear cookies/localStorage, check middleware.ts
- **Type errors**: Regenerate database types if schema changes
- **Infinite recursion errors**: Check RLS policies don't query the same table they're protecting (see room_members fix above)

## Recent Development Session (Dec 2025)

### Issues Encountered and Fixed:

1. **Environment Variable Naming** ✅
   - Issue: `.env` had `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` instead of `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Fix: Renamed to correct variable name in `.env` file

2. **Infinite Recursion in RLS Policy** ✅
   - Issue: `room_members` SELECT policy queried itself, causing PostgreSQL error 42P17
   - Symptom: "infinite recursion detected in policy for relation 'room_members'"
   - Fix: Changed policy to simple public read (`USING (true)`)
   - Files affected: Supabase database policies

3. **Race Conditions in Room Joining** ✅
   - Issue: App tried to load messages before room membership was fully committed
   - Fix: Added 100ms delay after joining room + better error handling
   - File: `app/chat/page.tsx:129, 238`

4. **Error Handling Improvements** ✅
   - Added extensive console logging for debugging
   - Added error alerts for failed operations
   - Ignore duplicate key errors (23505) when re-joining rooms
   - File: `app/chat/page.tsx`

### Testing Completed:
- ✅ Multi-user real-time messaging (tested with 2 browsers)
- ✅ Room creation appears instantly across clients
- ✅ Messages send and receive in real-time
- ✅ Auto-join on room selection
- ✅ Authentication flow

## Key Files to Know

- `app/chat/page.tsx` - Main chat logic, real-time subscriptions
- `middleware.ts` - Auth protection for routes
- `lib/supabase/client.ts` - Browser Supabase client
- `supabase/schema.sql` - Complete database schema
- `types/index.ts` - Core TypeScript types

## Testing Checklist

When adding features, test:
- [ ] Sign up new user
- [ ] Sign in existing user
- [ ] Create room
- [ ] Join room
- [ ] Send message
- [ ] Receive message in real-time (open in 2 tabs)
- [ ] Logout
- [ ] Protected route access (try /chat when logged out)
- [ ] Dark mode rendering

---

**Last Updated**: December 17, 2025
**Created By**: Claude (Anthropic)
**Project Owner**: User
**Current State**: Fully functional chat app with real-time messaging tested and working
