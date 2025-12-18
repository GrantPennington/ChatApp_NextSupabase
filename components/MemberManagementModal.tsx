'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@/types'

interface Member {
  id: string
  user_id: string
  joined_at: string
  user: User
}

interface MemberManagementModalProps {
  isOpen: boolean
  roomId: string
  roomName: string
  currentUserId: string
  isCreator: boolean
  onClose: () => void
}

export default function MemberManagementModal({
  isOpen,
  roomId,
  roomName,
  currentUserId,
  isCreator,
  onClose,
}: MemberManagementModalProps) {
  const [members, setMembers] = useState<Member[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()

  // Load members
  useEffect(() => {
    if (!isOpen || !roomId) return

    const loadMembers = async () => {
      const { data, error } = await supabase
        .from('room_members')
        .select(`
          id,
          user_id,
          joined_at,
          user:profiles(id, username, avatar_url)
        `)
        .eq('room_id', roomId)
        .order('joined_at', { ascending: true })

      if (error) {
        console.error('Error loading members:', error)
        setError('Failed to load members')
      } else if (data) {
        setMembers(data as Member[])
      }
    }

    loadMembers()

    // Subscribe to member changes
    const channel = supabase
      .channel(`room-members-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_members',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          loadMembers()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isOpen, roomId, supabase])

  // Search users
  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, avatar_url')
        .ilike('username', `%${query}%`)
        .limit(5)

      if (error) throw error

      // Filter out users who are already members
      const memberIds = members.map((m) => m.user_id)
      const filtered = (data || []).filter((user) => !memberIds.includes(user.id))
      setSearchResults(filtered)
    } catch (err) {
      console.error('Error searching users:', err)
    }
  }

  // Add member
  const handleAddMember = async (userId: string) => {
    setLoading(true)
    setError('')

    try {
      const { error } = await supabase.from('room_members').insert({
        room_id: roomId,
        user_id: userId,
      })

      if (error) throw error

      setSearchQuery('')
      setSearchResults([])
    } catch (err) {
      console.error('Error adding member:', err)
      setError('Failed to add member')
    } finally {
      setLoading(false)
    }
  }

  // Remove member
  const handleRemoveMember = async (memberId: string, userId: string) => {
    if (userId === currentUserId) {
      setError('You cannot remove yourself')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { error } = await supabase
        .from('room_members')
        .delete()
        .eq('id', memberId)

      if (error) throw error
    } catch (err) {
      console.error('Error removing member:', err)
      setError('Failed to remove member')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setSearchQuery('')
    setSearchResults([])
    setError('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-lg max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-2">{isCreator ? 'Manage Members' : 'View Members'}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{roomName}</p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Add Member Search - Only show for creators */}
        {isCreator && (
          <div className="mb-4">
            <label htmlFor="search-users" className="block text-sm font-medium mb-1">
              Add Member
            </label>
            <input
              id="search-users"
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search users by username"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700"
            />

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-2 border border-gray-300 dark:border-gray-600 rounded max-h-40 overflow-y-auto">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between"
                  >
                    <span className="text-sm">{user.username}</span>
                    <button
                      onClick={() => handleAddMember(user.id)}
                      disabled={loading}
                      className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Members List */}
        <div className="flex-1 overflow-y-auto">
          <h3 className="text-sm font-semibold mb-2">
            Current Members ({members.length})
          </h3>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded"
              >
                <div>
                  <div className="font-medium">{member.user.username}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Joined {new Date(member.joined_at).toLocaleDateString()}
                  </div>
                </div>
                {isCreator && member.user_id !== currentUserId && (
                  <button
                    onClick={() => handleRemoveMember(member.id, member.user_id)}
                    disabled={loading}
                    className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    Remove
                  </button>
                )}
                {member.user_id === currentUserId && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">You</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Close Button */}
        <div className="mt-4 pt-4 border-t dark:border-gray-700">
          <button
            onClick={handleClose}
            className="w-full px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
