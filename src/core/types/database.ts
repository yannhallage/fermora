export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRole = "OWNER" | "ADMIN" | "EDITOR";
export type AdminSessionFlow = "admin" | "recovery";

type ProfileRow = {
  id: string;
  full_name: string;
  role: ProfileRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type AdminSessionRowShape = {
  session_hash: string;
  user_id: string;
  encrypted_payload: string;
  iv: string;
  auth_tag: string;
  flow: AdminSessionFlow;
  access_expires_at: string;
  session_expires_at: string;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name?: string;
          role: ProfileRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: ProfileRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      admin_sessions: {
        Row: AdminSessionRowShape;
        Insert: {
          session_hash: string;
          user_id: string;
          encrypted_payload: string;
          iv: string;
          auth_tag: string;
          flow: AdminSessionFlow;
          access_expires_at: string;
          session_expires_at: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          session_hash?: string;
          user_id?: string;
          encrypted_payload?: string;
          iv?: string;
          auth_tag?: string;
          flow?: AdminSessionFlow;
          access_expires_at?: string;
          session_expires_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type AdminSessionRow = Database["public"]["Tables"]["admin_sessions"]["Row"];
