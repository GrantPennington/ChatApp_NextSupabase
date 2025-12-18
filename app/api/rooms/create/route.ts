import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import type { Database } from '@/types/database.types'

type RoomInsert = Database['public']['Tables']['rooms']['Insert']

export async function POST(request: NextRequest) {
  try {
    const { name, description, isPrivate, isHidden, password } = await request.json()

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Validate room name
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: 'Room name is required' }, { status: 400 })
    }

    // Hash password if provided
    let passwordHash: string | null = null
    if (password && password.trim().length > 0) {
      passwordHash = await bcrypt.hash(password, 10)
    }

    // Create the room
    const roomData: RoomInsert = {
      name: name.trim(),
      description: description?.trim() || null,
      created_by: user.id,
      is_private: isPrivate || false,
      is_hidden: isHidden || false,
      password_hash: passwordHash,
    }

    const { data, error } = await supabase
      .from('rooms')
      .insert(roomData as never)
      .select()
      .single()

    if (error) {
      console.error('Error creating room:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (error) {
    console.error('Unexpected error in room creation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
