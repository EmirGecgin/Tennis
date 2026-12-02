// Bu dosya `npm run db:types` ile üretildi; elle düzenleme.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id?: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blocks_blocked_id_fkey';
            columns: ['blocked_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blocks_blocker_id_fkey';
            columns: ['blocker_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversation_members: {
        Row: {
          conversation_id: string;
          hidden_at: string | null;
          joined_at: string;
          last_read_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          hidden_at?: string | null;
          joined_at?: string;
          last_read_at?: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          hidden_at?: string | null;
          joined_at?: string;
          last_read_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversation_members_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversation_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversations: {
        Row: {
          created_at: string;
          id: string;
          last_message_at: string | null;
          match_request_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          match_request_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          match_request_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_match_request_id_fkey';
            columns: ['match_request_id'];
            isOneToOne: true;
            referencedRelation: 'match_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      courts: {
        Row: {
          address: string | null;
          city: string;
          court_count: number | null;
          created_at: string;
          district: string;
          has_indoor: boolean;
          has_outdoor: boolean;
          id: string;
          is_verified: boolean;
          lat: number;
          lng: number;
          name: string;
          phone: string | null;
          photos: string[];
          submission_note: string | null;
          submitted_by: string | null;
          surfaces: Database['public']['Enums']['court_surface'][];
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          city: string;
          court_count?: number | null;
          created_at?: string;
          district: string;
          has_indoor?: boolean;
          has_outdoor?: boolean;
          id?: string;
          is_verified?: boolean;
          lat: number;
          lng: number;
          name: string;
          phone?: string | null;
          photos?: string[];
          submission_note?: string | null;
          submitted_by?: string | null;
          surfaces: Database['public']['Enums']['court_surface'][];
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          address?: string | null;
          city?: string;
          court_count?: number | null;
          created_at?: string;
          district?: string;
          has_indoor?: boolean;
          has_outdoor?: boolean;
          id?: string;
          is_verified?: boolean;
          lat?: number;
          lng?: number;
          name?: string;
          phone?: string | null;
          photos?: string[];
          submission_note?: string | null;
          submitted_by?: string | null;
          surfaces?: Database['public']['Enums']['court_surface'][];
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'courts_district_fkey';
            columns: ['city', 'district'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['city', 'name'];
          },
        ];
      };
      districts: {
        Row: {
          city: string;
          created_at: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          city: string;
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          city?: string;
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      match_requests: {
        Row: {
          accepted_by: string | null;
          accepted_time: string | null;
          city: string;
          court_id: string | null;
          created_at: string;
          district: string | null;
          from_user: string;
          id: string;
          level_max: Database['public']['Enums']['self_level'] | null;
          level_min: Database['public']['Enums']['self_level'] | null;
          message: string | null;
          proposed_times: string[];
          responded_at: string | null;
          status: Database['public']['Enums']['match_request_status'];
          to_user: string | null;
          type: Database['public']['Enums']['match_request_type'];
          updated_at: string;
          can_see_open_request: boolean | null;
        };
        ComputedFields: 'can_see_open_request';
        Insert: {
          accepted_by?: string | null;
          accepted_time?: string | null;
          city: string;
          court_id?: string | null;
          created_at?: string;
          district?: string | null;
          from_user?: string;
          id?: string;
          level_max?: Database['public']['Enums']['self_level'] | null;
          level_min?: Database['public']['Enums']['self_level'] | null;
          message?: string | null;
          proposed_times: string[];
          responded_at?: string | null;
          status?: Database['public']['Enums']['match_request_status'];
          to_user?: string | null;
          type: Database['public']['Enums']['match_request_type'];
          updated_at?: string;
        };
        Update: {
          accepted_by?: string | null;
          accepted_time?: string | null;
          city?: string;
          court_id?: string | null;
          created_at?: string;
          district?: string | null;
          from_user?: string;
          id?: string;
          level_max?: Database['public']['Enums']['self_level'] | null;
          level_min?: Database['public']['Enums']['self_level'] | null;
          message?: string | null;
          proposed_times?: string[];
          responded_at?: string | null;
          status?: Database['public']['Enums']['match_request_status'];
          to_user?: string | null;
          type?: Database['public']['Enums']['match_request_type'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'match_requests_accepted_by_fkey';
            columns: ['accepted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'match_requests_court_id_fkey';
            columns: ['court_id'];
            isOneToOne: false;
            referencedRelation: 'courts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'match_requests_district_fkey';
            columns: ['city', 'district'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['city', 'name'];
          },
          {
            foreignKeyName: 'match_requests_from_user_fkey';
            columns: ['from_user'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'match_requests_to_user_fkey';
            columns: ['to_user'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          body: string | null;
          conversation_id: string;
          created_at: string;
          id: string;
          image_path: string | null;
          is_system: boolean;
          sender_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          conversation_id: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_system?: boolean;
          sender_id?: string | null;
        };
        Update: {
          body?: string | null;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          is_system?: boolean;
          sender_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profile_private: {
        Row: {
          created_at: string;
          expo_push_token: string | null;
          invite_code: string | null;
          invited_by: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expo_push_token?: string | null;
          invite_code?: string | null;
          invited_by?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expo_push_token?: string | null;
          invite_code?: string | null;
          invited_by?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profile_private_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profile_private_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          availability: NonNullable<Json>;
          avatar_url: string | null;
          bio: string | null;
          city: string;
          created_at: string;
          district: string;
          elo: number;
          full_name: string;
          id: string;
          is_supporter: boolean;
          last_active_at: string | null;
          plays_doubles: boolean;
          plays_singles: boolean;
          role: Database['public']['Enums']['user_role'];
          self_level: Database['public']['Enums']['self_level'];
          trust_score: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          availability?: NonNullable<Json>;
          avatar_url?: string | null;
          bio?: string | null;
          city: string;
          created_at?: string;
          district: string;
          elo?: number;
          full_name: string;
          id: string;
          is_supporter?: boolean;
          last_active_at?: string | null;
          plays_doubles?: boolean;
          plays_singles?: boolean;
          role?: Database['public']['Enums']['user_role'];
          self_level: Database['public']['Enums']['self_level'];
          trust_score?: number;
          updated_at?: string;
        };
        Update: {
          availability?: NonNullable<Json>;
          avatar_url?: string | null;
          bio?: string | null;
          city?: string;
          created_at?: string;
          district?: string;
          elo?: number;
          full_name?: string;
          id?: string;
          is_supporter?: boolean;
          last_active_at?: string | null;
          plays_doubles?: boolean;
          plays_singles?: boolean;
          role?: Database['public']['Enums']['user_role'];
          self_level?: Database['public']['Enums']['self_level'];
          trust_score?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_district_fkey';
            columns: ['city', 'district'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['city', 'name'];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string | null;
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id?: string;
          target_type?: Database['public']['Enums']['report_target'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_see_open_request: {
        Args: {
          request: Omit<
            Database['public']['Tables']['match_requests']['Row'],
            Database['public']['Tables']['match_requests']['ComputedFields']
          >;
        };
        Returns: boolean;
      };
      can_upload_message_image: { Args: { path: string }; Returns: boolean };
      conversation_has_block: {
        Args: { conversation: string };
        Returns: boolean;
      };
      expire_match_requests: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_blocked_with: { Args: { other: string }; Returns: boolean };
      is_conversation_member: {
        Args: { conversation: string };
        Returns: boolean;
      };
      is_member_of_image_path: { Args: { path: string }; Returns: boolean };
      is_valid_availability: { Args: { value: Json }; Returns: boolean };
      match_request_pending_limit: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      my_blocked_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          blocked_at: string;
          full_name: string;
          user_id: string;
        }[];
      };
      my_conversations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          conversation_id: string;
          is_blocked: boolean;
          last_message_at: string;
          last_message_body: string;
          last_message_from_me: boolean;
          last_message_has_image: boolean;
          last_message_is_system: boolean;
          match_request_id: string;
          other_user_id: string;
          unread_count: number;
        }[];
      };
      report_target_exists: {
        Args: {
          kind: Database['public']['Enums']['report_target'];
          target: string;
        };
        Returns: boolean;
      };
      respond_to_match_request: {
        Args: { action: string; chosen_time?: string; request_id: string };
        Returns: string;
      };
      starting_elo: {
        Args: { level: Database['public']['Enums']['self_level'] };
        Returns: number;
      };
      touch_last_active: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: {
      court_surface: 'hard' | 'clay' | 'grass' | 'carpet';
      match_request_status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
      match_request_type: 'singles' | 'doubles_fourth' | 'practice';
      report_reason:
        'harassment' | 'fake_profile' | 'no_show' | 'inappropriate_photo' | 'spam' | 'other';
      report_status: 'open' | 'reviewed' | 'actioned' | 'dismissed';
      report_target: 'user' | 'coach' | 'listing' | 'message' | 'review' | 'article' | 'question';
      self_level: 'beginner' | 'intermediate' | 'advanced' | 'pro';
      user_role: 'player' | 'coach' | 'admin';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      court_surface: ['hard', 'clay', 'grass', 'carpet'],
      match_request_status: ['pending', 'accepted', 'declined', 'cancelled', 'expired'],
      match_request_type: ['singles', 'doubles_fourth', 'practice'],
      report_reason: [
        'harassment',
        'fake_profile',
        'no_show',
        'inappropriate_photo',
        'spam',
        'other',
      ],
      report_status: ['open', 'reviewed', 'actioned', 'dismissed'],
      report_target: ['user', 'coach', 'listing', 'message', 'review', 'article', 'question'],
      self_level: ['beginner', 'intermediate', 'advanced', 'pro'],
      user_role: ['player', 'coach', 'admin'],
    },
  },
} as const;
