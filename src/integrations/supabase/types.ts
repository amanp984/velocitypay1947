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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          account_number: string
          account_type: string
          available_balance: number
          bank_id: string
          branch_name: string | null
          created_at: string
          holder_name: string
          id: string
          ifsc: string | null
          is_active: boolean
          is_primary: boolean
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          account_type?: string
          available_balance?: number
          bank_id: string
          branch_name?: string | null
          created_at?: string
          holder_name: string
          id?: string
          ifsc?: string | null
          is_active?: boolean
          is_primary?: boolean
          owner_id: string
        }
        Update: {
          account_number?: string
          account_type?: string
          available_balance?: number
          bank_id?: string
          branch_name?: string | null
          created_at?: string
          holder_name?: string
          id?: string
          ifsc?: string | null
          is_active?: boolean
          is_primary?: boolean
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "banks"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          accent: string
          created_at: string
          extras: NonNullable<Json>
          id: string
          receipt_bank_name: string
          receipt_footer: string
          receipt_powered_by: string
          receipt_theme: string
          success_message: string
          theme_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string
          created_at?: string
          extras?: NonNullable<Json>
          id?: string
          receipt_bank_name?: string
          receipt_footer?: string
          receipt_powered_by?: string
          receipt_theme?: string
          success_message?: string
          theme_mode?: string
          updated_at?: string
        }
        Update: {
          accent?: string
          created_at?: string
          extras?: NonNullable<Json>
          id?: string
          receipt_bank_name?: string
          receipt_footer?: string
          receipt_powered_by?: string
          receipt_theme?: string
          success_message?: string
          theme_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      banks: {
        Row: {
          bank_name: string
          category: string
          color: string
          created_at: string
          id: string
          is_active: boolean
          logo_url: string | null
          short: string
        }
        ComputedFields: never
        Insert: {
          bank_name: string
          category?: string
          color?: string
          created_at?: string
          id: string
          is_active?: boolean
          logo_url?: string | null
          short?: string
        }
        Update: {
          bank_name?: string
          category?: string
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          logo_url?: string | null
          short?: string
        }
        Relationships: []
      }
      beneficiaries: {
        Row: {
          account_holder: string
          account_number: string
          bank_id: string
          created_at: string
          id: string
          ifsc: string | null
          mobile: string | null
          nickname: string | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          account_holder: string
          account_number: string
          bank_id: string
          created_at?: string
          id?: string
          ifsc?: string | null
          mobile?: string | null
          nickname?: string | null
          owner_id: string
        }
        Update: {
          account_holder?: string
          account_number?: string
          bank_id?: string
          created_at?: string
          id?: string
          ifsc?: string | null
          mobile?: string | null
          nickname?: string | null
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beneficiaries_bank_id_fkey"
            columns: ["bank_id"]
            isOneToOne: false
            referencedRelation: "banks"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          app_reference: string | null
          beneficiary_id: string | null
          created_at: string
          demo_created_at: string | null
          demo_final_outcome: string | null
          demo_finalize_at: string | null
          demo_finalized_at: string | null
          demo_review_required: boolean
          id: string
          note: string | null
          owner_id: string
          payment_method: string | null
          receiver_account: string | null
          receiver_bank: string | null
          receiver_bank_id: string | null
          receiver_name: string
          receiver_upi_id: string | null
          sender_account_id: string | null
          sender_account_masked: string | null
          sender_bank_id: string | null
          sender_bank_name: string | null
          status: string
          transaction_id: string
          type: string
          utr: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          app_reference?: string | null
          beneficiary_id?: string | null
          created_at?: string
          demo_created_at?: string | null
          demo_final_outcome?: string | null
          demo_finalize_at?: string | null
          demo_finalized_at?: string | null
          demo_review_required?: boolean
          id?: string
          note?: string | null
          owner_id: string
          payment_method?: string | null
          receiver_account?: string | null
          receiver_bank?: string | null
          receiver_bank_id?: string | null
          receiver_name: string
          receiver_upi_id?: string | null
          sender_account_id?: string | null
          sender_account_masked?: string | null
          sender_bank_id?: string | null
          sender_bank_name?: string | null
          status?: string
          transaction_id: string
          type?: string
          utr: string
        }
        Update: {
          amount?: number
          app_reference?: string | null
          beneficiary_id?: string | null
          created_at?: string
          demo_created_at?: string | null
          demo_final_outcome?: string | null
          demo_finalize_at?: string | null
          demo_finalized_at?: string | null
          demo_review_required?: boolean
          id?: string
          note?: string | null
          owner_id?: string
          payment_method?: string | null
          receiver_account?: string | null
          receiver_bank?: string | null
          receiver_bank_id?: string | null
          receiver_name?: string
          receiver_upi_id?: string | null
          sender_account_id?: string | null
          sender_account_masked?: string | null
          sender_bank_id?: string | null
          sender_bank_name?: string | null
          status?: string
          transaction_id?: string
          type?: string
          utr?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "beneficiaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_sender_account_id_fkey"
            columns: ["sender_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      finalize_due_demo_transactions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      process_payment: {
        Args: {
          p_amount: number
          p_beneficiary_id: string
          p_note: string
          p_owner_id: string
          p_receiver_account: string
          p_receiver_bank: string
          p_receiver_bank_id: string
          p_receiver_name: string
          p_receiver_upi_id: string
          p_sender_account_id: string
        }
        Returns: {
          amount: number
          app_reference: string | null
          beneficiary_id: string | null
          created_at: string
          demo_created_at: string | null
          demo_final_outcome: string | null
          demo_finalize_at: string | null
          demo_finalized_at: string | null
          demo_review_required: boolean
          id: string
          note: string | null
          owner_id: string
          payment_method: string | null
          receiver_account: string | null
          receiver_bank: string | null
          receiver_bank_id: string | null
          receiver_name: string
          receiver_upi_id: string | null
          sender_account_id: string | null
          sender_account_masked: string | null
          sender_bank_id: string | null
          sender_bank_name: string | null
          status: string
          transaction_id: string
          type: string
          utr: string
        }
        SetofOptions: {
          from: "*"
          to: "transactions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
