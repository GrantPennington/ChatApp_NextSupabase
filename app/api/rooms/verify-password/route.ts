import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import type { Database } from '@/types/database.types'

type RoomRow = Database['public']['Tables']['rooms']['Row']

export async function POST(request: NextRequest) {
  try {
    const { roomId, password } = await request.json()

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Get room password hash
    const { data: room, error } = await supabase
      .from('rooms')
      .select('password_hash')
      .eq('id', roomId)
      .single() as { data: Pick<RoomRow, 'password_hash'> | null, error: unknown }

    if (error) {
      console.error('Error fetching room:', error)
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    // If room has no password, verification succeeds
    if (!room?.password_hash) {
      return NextResponse.json({ verified: true })
    }

    // If password not provided but room requires it
    if (!password) {
      return NextResponse.json({ verified: false })
    }

    // Verify password
    const verified = await bcrypt.compare(password, room.password_hash)
    return NextResponse.json({ verified })
  } catch (error) {
    console.error('Unexpected error in password verification:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
