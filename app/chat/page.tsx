'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Message, Room, User } from '@/types'
import MessageList from '@/components/MessageList'
import MessageInput from '@/components/MessageInput'
import RoomList from '@/components/RoomList'
import LogoutButton from '@/components/LogoutButton'
import PasswordPromptModal from '@/components/PasswordPromptModal'
import MemberManagementModal from '@/components/MemberManagementModal'
import type { CreateRoomData } from '@/components/RoomCreationModal'

export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false)
  const [passwordPromptRoom, setPasswordPromptRoom] = useState<Room | null>(null)
  const [showMemberManagement, setShowMemberManagement] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  // Check authentication and load user
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (!authUser) {
        router.push('/auth')
        return
      }

      // Fetch user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single() as { data: { id: string, username: string, avatar_url: string | null } | null }

      if (profile) {
        setUser({
          id: profile.id,
          username: profile.username,
          avatar_url: profile.avatar_url,
        })
      }

      setLoading(false)
    }

    checkUser()
  }, [router, supabase])

  // Load rooms
  useEffect(() => {
    const loadRooms = async () => {
      const { data } = await supabase
        .from('rooms')
        .select('*')
        .order('created_at', { ascending: false }) as { data: Room[] | null }

      if (data) {
        // Add has_password flag (computed from password_hash)
        const roomsWithFlags = data.map(room => ({
          ...room,
          has_password: !!room.password_hash
        }))
        setRooms(roomsWithFlags)
      }
    }

    if (user) {
      loadRooms()

      // Subscribe to room changes
      const roomsChannel = supabase
        .channel('rooms-channel')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'rooms' },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newRoom = {
                ...(payload.new as Room),
                has_password: !!(payload.new as Room).password_hash
              }
              setRooms((prev) => [newRoom, ...prev])
            } else if (payload.eventType === 'UPDATE') {
              const updatedRoom = {
                ...(payload.new as Room),
                has_password: !!(payload.new as Room).password_hash
              }
              setRooms((prev) =>
                prev.map((room) =>
                  room.id === payload.new.id ? updatedRoom : room
                )
              )
            } else if (payload.eventType === 'DELETE') {
              setRooms((prev) => prev.filter((room) => room.id !== payload.old.id))
            }
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(roomsChannel)
      }
    }
  }, [user, supabase])

  // Load messages for current room
  useEffect(() => {
    const loadMessages = async () => {
      if (!currentRoom) {
        setMessages([])
        return
      }

      if (!user) return

      // Check if user is a member of the room
      const { data: membership } = await supabase
        .from('room_members')
        .select('*')
        .eq('room_id', currentRoom.id)
        .eq('user_id', user.id)
        .single()

      // If not a member, join the room
      if (!membership) {
        const { error: joinError } = await supabase.from('room_members').insert({
          room_id: currentRoom.id,
          user_id: user.id,
        } as never)

        if (joinError) {
          // If it's a duplicate key error (already a member), that's fine - continue
          // Otherwise, return early
          if (joinError.code !== '23505') {
            return
          }
        }

        // Small delay to ensure RLS policy updates
        await new Promise(resolve => setTimeout(resolve, 100))
      }

      // Load messages with user profiles
      const { data } = await supabase
        .from('messages')
        .select(
          `
          *,
          user:profiles(id, username, avatar_url)
        `
        )
        .eq('room_id', currentRoom.id)
        .order('created_at', { ascending: true })

      if (data) {
        setMessages(data as Message[])
      }
    }

    loadMessages()

    if (currentRoom) {
      // Subscribe to new messages in this room
      const messagesChannel = supabase
        .channel(`room-${currentRoom.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `room_id=eq.${currentRoom.id}`,
          },
          async (payload) => {
            // Fetch the user profile for the new message
            const { data: userProfile } = await supabase
              .from('profiles')
              .select('id, username, avatar_url')
              .eq('id', payload.new.user_id)
              .single()

            const newMessage = {
              ...payload.new,
              user: userProfile,
            } as Message

            setMessages((prev) => [...prev, newMessage])
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(messagesChannel)
      }
    }
  }, [currentRoom, user, supabase])

  const handleSendMessage = async (content: string) => {
    if (!currentRoom || !user) return

    await supabase.from('messages').insert({
      room_id: currentRoom.id,
      user_id: user.id,
      content,
    })
  }

  const handleCreateRoom = async (data: CreateRoomData) => {
    if (!user) return

    try {
      // Call API route to create room with password hashing
      const response = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to create room')
      }

      // Auto-join the newly created room
      const { error: joinError } = await supabase.from('room_members').insert({
        room_id: result.data.id,
        user_id: user.id,
      } as never)

      // If it's a duplicate key error, that's fine - continue
      if (joinError && joinError.code !== '23505') {
        console.error('Error joining room:', joinError)
        return
      }

      // Small delay to ensure membership is recorded
      await new Promise(resolve => setTimeout(resolve, 100))

      // Add has_password flag to the room
      const roomWithFlag = {
        ...result.data,
        has_password: !!result.data.password_hash
      }
      setCurrentRoom(roomWithFlag)
    } catch (error) {
      console.error('Error creating room:', error)
      alert(error instanceof Error ? error.message : 'Failed to create room')
    }
  }

  const handleSelectRoom = async (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId)
    if (!room || !user) return

    // Check if user is already a member
    const { data: membership } = await supabase
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .eq('user_id', user.id)
      .single()

    // If room has password and user is not a member, show password prompt
    if (!membership && room.has_password) {
      setPasswordPromptRoom(room)
      setShowPasswordPrompt(true)
      return
    }

    // Otherwise, set as current room
    setCurrentRoom(room)
  }

  const handlePasswordSubmit = async (password: string): Promise<boolean> => {
    if (!passwordPromptRoom) return false

    try {
      const response = await fetch('/api/rooms/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: passwordPromptRoom.id, password }),
      })

      const { verified } = await response.json()

      if (verified) {
        setShowPasswordPrompt(false)
        setCurrentRoom(passwordPromptRoom)
        setPasswordPromptRoom(null)
        return true
      }

      return false
    } catch (error) {
      console.error('Error verifying password:', error)
      return false
    }
  }

  const handlePasswordCancel = () => {
    setShowPasswordPrompt(false)
    setPasswordPromptRoom(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Modals */}
      <PasswordPromptModal
        isOpen={showPasswordPrompt}
        roomName={passwordPromptRoom?.name || ''}
        onSubmit={handlePasswordSubmit}
        onCancel={handlePasswordCancel}
      />

      {currentRoom && user && (
        <MemberManagementModal
          isOpen={showMemberManagement}
          roomId={currentRoom.id}
          roomName={currentRoom.name}
          currentUserId={user.id}
          isCreator={user.id === currentRoom.created_by}
          onClose={() => setShowMemberManagement(false)}
        />
      )}

      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 p-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Chat App</h1>
          {user && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Welcome, {user.username}
            </p>
          )}
        </div>
        <LogoutButton />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <RoomList
          rooms={rooms}
          currentRoomId={currentRoom?.id || null}
          onSelectRoom={handleSelectRoom}
          onCreateRoom={handleCreateRoom}
        />

        <div className="flex-1 flex flex-col">
          {currentRoom ? (
            <>
              <div className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">{currentRoom.name}</h2>
                    {currentRoom.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {currentRoom.description}
                      </p>
                    )}
                  </div>
                  {user?.id === currentRoom.created_by ? (
                    <button
                      onClick={() => setShowMemberManagement(true)}
                      className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Manage Members
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowMemberManagement(true)}
                      className="px-4 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                    >
                      View Members
                    </button>
                  )}
                </div>
              </div>
              <MessageList messages={messages} currentUserId={user?.id || ''} />
              <MessageInput onSendMessage={handleSendMessage} />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              Select a room to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
