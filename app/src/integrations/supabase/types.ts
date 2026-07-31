export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      books: {
        Row: {
          author: string | null
          cover_url: string | null
          created_at: string
          id: string
          slug: string
          subtitle: string | null
          synopsis: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          slug: string
          subtitle?: string | null
          synopsis?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          slug?: string
          subtitle?: string | null
          synopsis?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      cells: {
        Row: {
          anchors: Json
          beats: Json
          book_id: string
          created_at: string
          id: string
          logline: string | null
          ord: number
          parent_id: string | null
          status: Database["public"]["Enums"]["cell_status"]
          tier: Database["public"]["Enums"]["cell_tier"]
          title: string
          updated_at: string
        }
        Insert: {
          anchors?: Json
          beats?: Json
          book_id: string
          created_at?: string
          id?: string
          logline?: string | null
          ord?: number
          parent_id?: string | null
          status?: Database["public"]["Enums"]["cell_status"]
          tier: Database["public"]["Enums"]["cell_tier"]
          title: string
          updated_at?: string
        }
        Update: {
          anchors?: Json
          beats?: Json
          book_id?: string
          created_at?: string
          id?: string
          logline?: string | null
          ord?: number
          parent_id?: string | null
          status?: Database["public"]["Enums"]["cell_status"]
          tier?: Database["public"]["Enums"]["cell_tier"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cells_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cells_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          created_at: string
          handle: string | null
          id: string
          platform: string
          status: string
        }
        Insert: {
          created_at?: string
          handle?: string | null
          id?: string
          platform: string
          status?: string
        }
        Update: {
          created_at?: string
          handle?: string | null
          id?: string
          platform?: string
          status?: string
        }
        Relationships: []
      }
      characters: {
        Row: {
          archetype: string | null
          bio: string | null
          book_id: string
          created_at: string
          id: string
          name: string
          role: string | null
          visual_bible: Json
        }
        Insert: {
          archetype?: string | null
          bio?: string | null
          book_id: string
          created_at?: string
          id?: string
          name: string
          role?: string | null
          visual_bible?: Json
        }
        Update: {
          archetype?: string | null
          bio?: string | null
          book_id?: string
          created_at?: string
          id?: string
          name?: string
          role?: string | null
          visual_bible?: Json
        }
        Relationships: [
          {
            foreignKeyName: "characters_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          cell_id: string | null
          created_at: string
          external_url: string | null
          id: string
          kind: string
          meta: Json
          storage_path: string | null
        }
        Insert: {
          cell_id?: string | null
          created_at?: string
          external_url?: string | null
          id?: string
          kind: string
          meta?: Json
          storage_path?: string | null
        }
        Update: {
          cell_id?: string | null
          created_at?: string
          external_url?: string | null
          id?: string
          kind?: string
          meta?: Json
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          caption: string | null
          cell_id: string | null
          channel_id: string | null
          created_at: string
          external_id: string | null
          format: string
          hashtags: string[] | null
          id: string
          published_at: string | null
          scheduled_at: string | null
          status: string
        }
        Insert: {
          caption?: string | null
          cell_id?: string | null
          channel_id?: string | null
          created_at?: string
          external_id?: string | null
          format: string
          hashtags?: string[] | null
          id?: string
          published_at?: string | null
          scheduled_at?: string | null
          status?: string
        }
        Update: {
          caption?: string | null
          cell_id?: string | null
          channel_id?: string | null
          created_at?: string
          external_id?: string | null
          format?: string
          hashtags?: string[] | null
          id?: string
          published_at?: string | null
          scheduled_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_cell_id_fkey"
            columns: ["cell_id"]
            isOneToOne: false
            referencedRelation: "cells"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      cell_status: "seed" | "drafted" | "approved" | "generated" | "published"
      cell_tier:
        | "series"
        | "book"
        | "act"
        | "arc"
        | "chapter"
        | "scene"
        | "shot"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      cell_status: ["seed", "drafted", "approved", "generated", "published"],
      cell_tier: ["series", "book", "act", "arc", "chapter", "scene", "shot"],
    },
  },
} as const
