'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Message, Room, User } from '@/types'
import MessageList from '@/components/MessageList'
import MessageInput from '@/components/MessageInput'
import RoomList from '@/components/RoomList'
import LogoutButton from '@/components/LogoutButton'

export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null)
  const [rooms, setRooms] = useState<Room[]>([])
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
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
        .single()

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
        .order('created_at', { ascending: false })

      if (data) {
        setRooms(data)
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
              setRooms((prev) => [payload.new as Room, ...prev])
            } else if (payload.eventType === 'UPDATE') {
              setRooms((prev) =>
                prev.map((room) =>
                  room.id === payload.new.id ? (payload.new as Room) : room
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
        })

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

  const handleCreateRoom = async (name: string, description?: string) => {
    if (!user) return

    const { data, error: roomError } = await supabase
      .from('rooms')
      .insert({
        name,
        description,
        created_by: user.id,
      })
      .select()
      .single()

    if (roomError) return

    if (data) {
      // Join the newly created room
      const { error: joinError } = await supabase.from('room_members').insert({
        room_id: data.id,
        user_id: user.id,
      })

      // If it's a duplicate key error, that's fine - continue
      if (joinError && joinError.code !== '23505') {
        return
      }

      // Small delay to ensure membership is recorded
      await new Promise(resolve => setTimeout(resolve, 100))
      setCurrentRoom(data)
    }
  }

  const handleSelectRoom = (roomId: string) => {
    const room = rooms.find((r) => r.id === roomId)
    if (room) {
      setCurrentRoom(room)
    }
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
                <h2 className="text-xl font-semibold">{currentRoom.name}</h2>
                {currentRoom.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {currentRoom.description}
                  </p>
                )}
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
