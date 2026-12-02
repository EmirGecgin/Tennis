// Bu dosya `npm run db:types` ile üretildi; elle düzenleme.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_valid_availability: { Args: { value: Json }; Returns: boolean };
      starting_elo: { Args: { level: Database['public']['Enums']['self_level'] }; Returns: number };
      touch_last_active: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      court_surface: 'hard' | 'clay' | 'grass' | 'carpet';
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      court_surface: ['hard', 'clay', 'grass', 'carpet'],
      self_level: ['beginner', 'intermediate', 'advanced', 'pro'],
      user_role: ['player', 'coach', 'admin'],
    },
  },
} as const;
