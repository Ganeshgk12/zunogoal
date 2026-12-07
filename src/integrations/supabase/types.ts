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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      badges: {
        Row: {
          earned_at: string
          id: string
          month: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          earned_at?: string
          id?: string
          month?: string | null
          type: string
          user_id: string
        }
        Update: {
          earned_at?: string
          id?: string
          month?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_goals: {
        Row: {
          completed: boolean | null
          created_at: string
          date: string
          id: string
          text: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string
          date: string
          id?: string
          text: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          date?: string
          id?: string
          text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_nudges: {
        Row: {
          last_sent_date: string | null
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_sent_date?: string | null
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          last_sent_date?: string | null
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dashboard_stickers: {
        Row: {
          created_at: string
          id: string
          image_path: string
          rotation: number
          size: number
          user_id: string
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_path: string
          rotation?: number
          size?: number
          user_id: string
          x?: number
          y?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string
          rotation?: number
          size?: number
          user_id?: string
          x?: number
          y?: number
        }
        Relationships: []
      }
      focus_sessions: {
        Row: {
          completed_at: string
          duration: number
          id: string
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          duration: number
          id?: string
          task_id?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string
          duration?: number
          id?: string
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "focus_sessions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "focus_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_map_levels: {
        Row: {
          completed_at: string | null
          completion_criteria: string | null
          created_at: string
          description: string | null
          id: string
          level_number: number
          map_id: string
          notes: string | null
          reward_badge: string | null
          status: Database["public"]["Enums"]["goal_map_level_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completion_criteria?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_number: number
          map_id: string
          notes?: string | null
          reward_badge?: string | null
          status?: Database["public"]["Enums"]["goal_map_level_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completion_criteria?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_number?: number
          map_id?: string
          notes?: string | null
          reward_badge?: string | null
          status?: Database["public"]["Enums"]["goal_map_level_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_map_levels_map_id_fkey"
            columns: ["map_id"]
            isOneToOne: false
            referencedRelation: "goal_maps"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_map_memories: {
        Row: {
          achievement_card: NonNullable<Json>
          completed_at: string
          created_at: string
          difficulty: Database["public"]["Enums"]["goal_map_difficulty"]
          id: string
          map_id: string | null
          name: string
          started_at: string
          theme: string
          time_taken_days: number
          timeline: NonNullable<Json>
          total_levels: number
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          achievement_card?: NonNullable<Json>
          completed_at: string
          created_at?: string
          difficulty: Database["public"]["Enums"]["goal_map_difficulty"]
          id?: string
          map_id?: string | null
          name: string
          started_at: string
          theme: string
          time_taken_days: number
          timeline?: NonNullable<Json>
          total_levels: number
          user_id: string
          xp_earned?: number
        }
        Update: {
          achievement_card?: NonNullable<Json>
          completed_at?: string
          created_at?: string
          difficulty?: Database["public"]["Enums"]["goal_map_difficulty"]
          id?: string
          map_id?: string | null
          name?: string
          started_at?: string
          theme?: string
          time_taken_days?: number
          timeline?: NonNullable<Json>
          total_levels?: number
          user_id?: string
          xp_earned?: number
        }
        Relationships: []
      }
      goal_maps: {
        Row: {
          category: string | null
          completed_at: string | null
          cover_color: string | null
          created_at: string
          description: string | null
          difficulty: Database["public"]["Enums"]["goal_map_difficulty"]
          due_date: string | null
          final_destination: string
          id: string
          name: string
          started_at: string
          status: Database["public"]["Enums"]["goal_map_status"]
          theme: string
          updated_at: string
          user_id: string
          xp_earned: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          completed_at?: string | null
          cover_color?: string | null
          created_at?: string
          description?: string | null
          difficulty?: Database["public"]["Enums"]["goal_map_difficulty"]
          due_date?: string | null
          final_destination: string
          id?: string
          name: string
          started_at?: string
          status?: Database["public"]["Enums"]["goal_map_status"]
          theme?: string
          updated_at?: string
          user_id: string
          xp_earned?: number
        }
        Update: {
          category?: string | null
          completed_at?: string | null
          cover_color?: string | null
          created_at?: string
          description?: string | null
          difficulty?: Database["public"]["Enums"]["goal_map_difficulty"]
          due_date?: string | null
          final_destination?: string
          id?: string
          name?: string
          started_at?: string
          status?: Database["public"]["Enums"]["goal_map_status"]
          theme?: string
          updated_at?: string
          user_id?: string
          xp_earned?: number
        }
        Relationships: []
      }
      goal_updates: {
        Row: {
          created_at: string
          goal_id: string
          id: string
          is_completed: boolean | null
          is_locked: boolean | null
          update_date: string
          update_text: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal_id: string
          id?: string
          is_completed?: boolean | null
          is_locked?: boolean | null
          update_date: string
          update_text?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          goal_id?: string
          id?: string
          is_completed?: boolean | null
          is_locked?: boolean | null
          update_date?: string
          update_text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_updates_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "long_term_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_completions: {
        Row: {
          completed_at: string
          date: string
          habit_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          date: string
          habit_id: string
          id?: string
          user_id: string
        }
        Update: {
          completed_at?: string
          date?: string
          habit_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_completions_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          color: string
          created_at: string
          frequency: string | null
          icon: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color: string
          created_at?: string
          frequency?: string | null
          icon: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          frequency?: string | null
          icon?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      long_term_goals: {
        Row: {
          badge_earned: boolean | null
          completion_percentage: number | null
          created_at: string
          description: string | null
          end_date: string
          id: string
          start_date: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_earned?: boolean | null
          completion_percentage?: number | null
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          start_date: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          badge_earned?: boolean | null
          completion_percentage?: number | null
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monthly_templates: {
        Row: {
          color: string
          created_at: string
          description: string | null
          goals: NonNullable<Json>
          icon: string
          id: string
          name: string
          tasks: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          goals?: NonNullable<Json>
          icon?: string
          id?: string
          name: string
          tasks?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          goals?: NonNullable<Json>
          icon?: string
          id?: string
          name?: string
          tasks?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_templates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          color: string
          content: string
          created_at: string
          id: string
          pinned: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          content: string
          created_at?: string
          id?: string
          pinned?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          content?: string
          created_at?: string
          id?: string
          pinned?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sticky_notes: {
        Row: {
          color: string
          content: string
          created_at: string
          id: string
          pinned_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          content: string
          created_at?: string
          id?: string
          pinned_date?: string | null
          user_id: string
        }
        Update: {
          color?: string
          content?: string
          created_at?: string
          id?: string
          pinned_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      task_invites: {
        Row: {
          created_at: string
          id: string
          invitee_id: string
          inviter_id: string
          responded_at: string | null
          status: string
          task_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invitee_id: string
          inviter_id: string
          responded_at?: string | null
          status?: string
          task_id: string
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          invitee_id?: string
          inviter_id?: string
          responded_at?: string | null
          status?: string
          task_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_invites_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          alert_at: string | null
          alert_sent_at: string | null
          all_day: boolean
          auto_complete: boolean
          color: string | null
          completed: boolean | null
          completed_at: string | null
          created_at: string
          date: string
          description: string | null
          end_date: string | null
          end_time: string | null
          id: string
          priority: string | null
          reminder_at: string | null
          reminder_minutes: number | null
          reminder_sent_at: string | null
          reminder_type: string | null
          tag: string | null
          time: string | null
          title: string
          tone_audio_url: string | null
          tone_type: string
          user_id: string
          voice_gender: string | null
          voice_message: string | null
        }
        ComputedFields: never
        Insert: {
          alert_at?: string | null
          alert_sent_at?: string | null
          all_day?: boolean
          auto_complete?: boolean
          color?: string | null
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          date: string
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          id?: string
          priority?: string | null
          reminder_at?: string | null
          reminder_minutes?: number | null
          reminder_sent_at?: string | null
          reminder_type?: string | null
          tag?: string | null
          time?: string | null
          title: string
          tone_audio_url?: string | null
          tone_type?: string
          user_id: string
          voice_gender?: string | null
          voice_message?: string | null
        }
        Update: {
          alert_at?: string | null
          alert_sent_at?: string | null
          all_day?: boolean
          auto_complete?: boolean
          color?: string | null
          completed?: boolean | null
          completed_at?: string | null
          created_at?: string
          date?: string
          description?: string | null
          end_date?: string | null
          end_time?: string | null
          id?: string
          priority?: string | null
          reminder_at?: string | null
          reminder_minutes?: number | null
          reminder_sent_at?: string | null
          reminder_type?: string | null
          tag?: string | null
          time?: string | null
          title?: string
          tone_audio_url?: string | null
          tone_type?: string
          user_id?: string
          voice_gender?: string | null
          voice_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar: string | null
          bio: string | null
          clock_widget_enabled: boolean | null
          clock_widget_style: string | null
          clock_widget_type: string | null
          created_at: string
          email: string | null
          id: string
          theme: string | null
          todays_focus: string | null
          username: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          bio?: string | null
          clock_widget_enabled?: boolean | null
          clock_widget_style?: string | null
          clock_widget_type?: string | null
          created_at?: string
          email?: string | null
          id?: string
          theme?: string | null
          todays_focus?: string | null
          username: string
          whatsapp_number?: string | null
        }
        Update: {
          avatar?: string | null
          bio?: string | null
          clock_widget_enabled?: boolean | null
          clock_widget_style?: string | null
          clock_widget_type?: string | null
          created_at?: string
          email?: string | null
          id?: string
          theme?: string | null
          todays_focus?: string | null
          username?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      my_pending_invites: {
        Args: Record<PropertyKey, never>
        Returns: {
          invite_id: string
          inviter_name: string
          task_date: string
          task_end_time: string
          task_time: string
          task_title: string
        }[]
      }
      my_task_participants: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          task_id: string
          user_id: string
          username: string
        }[]
      }
      search_app_users: {
        Args: { q: string }
        Returns: {
          avatar: string
          id: string
          username: string
        }[]
      }
      set_shared_task_completed: {
        Args: { _completed: boolean; _task_id: string }
        Returns: undefined
      }
    }
    Enums: {
      goal_map_difficulty: "easy" | "medium" | "hard" | "legendary"
      goal_map_level_status:
        | "locked"
        | "available"
        | "in_progress"
        | "completed"
      goal_map_status: "active" | "completed" | "archived"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      goal_map_difficulty: ["easy", "medium", "hard", "legendary"],
      goal_map_level_status: [
        "locked",
        "available",
        "in_progress",
        "completed",
      ],
      goal_map_status: ["active", "completed", "archived"],
    },
  },
} as const
