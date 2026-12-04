// Bu dosya `npm run db:types` ile üretildi; elle düzenleme.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      app_config: {
        Row: {
          key: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          key?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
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
      coach_profile_views: {
        Row: {
          coach_id: string;
          day: string;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          coach_id: string;
          day?: string;
          viewer_id: string;
        };
        Update: {
          coach_id?: string;
          day?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'coach_profile_views_coach_id_fkey';
            columns: ['coach_id'];
            isOneToOne: false;
            referencedRelation: 'coach_profiles';
            referencedColumns: ['user_id'];
          },
          {
            foreignKeyName: 'coach_profile_views_viewer_id_fkey';
            columns: ['viewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      coach_profiles: {
        Row: {
          admin_hidden_at: string | null;
          certifications: NonNullable<Json>;
          created_at: string;
          description: string;
          districts: string[];
          gallery: string[];
          headline: string;
          is_featured_until: string | null;
          is_founding_coach: boolean;
          is_listed: boolean;
          listed_until: string | null;
          price_max: number;
          price_min: number;
          rating_avg: number;
          rating_count: number;
          updated_at: string;
          user_id: string;
          verification_note: string | null;
          verification_requested_at: string | null;
          verification_status: Database['public']['Enums']['coach_verification_status'];
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          admin_hidden_at?: string | null;
          certifications?: NonNullable<Json>;
          created_at?: string;
          description: string;
          districts: string[];
          gallery?: string[];
          headline: string;
          is_featured_until?: string | null;
          is_founding_coach?: boolean;
          is_listed?: boolean;
          listed_until?: string | null;
          price_max: number;
          price_min: number;
          rating_avg?: number;
          rating_count?: number;
          updated_at?: string;
          user_id?: string;
          verification_note?: string | null;
          verification_requested_at?: string | null;
          verification_status?: Database['public']['Enums']['coach_verification_status'];
          verified_at?: string | null;
        };
        Update: {
          admin_hidden_at?: string | null;
          certifications?: NonNullable<Json>;
          created_at?: string;
          description?: string;
          districts?: string[];
          gallery?: string[];
          headline?: string;
          is_featured_until?: string | null;
          is_founding_coach?: boolean;
          is_listed?: boolean;
          listed_until?: string | null;
          price_max?: number;
          price_min?: number;
          rating_avg?: number;
          rating_count?: number;
          updated_at?: string;
          user_id?: string;
          verification_note?: string | null;
          verification_requested_at?: string | null;
          verification_status?: Database['public']['Enums']['coach_verification_status'];
          verified_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'coach_profiles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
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
          coach_id: string | null;
          created_at: string;
          id: string;
          last_message_at: string | null;
          match_request_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          coach_id?: string | null;
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          match_request_id?: string | null;
        };
        Update: {
          coach_id?: string | null;
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          match_request_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_coach_id_fkey';
            columns: ['coach_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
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
      elo_history: {
        Row: {
          created_at: string;
          elo_after: number;
          elo_before: number;
          id: string;
          match_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          elo_after: number;
          elo_before: number;
          id?: string;
          match_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          elo_after?: number;
          elo_before?: number;
          id?: string;
          match_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'elo_history_match_id_fkey';
            columns: ['match_id'];
            isOneToOne: false;
            referencedRelation: 'matches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'elo_history_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      feedback: {
        Row: {
          app_version: string | null;
          body: string;
          created_at: string;
          id: string;
          platform: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          app_version?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          platform?: string | null;
          user_id?: string | null;
        };
        Update: {
          app_version?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          platform?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'feedback_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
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
      matches: {
        Row: {
          cancelled_at: string | null;
          cancelled_by: string | null;
          confirmed_at: string | null;
          confirmed_by: string | null;
          court_id: string | null;
          created_at: string;
          dispute_reason: string | null;
          id: string;
          no_show_user: string | null;
          player_a: string | null;
          player_b: string | null;
          player_c: string | null;
          player_d: string | null;
          reminded_at: string | null;
          request_id: string | null;
          scheduled_at: string;
          score: Json | null;
          status: Database['public']['Enums']['match_status'];
          submitted_at: string | null;
          submitted_by: string | null;
          type: Database['public']['Enums']['match_request_type'];
          unfinished: boolean;
          updated_at: string;
          winner: string | null;
        };
        ComputedFields: never;
        Insert: {
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          court_id?: string | null;
          created_at?: string;
          dispute_reason?: string | null;
          id?: string;
          no_show_user?: string | null;
          player_a?: string | null;
          player_b?: string | null;
          player_c?: string | null;
          player_d?: string | null;
          reminded_at?: string | null;
          request_id?: string | null;
          scheduled_at: string;
          score?: Json | null;
          status?: Database['public']['Enums']['match_status'];
          submitted_at?: string | null;
          submitted_by?: string | null;
          type: Database['public']['Enums']['match_request_type'];
          unfinished?: boolean;
          updated_at?: string;
          winner?: string | null;
        };
        Update: {
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          confirmed_at?: string | null;
          confirmed_by?: string | null;
          court_id?: string | null;
          created_at?: string;
          dispute_reason?: string | null;
          id?: string;
          no_show_user?: string | null;
          player_a?: string | null;
          player_b?: string | null;
          player_c?: string | null;
          player_d?: string | null;
          reminded_at?: string | null;
          request_id?: string | null;
          scheduled_at?: string;
          score?: Json | null;
          status?: Database['public']['Enums']['match_status'];
          submitted_at?: string | null;
          submitted_by?: string | null;
          type?: Database['public']['Enums']['match_request_type'];
          unfinished?: boolean;
          updated_at?: string;
          winner?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'matches_cancelled_by_fkey';
            columns: ['cancelled_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_confirmed_by_fkey';
            columns: ['confirmed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_court_id_fkey';
            columns: ['court_id'];
            isOneToOne: false;
            referencedRelation: 'courts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_no_show_user_fkey';
            columns: ['no_show_user'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_player_a_fkey';
            columns: ['player_a'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_player_b_fkey';
            columns: ['player_b'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_player_c_fkey';
            columns: ['player_c'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_player_d_fkey';
            columns: ['player_d'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: true;
            referencedRelation: 'match_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_submitted_by_fkey';
            columns: ['submitted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'matches_winner_fkey';
            columns: ['winner'];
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
      notifications: {
        Row: {
          created_at: string;
          id: string;
          kind: Database['public']['Enums']['notification_kind'];
          payload: NonNullable<Json>;
          push_status: Database['public']['Enums']['push_status'];
          pushed_at: string | null;
          read_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database['public']['Enums']['notification_kind'];
          payload?: NonNullable<Json>;
          push_status?: Database['public']['Enums']['push_status'];
          pushed_at?: string | null;
          read_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database['public']['Enums']['notification_kind'];
          payload?: NonNullable<Json>;
          push_status?: Database['public']['Enums']['push_status'];
          pushed_at?: string | null;
          read_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profile_private: {
        Row: {
          created_at: string;
          invite_code: string | null;
          invited_by: string | null;
          notify_coach: boolean;
          notify_matches: boolean;
          notify_messages: boolean;
          notify_requests: boolean;
          suspension_reason: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          invite_code?: string | null;
          invited_by?: string | null;
          notify_coach?: boolean;
          notify_matches?: boolean;
          notify_messages?: boolean;
          notify_requests?: boolean;
          suspension_reason?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          invite_code?: string | null;
          invited_by?: string | null;
          notify_coach?: boolean;
          notify_matches?: boolean;
          notify_messages?: boolean;
          notify_requests?: boolean;
          suspension_reason?: string | null;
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
          suspended_until: string | null;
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
          suspended_until?: string | null;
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
          suspended_until?: string | null;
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
      push_tokens: {
        Row: {
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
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
          resolution_note: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_snapshot: Json | null;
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
          resolution_note?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id: string;
          target_snapshot?: Json | null;
          target_type: Database['public']['Enums']['report_target'];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string | null;
          resolution_note?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
          target_id?: string;
          target_snapshot?: Json | null;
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
          {
            foreignKeyName: 'reports_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          author_id: string;
          coach_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          rating: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          coach_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating: number;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          coach_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          rating?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_coach_id_fkey';
            columns: ['coach_id'];
            isOneToOne: false;
            referencedRelation: 'coach_profiles';
            referencedColumns: ['user_id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      adjust_trust: { Args: { delta: number; target: string }; Returns: undefined };
      admin_can_see_message_image: { Args: { path: string }; Returns: boolean };
      admin_counts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          disputed_matches: number;
          feedback_7d: number;
          open_reports: number;
          pending_coaches: number;
          pending_courts: number;
        }[];
      };
      admin_disputed_matches: {
        Args: Record<PropertyKey, never>;
        Returns: {
          court_name: string;
          dispute_reason: string;
          disputed_at: string;
          match_id: string;
          no_show_user: string;
          player_a: string;
          player_a_name: string;
          player_b: string;
          player_b_name: string;
          scheduled_at: string;
          score: Json;
          submitted_at: string;
          submitted_by: string;
          type: Database['public']['Enums']['match_request_type'];
          unfinished: boolean;
          winner: string;
        }[];
      };
      admin_feedback: {
        Args: Record<PropertyKey, never>;
        Returns: {
          app_version: string;
          body: string;
          created_at: string;
          feedback_id: string;
          full_name: string;
          platform: string;
          user_id: string;
        }[];
      };
      admin_pending_coaches: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          certifications: Json;
          description: string;
          districts: string[];
          full_name: string;
          headline: string;
          price_max: number;
          price_min: number;
          user_id: string;
          verification_requested_at: string;
        }[];
      };
      admin_pending_courts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          address: string;
          court_count: number;
          court_id: string;
          created_at: string;
          district: string;
          has_indoor: boolean;
          has_outdoor: boolean;
          lat: number;
          lng: number;
          name: string;
          phone: string;
          submission_note: string;
          submitted_by: string;
          submitter_name: string;
          surfaces: Database['public']['Enums']['court_surface'][];
          website: string;
        }[];
      };
      admin_reports: {
        Args: { report_status?: Database['public']['Enums']['report_status'] };
        Returns: {
          created_at: string;
          details: string;
          reason: Database['public']['Enums']['report_reason'];
          report_id: string;
          reporter_id: string;
          reporter_name: string;
          resolution_note: string;
          resolved_at: string;
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_image: string;
          target_open_reports: number;
          target_rating: number;
          target_removed: boolean;
          target_text: string;
          target_type: Database['public']['Enums']['report_target'];
          target_user_id: string;
          target_user_name: string;
        }[];
      };
      admin_resolve_dispute: {
        Args: { outcome: string; target_match: string };
        Returns: undefined;
      };
      admin_resolve_report: {
        Args: { action: string; note?: string; report: string };
        Returns: undefined;
      };
      admin_review_court: { Args: { approve: boolean; court: string }; Returns: undefined };
      admin_set_coach_hidden: { Args: { coach: string; hidden: boolean }; Returns: undefined };
      admin_suspend_user: {
        Args: { reason: string; target: string; until: string };
        Returns: undefined;
      };
      admin_unsuspend_user: { Args: { target: string }; Returns: undefined };
      admin_users: {
        Args: { query: string };
        Returns: {
          avatar_url: string;
          created_at: string;
          district: string;
          elo: number;
          full_name: string;
          open_reports: number;
          role: Database['public']['Enums']['user_role'];
          suspended_until: string;
          suspension_reason: string;
          trust_score: number;
          user_id: string;
        }[];
      };
      assert_admin: { Args: Record<PropertyKey, never>; Returns: undefined };
      can_review_coach: { Args: { coach: string }; Returns: boolean };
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
      cancel_match: { Args: { match_id: string }; Returns: undefined };
      claim_push_batch: {
        Args: { max_count?: number };
        Returns: {
          badge: number;
          id: string;
          kind: Database['public']['Enums']['notification_kind'];
          payload: Json;
          tokens: string[];
          user_id: string;
        }[];
      };
      clear_expired_suspensions: { Args: Record<PropertyKey, never>; Returns: number };
      confirm_match_result: {
        Args: { confirmer?: string; target_match: string };
        Returns: undefined;
      };
      conversation_has_block: { Args: { conversation: string }; Returns: boolean };
      display_name: { Args: { target: string }; Returns: string };
      elo_k_factor: { Args: { target: string }; Returns: number };
      expire_match_requests: { Args: Record<PropertyKey, never>; Returns: number };
      finalize_no_show: { Args: { confirmer?: string; target_match: string }; Returns: undefined };
      generate_invite_code: { Args: Record<PropertyKey, never>; Returns: string };
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_blocked_with: { Args: { other: string }; Returns: boolean };
      is_conversation_member: { Args: { conversation: string }; Returns: boolean };
      is_member_of_image_path: { Args: { path: string }; Returns: boolean };
      is_valid_availability: { Args: { value: Json }; Returns: boolean };
      is_valid_certifications: { Args: { value: Json }; Returns: boolean };
      is_valid_coach_gallery: { Args: { owner: string; paths: string[] }; Returns: boolean };
      is_valid_tiebreak: { Args: { target: number; x: number; y: number }; Returns: boolean };
      lock_my_match: {
        Args: { target_match: string };
        Returns: {
          cancelled_at: string | null;
          cancelled_by: string | null;
          confirmed_at: string | null;
          confirmed_by: string | null;
          court_id: string | null;
          created_at: string;
          dispute_reason: string | null;
          id: string;
          no_show_user: string | null;
          player_a: string | null;
          player_b: string | null;
          player_c: string | null;
          player_d: string | null;
          reminded_at: string | null;
          request_id: string | null;
          scheduled_at: string;
          score: Json | null;
          status: Database['public']['Enums']['match_status'];
          submitted_at: string | null;
          submitted_by: string | null;
          type: Database['public']['Enums']['match_request_type'];
          unfinished: boolean;
          updated_at: string;
          winner: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'matches';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      match_request_pending_limit: { Args: Record<PropertyKey, never>; Returns: number };
      match_response_window: { Args: Record<PropertyKey, never>; Returns: string };
      match_result_deadline: { Args: Record<PropertyKey, never>; Returns: string };
      my_blocked_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string;
          blocked_at: string;
          full_name: string;
          user_id: string;
        }[];
      };
      my_coach_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          conversations_30d: number;
          views_30d: number;
        }[];
      };
      my_conversations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          coach_id: string;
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
      my_invite: {
        Args: Record<PropertyKey, never>;
        Returns: {
          code: string;
          invited_count: number;
        }[];
      };
      my_suspension: {
        Args: Record<PropertyKey, never>;
        Returns: {
          reason: string;
          suspended_until: string;
        }[];
      };
      notify: {
        Args: {
          notification_kind: Database['public']['Enums']['notification_kind'];
          notification_payload: Json;
          target: string;
        };
        Returns: undefined;
      };
      player_match_stats: {
        Args: { target: string };
        Returns: {
          losses: number;
          played: number;
          wins: number;
        }[];
      };
      player_recent_matches: {
        Args: { max_count?: number; target: string };
        Returns: {
          match_id: string;
          opponent_id: string;
          played_at: string;
          score: Json;
          type: Database['public']['Enums']['match_request_type'];
          unfinished: boolean;
          won: boolean;
        }[];
      };
      process_matches: { Args: Record<PropertyKey, never>; Returns: number };
      process_notifications: { Args: Record<PropertyKey, never>; Returns: undefined };
      push_failed: {
        Args: { dead_tokens: string[]; notification_ids: string[] };
        Returns: undefined;
      };
      record_coach_view: { Args: { coach: string }; Returns: undefined };
      redeem_invite_code: { Args: { code: string }; Returns: undefined };
      register_push_token: { Args: { platform: string; token: string }; Returns: undefined };
      report_no_show: { Args: { match_id: string }; Returns: undefined };
      report_target_exists: {
        Args: { kind: Database['public']['Enums']['report_target']; target: string };
        Returns: boolean;
      };
      report_target_summary: {
        Args: { kind: Database['public']['Enums']['report_target']; target: string };
        Returns: Json;
      };
      request_coach_verification: { Args: Record<PropertyKey, never>; Returns: undefined };
      request_push_dispatch: { Args: Record<PropertyKey, never>; Returns: undefined };
      respond_to_match_request: {
        Args: { action: string; chosen_time?: string; request_id: string };
        Returns: string;
      };
      respond_to_match_result: {
        Args: { action: string; match_id: string; reason?: string };
        Returns: undefined;
      };
      revert_match_elo: { Args: { target_match: string }; Returns: undefined };
      review_coach_verification: {
        Args: { approve: boolean; coach: string; note?: string };
        Returns: undefined;
      };
      score_int: { Args: { value: Json }; Returns: number };
      set_notification_prefs: {
        Args: { coach: boolean; matches: boolean; messages: boolean; requests: boolean };
        Returns: undefined;
      };
      start_coach_conversation: { Args: { coach: string; trial?: boolean }; Returns: string };
      starting_elo: { Args: { level: Database['public']['Enums']['self_level'] }; Returns: number };
      submit_match_result: {
        Args: { match_id: string; score?: Json; unfinished?: boolean };
        Returns: undefined;
      };
      touch_last_active: { Args: Record<PropertyKey, never>; Returns: undefined };
      unregister_push_token: { Args: { token: string }; Returns: undefined };
      validate_match_score: { Args: { score: Json; unfinished?: boolean }; Returns: string };
      wants_push: {
        Args: { kind: Database['public']['Enums']['notification_kind']; target: string };
        Returns: boolean;
      };
    };
    Enums: {
      coach_verification_status: 'none' | 'pending' | 'verified' | 'rejected';
      court_surface: 'hard' | 'clay' | 'grass' | 'carpet';
      match_request_status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired';
      match_request_type: 'singles' | 'doubles_fourth' | 'practice';
      match_status:
        'scheduled' | 'awaiting_result' | 'completed' | 'disputed' | 'no_show' | 'cancelled';
      notification_kind:
        | 'request_received'
        | 'request_accepted'
        | 'message'
        | 'result_pending'
        | 'result_disputed'
        | 'match_reminder'
        | 'coach_conversation'
        | 'coach_verification';
      push_status: 'pending' | 'sent' | 'skipped' | 'failed';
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
      coach_verification_status: ['none', 'pending', 'verified', 'rejected'],
      court_surface: ['hard', 'clay', 'grass', 'carpet'],
      match_request_status: ['pending', 'accepted', 'declined', 'cancelled', 'expired'],
      match_request_type: ['singles', 'doubles_fourth', 'practice'],
      match_status: [
        'scheduled',
        'awaiting_result',
        'completed',
        'disputed',
        'no_show',
        'cancelled',
      ],
      notification_kind: [
        'request_received',
        'request_accepted',
        'message',
        'result_pending',
        'result_disputed',
        'match_reminder',
        'coach_conversation',
        'coach_verification',
      ],
      push_status: ['pending', 'sent', 'skipped', 'failed'],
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
