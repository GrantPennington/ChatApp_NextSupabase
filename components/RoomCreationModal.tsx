'use client'

import { useState } from 'react'

interface RoomCreationModalProps {
  isOpen: boolean
  onClose: () => void
  onCreateRoom: (data: CreateRoomData) => Promise<void>
}

export interface CreateRoomData {
  name: string
  description?: string
  isPrivate: boolean
  isHidden: boolean
  password?: string
}

export default function RoomCreationModal({
  isOpen,
  onClose,
  onCreateRoom,
}: RoomCreationModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || creating) return

    setCreating(true)
    setError('')

    try {
      await onCreateRoom({
        name,
        description,
        isPrivate,
        isHidden,
        password: password.trim() || undefined,
      })

      // Reset form
      setName('')
      setDescription('')
      setIsPrivate(false)
      setIsHidden(false)
      setPassword('')
      setShowPassword(false)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room')
    } finally {
      setCreating(false)
    }
  }

  const handleClose = () => {
    if (!creating) {
      setName('')
      setDescription('')
      setIsPrivate(false)
      setIsHidden(false)
      setPassword('')
      setShowPassword(false)
      setError('')
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-4">Create New Room</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Room Name */}
          <div>
            <label htmlFor="room-name" className="block text-sm font-medium mb-1">
              Room Name <span className="text-red-500">*</span>
            </label>
            <input
              id="room-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter room name"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="room-description" className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              id="room-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter room description (optional)"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 resize-none"
            />
          </div>

          {/* Privacy Settings */}
          <div className="space-y-3 p-3 bg-gray-50 dark:bg-gray-900 rounded">
            <h3 className="text-sm font-semibold">Privacy Settings</h3>

            {/* Private Toggle */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium">Private Room</div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Only invited members can join
                </div>
              </div>
            </label>

            {/* Hidden Toggle */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isHidden}
                onChange={(e) => setIsHidden(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <div>
                <div className="text-sm font-medium">Hide from Room List</div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Only members can see this room
                </div>
              </div>
            </label>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="room-password" className="block text-sm font-medium mb-1">
              Password Protection (Optional)
            </label>
            <div className="relative">
              <input
                id="room-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (optional)"
                className="w-full px-3 py-2 pr-20 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 px-2 py-1"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Users will need this password to join the room
            </p>
          </div>

          {/* Buttons */}
          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={creating}
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creating ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
