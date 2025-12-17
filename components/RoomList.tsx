'use client'

import { useState } from 'react'
import type { Room } from '@/types'

interface RoomListProps {
  rooms: Room[]
  currentRoomId: string | null
  onSelectRoom: (roomId: string) => void
  onCreateRoom: (name: string, description?: string) => Promise<void>
}

export default function RoomList({
  rooms,
  currentRoomId,
  onSelectRoom,
  onCreateRoom,
}: RoomListProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [roomName, setRoomName] = useState('')
  const [roomDescription, setRoomDescription] = useState('')
  const [creating, setCreating] = useState(false)

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roomName.trim() || creating) return

    setCreating(true)
    try {
      await onCreateRoom(roomName, roomDescription)
      setRoomName('')
      setRoomDescription('')
      setShowCreateForm(false)
    } catch (error) {
      console.error('Error creating room:', error)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="w-64 bg-gray-100 dark:bg-gray-800 border-r dark:border-gray-700 flex flex-col">
      <div className="p-4 border-b dark:border-gray-700">
        <h2 className="text-xl font-bold mb-2">Rooms</h2>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          {showCreateForm ? 'Cancel' : '+ Create Room'}
        </button>
      </div>

      {showCreateForm && (
        <div className="p-4 border-b dark:border-gray-700 bg-white dark:bg-gray-900">
          <form onSubmit={handleCreateRoom} className="space-y-2">
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Room name"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm focus:ring-2 focus:ring-blue-500 dark:bg-gray-700"
            />
            <input
              type="text"
              value={roomDescription}
              onChange={(e) => setRoomDescription(e.target.value)}
              placeholder="Description (optional)"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm focus:ring-2 focus:ring-blue-500 dark:bg-gray-700"
            />
            <button
              type="submit"
              disabled={creating}
              className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create'}
            </button>
          </form>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No rooms yet. Create one to get started!
          </div>
        ) : (
          rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => onSelectRoom(room.id)}
              className={`w-full text-left p-4 border-b dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors ${
                currentRoomId === room.id
                  ? 'bg-gray-200 dark:bg-gray-700'
                  : ''
              }`}
            >
              <div className="font-semibold">{room.name}</div>
              {room.description && (
                <div className="text-sm text-gray-600 dark:text-gray-400 truncate">
                  {room.description}
                </div>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  )
}
