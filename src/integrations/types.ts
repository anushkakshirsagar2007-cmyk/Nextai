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
      colleges: {
        Row: {
          avg_package_lpa: number | null
          city: string
          created_at: string
          description: string | null
          established: number | null
          fees_per_year: number | null
          highest_package_lpa: number | null
          highlights: string[] | null
          hostel_available: boolean | null
          id: string
          logo_url: string | null
          name: string
          ownership: string | null
          ranking_nirf: number | null
          short_name: string | null
          state: string
          type: string
          updated_at: string
          website: string | null
        }
        Insert: {
          avg_package_lpa?: number | null
          city: string
          created_at?: string
          description?: string | null
          established?: number | null
          fees_per_year?: number | null
          highest_package_lpa?: number | null
          highlights?: string[] | null
          hostel_available?: boolean | null
          id?: string
          logo_url?: string | null
          name: string
          ownership?: string | null
          ranking_nirf?: number | null
          short_name?: string | null
          state: string
          type: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          avg_package_lpa?: number | null
          city?: string
          created_at?: string
          description?: string | null
          established?: number | null
          fees_per_year?: number | null
          highest_package_lpa?: number | null
          highlights?: string[] | null
          hostel_available?: boolean | null
          id?: string
          logo_url?: string | null
          name?: string
          ownership?: string | null
          ranking_nirf?: number | null
          short_name?: string | null
          state?: string
          type?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      cutoffs: {
        Row: {
          branch: string
          category: string
          closing_percentile: number | null
          closing_rank: number | null
          college_id: string
          created_at: string
          exam: Database["public"]["Enums"]["exam_type"]
          gender: string | null
          id: string
          quota: string | null
          seats: number | null
          year: number
        }
        Insert: {
          branch: string
          category: string
          closing_percentile?: number | null
          closing_rank?: number | null
          college_id: string
          created_at?: string
          exam: Database["public"]["Enums"]["exam_type"]
          gender?: string | null
          id?: string
          quota?: string | null
          seats?: number | null
          year: number
        }
        Update: {
          branch?: string
          category?: string
          closing_percentile?: number | null
          closing_rank?: number | null
          college_id?: string
          created_at?: string
          exam?: Database["public"]["Enums"]["exam_type"]
          gender?: string | null
          id?: string
          quota?: string | null
          seats?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "cutoffs_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          college_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          college_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          college_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_items: {
        Row: {
          branch: string
          category: Database["public"]["Enums"]["rec_category"]
          college_id: string
          created_at: string
          cutoff_reference: number | null
          id: string
          probability: number
          rank_position: number | null
          reasoning: string | null
          report_id: string
        }
        Insert: {
          branch: string
          category: Database["public"]["Enums"]["rec_category"]
          college_id: string
          created_at?: string
          cutoff_reference?: number | null
          id?: string
          probability: number
          rank_position?: number | null
          reasoning?: string | null
          report_id: string
        }
        Update: {
          branch?: string
          category?: Database["public"]["Enums"]["rec_category"]
          college_id?: string
          created_at?: string
          cutoff_reference?: number | null
          id?: string
          probability?: number
          rank_position?: number | null
          reasoning?: string | null
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_items_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_items_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          ai_summary: string | null
          budget_max: number | null
          category: string
          created_at: string
          domicile: string | null
          exam: Database["public"]["Enums"]["exam_type"]
          gender: string | null
          home_university: string | null
          id: string
          inputs: Json
          preferred_branches: string[] | null
          preferred_cities: string[] | null
          report_code: string
          score: number
          score_type: string
          user_id: string
        }
        Insert: {
          ai_summary?: string | null
          budget_max?: number | null
          category: string
          created_at?: string
          domicile?: string | null
          exam: Database["public"]["Enums"]["exam_type"]
          gender?: string | null
          home_university?: string | null
          id?: string
          inputs?: Json
          preferred_branches?: string[] | null
          preferred_cities?: string[] | null
          report_code: string
          score: number
          score_type: string
          user_id: string
        }
        Update: {
          ai_summary?: string | null
          budget_max?: number | null
          category?: string
          created_at?: string
          domicile?: string | null
          exam?: Database["public"]["Enums"]["exam_type"]
          gender?: string | null
          home_university?: string | null
          id?: string
          inputs?: Json
          preferred_branches?: string[] | null
          preferred_cities?: string[] | null
          report_code?: string
          score?: number
          score_type?: string
          user_id?: string
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      exam_type: "MHT_CET" | "JEE_MAIN" | "NEET" | "DSE_DIPLOMA" | "OTHER"
      rec_category: "DREAM" | "MODERATE" | "SAFE"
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
      exam_type: ["MHT_CET", "JEE_MAIN", "NEET", "DSE_DIPLOMA", "OTHER"],
      rec_category: ["DREAM", "MODERATE", "SAFE"],
    },
  },
} as const
