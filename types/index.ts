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
  is_private: boolean;
  is_hidden: boolean;
  password_hash?: string | null;
  has_password?: boolean;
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
