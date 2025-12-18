'use client'

import { useState } from 'react'

interface PasswordPromptModalProps {
  isOpen: boolean
  roomName: string
  onSubmit: (password: string) => Promise<boolean>
  onCancel: () => void
}

export default function PasswordPromptModal({
  isOpen,
  roomName,
  onSubmit,
  onCancel,
}: PasswordPromptModalProps) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim() || verifying) return

    setVerifying(true)
    setError('')

    try {
      const verified = await onSubmit(password)
      if (verified) {
        // Success - reset and close
        setPassword('')
        setShowPassword(false)
      } else {
        setError('Incorrect password. Please try again.')
      }
    } catch {
      setError('Failed to verify password. Please try again.')
    } finally {
      setVerifying(false)
    }
  }

  const handleCancel = () => {
    if (!verifying) {
      setPassword('')
      setShowPassword(false)
      setError('')
      onCancel()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleCancel}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold mb-2">Password Required</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Enter the password to join <span className="font-semibold">{roomName}</span>
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter room password"
                required
                autoFocus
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
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleCancel}
              disabled={verifying}
              className="flex-1 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying || !password.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {verifying ? 'Verifying...' : 'Join Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
