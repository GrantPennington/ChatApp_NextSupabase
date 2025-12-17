export interface User {
  id: string;
  username: string;
  avatar_url?: string | null;
}

export interface Room {
  id: string;
  name: string;
  description?: string | null;
  created_by: string;
  created_at: string;
}

export interface Message {
  id: string;
  room_id: string;
  user_id: string;
  content: string;
  created_at: string;
  user?: User;
}

export interface RoomWithMembers extends Room {
  member_count?: number;
}
