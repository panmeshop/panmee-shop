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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          code_hash: string
          consumed: boolean
          created_at: string
          email: string
          expires_at: string
          id: string
          purpose: string
        }
        Insert: {
          code_hash: string
          consumed?: boolean
          created_at?: string
          email: string
          expires_at: string
          id?: string
          purpose: string
        }
        Update: {
          code_hash?: string
          consumed?: boolean
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          purpose?: string
        }
        Relationships: []
      }
      pan_searches: {
        Row: {
          aadhaar_last4: string
          amount: number | null
          client_txn_id: string | null
          completed_at: string | null
          created_at: string
          customer_name: string | null
          id: string
          pan_number: string | null
          refund_reason: string | null
          refund_status: string
          refunded_at: string | null
          response_data: Json | null
          status: string
          tracking_id: string | null
          txn_ref: string | null
          user_id: string
        }
        Insert: {
          aadhaar_last4: string
          amount?: number | null
          client_txn_id?: string | null
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          pan_number?: string | null
          refund_reason?: string | null
          refund_status?: string
          refunded_at?: string | null
          response_data?: Json | null
          status?: string
          tracking_id?: string | null
          txn_ref?: string | null
          user_id: string
        }
        Update: {
          aadhaar_last4?: string
          amount?: number | null
          client_txn_id?: string | null
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          pan_number?: string | null
          refund_reason?: string | null
          refund_status?: string
          refunded_at?: string | null
          response_data?: Json | null
          status?: string
          tracking_id?: string | null
          txn_ref?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email_domain: string | null
          first_search_at: string | null
          first_search_device_fingerprint: string | null
          first_search_ip: unknown
          full_name: string | null
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          signup_device_fingerprint: string | null
          signup_ip: unknown
          signup_user_agent: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_domain?: string | null
          first_search_at?: string | null
          first_search_device_fingerprint?: string | null
          first_search_ip?: unknown
          full_name?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          signup_device_fingerprint?: string | null
          signup_ip?: unknown
          signup_user_agent?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_domain?: string | null
          first_search_at?: string | null
          first_search_device_fingerprint?: string | null
          first_search_ip?: unknown
          full_name?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          signup_device_fingerprint?: string | null
          signup_ip?: unknown
          signup_user_agent?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_attempts: {
        Row: {
          created_at: string
          decision: string
          id: string
          reason: string | null
          referred_user_id: string | null
          referrer_id: string | null
          signals: Json | null
        }
        Insert: {
          created_at?: string
          decision: string
          id?: string
          reason?: string | null
          referred_user_id?: string | null
          referrer_id?: string | null
          signals?: Json | null
        }
        Update: {
          created_at?: string
          decision?: string
          id?: string
          reason?: string | null
          referred_user_id?: string | null
          referrer_id?: string | null
          signals?: Json | null
        }
        Relationships: []
      }
      referral_blocklist: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          reason: string | null
          value: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          reason?: string | null
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          reason?: string | null
          value?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code_used: string
          created_at: string
          id: string
          paid_at: string | null
          referred_user_id: string
          referrer_id: string
          reward_amount: number | null
          search_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          code_used: string
          created_at?: string
          id?: string
          paid_at?: string | null
          referred_user_id: string
          referrer_id: string
          reward_amount?: number | null
          search_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          code_used?: string
          created_at?: string
          id?: string
          paid_at?: string | null
          referred_user_id?: string
          referrer_id?: string
          reward_amount?: number | null
          search_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_search_id_fkey"
            columns: ["search_id"]
            isOneToOne: false
            referencedRelation: "pan_searches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_topups: {
        Row: {
          amount: number
          created_at: string
          failed_at: string | null
          gateway_order_id: string | null
          id: string
          merchant_order_id: string
          paid_at: string | null
          payable_amount: number | null
          payment_url: string | null
          response_data: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          failed_at?: string | null
          gateway_order_id?: string | null
          id?: string
          merchant_order_id: string
          paid_at?: string | null
          payable_amount?: number | null
          payment_url?: string | null
          response_data?: Json | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          failed_at?: string | null
          gateway_order_id?: string | null
          id?: string
          merchant_order_id?: string
          paid_at?: string | null
          payable_amount?: number | null
          payment_url?: string | null
          response_data?: Json | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string | null
          ref_txn_id: string | null
          search_id: string | null
          status: string
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          ref_txn_id?: string | null
          search_id?: string | null
          status?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          ref_txn_id?: string | null
          search_id?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          low_balance_notified: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          low_balance_notified?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          low_balance_notified?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_add_blocklist: {
        Args: { p_kind: string; p_reason: string; p_value: string }
        Returns: string
      }
      admin_list_users: {
        Args: { p_search?: string }
        Returns: {
          balance: number
          created_at: string
          email: string
          full_name: string
          phone: string
          user_id: string
        }[]
      }
      admin_remove_blocklist: { Args: { p_id: string }; Returns: undefined }
      admin_set_min_topup: { Args: { p_amount: number }; Returns: number }
      admin_set_pan_charge: { Args: { p_amount: number }; Returns: number }
      admin_set_referral_reward: { Args: { p_amount: number }; Returns: number }
      admin_set_referral_threshold: {
        Args: { p_key: string; p_value: number }
        Returns: number
      }
      admin_wallet_adjust: {
        Args: {
          p_amount: number
          p_note: string
          p_type: string
          p_user_id: string
        }
        Returns: {
          balance: number
        }[]
      }
      gen_referral_code: { Args: never; Returns: string }
      get_min_topup: { Args: never; Returns: number }
      get_my_referral_summary: {
        Args: never
        Returns: {
          code: string
          reward_amount: number
          total_earned: number
          total_paid: number
          total_pending: number
          total_signups: number
        }[]
      }
      get_pan_charge: { Args: never; Returns: number }
      get_referral_reward: { Args: never; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_my_referrals: {
        Args: never
        Returns: {
          created_at: string
          id: string
          paid_at: string
          referred_email: string
          referred_name: string
          reward_amount: number
          status: string
        }[]
      }
      pan_search_complete:
        | {
            Args: {
              p_pan: string
              p_response: Json
              p_search_id: string
              p_tracking: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_device_fp?: string
              p_ip?: string
              p_pan: string
              p_response: Json
              p_search_id: string
              p_tracking: string
            }
            Returns: undefined
          }
      pan_search_debit: {
        Args: {
          p_aadhaar: string
          p_amount: number
          p_client_txn_id: string
          p_txn_ref: string
        }
        Returns: {
          balance: number
          reused: boolean
          search_id: string
          txn_ref: string
        }[]
      }
      pan_search_refund: {
        Args: { p_reason: string; p_search_id: string }
        Returns: {
          already_refunded: boolean
          balance: number
        }[]
      }
      record_signup_context: {
        Args: { p_device_fp: string; p_ip: string; p_user_agent: string }
        Returns: undefined
      }
      wallet_topup_credit: {
        Args: {
          p_amount: number
          p_gateway_order_id: string
          p_merchant_order_id: string
          p_paid_at: string
          p_response: Json
        }
        Returns: {
          balance: number
          credited: boolean
          user_id: string
        }[]
      }
      wallet_topup_mark_status: {
        Args: {
          p_merchant_order_id: string
          p_response: Json
          p_status: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
