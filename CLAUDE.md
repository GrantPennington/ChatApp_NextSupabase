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
│   ├── api/rooms/             # API routes for room operations
│   │   ├── create/route.ts    # Create room with password hashing
│   │   └── verify-password/route.ts # Verify room password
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
│   ├── RoomList.tsx           # Sidebar with rooms + visual indicators
│   ├── RoomCreationModal.tsx # Modal for creating rooms with privacy options
│   ├── PasswordPromptModal.tsx # Password prompt for protected rooms
│   └── MemberManagementModal.tsx # Add/remove room members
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
   - `is_private` (BOOLEAN, default false) - Join-restricted rooms
   - `is_hidden` (BOOLEAN, default false) - Hidden from room list
   - `password_hash` (TEXT, nullable) - bcrypt hash for password protection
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
- **Rooms**: Filtered by `is_hidden` (hidden rooms only visible to members), authenticated users can create, creators can update/delete
- **Messages**: Only visible to room members, members can insert, users can delete own
- **Room Members**: Public read, users can join based on privacy settings:
  - Public rooms (is_private = false): Anyone can join
  - Room creators can always join their own rooms
  - Private rooms: Only through member invitations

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
✅ Create chat rooms with modal interface
✅ **Room Privacy & Security:**
  - Public/Private room settings (join-restricted)
  - Hide rooms from list (invite-only visibility)
  - Password protection with bcrypt hashing
  - Visual indicators (🔒 lock icon, badges)
✅ **Member Management:**
  - Add/remove members by username (room creators only)
  - Real-time member list updates
  - Search users to invite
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
- [x] ~~Room permissions/roles~~ (Completed: Room privacy, passwords, member management)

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

## Recent Development Session (December 17, 2025 - Room Privacy & Security)

### New Features Added:

1. **Room Privacy System** ✅
   - Public/Private room settings (join-restricted access)
   - "Hide from room list" option (invite-only visibility)
   - Password protection with bcrypt hashing (10 salt rounds)
   - Visual indicators: 🔒 lock icon, "Private" and "Hidden" badges

2. **Modal-Based UI** ✅
   - RoomCreationModal: Replace inline form with modal dialog
   - PasswordPromptModal: Prompt for password on join
   - MemberManagementModal: Add/remove members by username

3. **API Routes for Security** ✅
   - `/api/rooms/create`: Server-side room creation with password hashing
   - `/api/rooms/verify-password`: Password verification endpoint

4. **Database Schema Updates** ✅
   - Added `is_private` column to rooms table
   - Added `is_hidden` column to rooms table
   - Added `password_hash` column to rooms table

5. **RLS Policy Updates** ✅
   - Rooms SELECT: Filter hidden rooms (only visible to members)
   - Room Members INSERT: Respect privacy settings, allow creators to join

6. **Dependencies Added** ✅
   - bcrypt (password hashing)
   - @types/bcrypt (TypeScript types)

### Files Modified:
- `supabase/schema.sql` - Schema updates and RLS policies
- `types/index.ts` - Updated Room interface
- `types/database.types.ts` - Added new room columns
- `components/RoomList.tsx` - Modal integration, visual indicators
- `app/chat/page.tsx` - Room creation/selection with password checks
- `package.json` - Added bcrypt dependency

### Files Created:
- `app/api/rooms/create/route.ts` - Room creation API
- `app/api/rooms/verify-password/route.ts` - Password verification API
- `components/RoomCreationModal.tsx` - Room creation modal
- `components/PasswordPromptModal.tsx` - Password prompt modal
- `components/MemberManagementModal.tsx` - Member management modal

### Testing Completed:
- ✅ Create private room with password (working)
- ✅ Password verification on room join (working)
- ⚠️  Hidden rooms initially failed (RLS policy missing creator join permission)
- ✅ Fixed RLS policy to allow room creators to join their own rooms

---

## Recent Development Session (December 17, 2025 - RLS Policy Fixes & View Members)

### Issues Fixed:

1. **Hidden Room Creation Failure** ✅
   - Issue: Creating hidden rooms violated row policies
   - Root cause: Rooms SELECT policy didn't allow creators to see their own hidden rooms after creation
   - The API successfully inserted the room but failed on `.select()` because the creator wasn't in `room_members` yet
   - Fix: Updated rooms SELECT policy to show rooms to their creators
   - File: `supabase/schema.sql:61-76`

2. **Infinite Recursion in room_members Policy** ✅
   - Issue: The `room_members` SELECT policy queried itself recursively
   - This was documented as fixed in CLAUDE.md but not actually applied to schema.sql
   - Fix: Changed policy to simple public read (`USING (true)`)
   - File: `supabase/schema.sql:117-119`

3. **Unable to Add Members** ✅
   - Issue: Room creators couldn't add other users to rooms
   - Root cause: INSERT policy required `auth.uid() = user_id` for ALL inserts
   - This meant users could only add themselves, not others
   - Fix: Restructured policy to allow:
     - Room creators to add anyone to their rooms
     - Users to join public rooms themselves
     - Room members to invite others
   - File: `supabase/schema.sql:121-136`

4. **Unable to Remove Members** ✅
   - Issue: Room creators couldn't remove members from their rooms
   - Root cause: DELETE policy only allowed `auth.uid() = user_id` (self-removal only)
   - Fix: Updated policy to allow room creators to remove anyone
   - File: `supabase/schema.sql:138-146`

### New Features Added:

1. **View Members for Non-Creators** ✅
   - Added `isCreator` prop to MemberManagementModal
   - Modal shows different UI based on user role:
     - Creators: "Manage Members" with add/remove functionality
     - Members: "View Members" with read-only list
   - Chat page now shows appropriate button for all room members
   - Files modified:
     - `components/MemberManagementModal.tsx` - Added view-only mode
     - `app/chat/page.tsx` - Added View Members button for non-creators

### RLS Policies Updated:

**Rooms SELECT Policy** (schema.sql:61-76):
```sql
USING (
    is_hidden = false OR
    created_by = auth.uid() OR  -- NEW: Creators can see their rooms
    EXISTS (SELECT 1 FROM room_members WHERE ...)
)
```

**Room Members SELECT Policy** (schema.sql:117-119):
```sql
-- Changed from recursive check to simple public read
USING (true)
```

**Room Members INSERT Policy** (schema.sql:121-136):
```sql
WITH CHECK (
    -- NEW: Room creators can add anyone
    (SELECT created_by FROM rooms WHERE id = room_id) = auth.uid() OR
    -- Users can join public rooms themselves
    (auth.uid() = user_id AND is_private = false) OR
    -- Members can invite others
    EXISTS (SELECT 1 FROM room_members WHERE ...)
)
```

**Room Members DELETE Policy** (schema.sql:138-146):
```sql
USING (
    auth.uid() = user_id OR  -- Users can leave
    -- NEW: Creators can remove anyone
    (SELECT created_by FROM rooms WHERE id = room_id) = auth.uid()
)
```

### Testing Completed:
- ✅ Create hidden rooms (now works correctly)
- ✅ Add members to rooms (room creators can add anyone)
- ✅ Remove members from rooms (room creators can remove anyone)
- ✅ View members as non-creator (read-only mode)
- ✅ All RLS policies working without infinite recursion

### Key Learnings:
- RLS policies on `room_members` need careful design to avoid infinite recursion
- When using `.select()` after `.insert()`, ensure the SELECT policy allows seeing the newly created row
- Separate INSERT conditions with OR instead of requiring all conditions with AND for flexible access control

---

**Last Updated**: December 17, 2025
**Created By**: Claude (Anthropic)
**Project Owner**: User
**Current State**: Fully functional chat app with real-time messaging, room privacy, passwords, and member management. All RLS policies working correctly.
