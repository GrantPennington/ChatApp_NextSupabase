'use client'

import { useState } from 'react'
import type { Room } from '@/types'
import RoomCreationModal, { CreateRoomData } from './RoomCreationModal'

interface RoomListProps {
  rooms: Room[]
  currentRoomId: string | null
  onSelectRoom: (roomId: string) => void
  onCreateRoom: (data: CreateRoomData) => Promise<void>
}

export default function RoomList({
  rooms,
  currentRoomId,
  onSelectRoom,
  onCreateRoom,
}: RoomListProps) {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <RoomCreationModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreateRoom={onCreateRoom}
      />

      <div className="w-64 bg-gray-100 dark:bg-gray-800 border-r dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b dark:border-gray-700">
          <h2 className="text-xl font-bold mb-2">Rooms</h2>
          <button
            onClick={() => setShowModal(true)}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            + Create Room
          </button>
        </div>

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
                <div className="flex items-center gap-2">
                  <div className="font-semibold flex-1">{room.name}</div>
                  <div className="flex items-center gap-1 text-xs">
                    {room.has_password && (
                      <span title="Password protected">🔒</span>
                    )}
                    {room.is_private && (
                      <span
                        className="px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-200 rounded"
                        title="Private room"
                      >
                        Private
                      </span>
                    )}
                    {room.is_hidden && (
                      <span
                        className="px-1.5 py-0.5 bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded"
                        title="Hidden from room list"
                      >
                        Hidden
                      </span>
                    )}
                  </div>
                </div>
                {room.description && (
                  <div className="text-sm text-gray-600 dark:text-gray-400 truncate mt-1">
                    {room.description}
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </>
  )
}
