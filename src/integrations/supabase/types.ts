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
      audit_jurnali: {
        Row: {
          cedvel: string
          detallar: Json | null
          emeliyyat: string
          icraci_id: string | null
          id: number
          qeyd_id: string | null
          tarix: string
        }
        Insert: {
          cedvel: string
          detallar?: Json | null
          emeliyyat: string
          icraci_id?: string | null
          id?: number
          qeyd_id?: string | null
          tarix?: string
        }
        Update: {
          cedvel?: string
          detallar?: Json | null
          emeliyyat?: string
          icraci_id?: string | null
          id?: number
          qeyd_id?: string | null
          tarix?: string
        }
        Relationships: []
      }
      bildirisler: {
        Row: {
          id: string
          istifadeci_id: string
          kanal: string
          metn: string
          novu: string
          oxunub: boolean
          rezervasiya_id: string | null
          yaradilma_tarixi: string
        }
        Insert: {
          id?: string
          istifadeci_id: string
          kanal?: string
          metn: string
          novu?: string
          oxunub?: boolean
          rezervasiya_id?: string | null
          yaradilma_tarixi?: string
        }
        Update: {
          id?: string
          istifadeci_id?: string
          kanal?: string
          metn?: string
          novu?: string
          oxunub?: boolean
          rezervasiya_id?: string | null
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      elan_bloklari: {
        Row: {
          baslama: string
          bitme: string
          elan_id: string
          id: string
          sebeb: string
        }
        Insert: {
          baslama: string
          bitme: string
          elan_id: string
          id?: string
          sebeb?: string
        }
        Update: {
          baslama?: string
          bitme?: string
          elan_id?: string
          id?: string
          sebeb?: string
        }
        Relationships: []
      }
      elanlar: {
        Row: {
          baslq: string
          baxis_sayi: number
          bos_gun_baslama: string | null
          bos_gun_bitme: string | null
          enlik: number | null
          ev_sahibi: string
          id: string
          imkanlar: string[]
          metr: number
          otaqlar: Json
          qiymet: number
          qonaq: number
          rayon: string
          region: string
          region_slug: string
          rey_sayi: number
          reyting: number
          sahib_id: string | null
          sekiller: string[]
          slug: string
          status: string
          tesvir: string
          tip: string
          unvan: string
          uzunluq: number | null
          xidmetler: string[]
          yaradilma_tarixi: string
          yatag: number
          yenilenme_tarixi: string
        }
        Insert: {
          baslq: string
          baxis_sayi?: number
          bos_gun_baslama?: string | null
          bos_gun_bitme?: string | null
          enlik?: number | null
          ev_sahibi?: string
          id?: string
          imkanlar?: string[]
          metr?: number
          otaqlar?: Json
          qiymet?: number
          qonaq?: number
          rayon: string
          region: string
          region_slug: string
          rey_sayi?: number
          reyting?: number
          sahib_id?: string | null
          sekiller?: string[]
          slug: string
          status?: string
          tesvir?: string
          tip?: string
          unvan?: string
          uzunluq?: number | null
          xidmetler?: string[]
          yaradilma_tarixi?: string
          yatag?: number
          yenilenme_tarixi?: string
        }
        Update: {
          baslq?: string
          baxis_sayi?: number
          bos_gun_baslama?: string | null
          bos_gun_bitme?: string | null
          enlik?: number | null
          ev_sahibi?: string
          id?: string
          imkanlar?: string[]
          metr?: number
          otaqlar?: Json
          qiymet?: number
          qonaq?: number
          rayon?: string
          region?: string
          region_slug?: string
          rey_sayi?: number
          reyting?: number
          sahib_id?: string | null
          sekiller?: string[]
          slug?: string
          status?: string
          tesvir?: string
          tip?: string
          unvan?: string
          uzunluq?: number | null
          xidmetler?: string[]
          yaradilma_tarixi?: string
          yatag?: number
          yenilenme_tarixi?: string
        }
        Relationships: []
      }
      ev_sahibi_muracietleri: {
        Row: {
          bolge: string
          bos_gun_baslama: string | null
          bos_gun_bitme: string | null
          elaqe_telefon: string
          ev_adi: string
          id: string
          istifadeci_id: string
          qiymet: number
          rayon: string
          status: string
          tesvir: string
          tip: string
          yaradilma_tarixi: string
        }
        Insert: {
          bolge: string
          bos_gun_baslama?: string | null
          bos_gun_bitme?: string | null
          elaqe_telefon?: string
          ev_adi: string
          id?: string
          istifadeci_id: string
          qiymet?: number
          rayon?: string
          status?: string
          tesvir?: string
          tip?: string
          yaradilma_tarixi?: string
        }
        Update: {
          bolge?: string
          bos_gun_baslama?: string | null
          bos_gun_bitme?: string | null
          elaqe_telefon?: string
          ev_adi?: string
          id?: string
          istifadeci_id?: string
          qiymet?: number
          rayon?: string
          status?: string
          tesvir?: string
          tip?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      hekayeler: {
        Row: {
          ad_soyad: string
          dil: string
          id: string
          istifadeci_id: string | null
          metn: string
          seher: string
          yaradilma_tarixi: string
        }
        Insert: {
          ad_soyad?: string
          dil?: string
          id?: string
          istifadeci_id?: string | null
          metn?: string
          seher?: string
          yaradilma_tarixi?: string
        }
        Update: {
          ad_soyad?: string
          dil?: string
          id?: string
          istifadeci_id?: string | null
          metn?: string
          seher?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      kocurmeler: {
        Row: {
          hesab_id: string | null
          id: string
          mebleg: number
          odenis_id: string
          odenis_tarixi: string | null
          status: string
        }
        Insert: {
          hesab_id?: string | null
          id?: string
          mebleg: number
          odenis_id: string
          odenis_tarixi?: string | null
          status?: string
        }
        Update: {
          hesab_id?: string | null
          id?: string
          mebleg?: number
          odenis_id?: string
          odenis_tarixi?: string | null
          status?: string
        }
        Relationships: []
      }
      komissiya_ayarlari: {
        Row: {
          faiz: number
          id: string
          quvvede_tarixi: string
          yaradan: string | null
          yaradilma_tarixi: string
        }
        Insert: {
          faiz: number
          id?: string
          quvvede_tarixi?: string
          yaradan?: string | null
          yaradilma_tarixi?: string
        }
        Update: {
          faiz?: number
          id?: string
          quvvede_tarixi?: string
          yaradan?: string | null
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      mesajlar: {
        Row: {
          gonderen_id: string
          gonderilme_tarixi: string
          id: string
          metn: string
          oxunma_tarixi: string | null
          sohbet_id: string
        }
        Insert: {
          gonderen_id: string
          gonderilme_tarixi?: string
          id?: string
          metn: string
          oxunma_tarixi?: string | null
          sohbet_id: string
        }
        Update: {
          gonderen_id?: string
          gonderilme_tarixi?: string
          id?: string
          metn?: string
          oxunma_tarixi?: string | null
          sohbet_id?: string
        }
        Relationships: []
      }
      odenis_hesablari: {
        Row: {
          aktivdir: boolean
          hesab_nomresi: string
          hesab_sahibi: string
          id: string
          istifadeci_id: string
          yaradilma_tarixi: string
        }
        Insert: {
          aktivdir?: boolean
          hesab_nomresi: string
          hesab_sahibi: string
          id?: string
          istifadeci_id: string
          yaradilma_tarixi?: string
        }
        Update: {
          aktivdir?: boolean
          hesab_nomresi?: string
          hesab_sahibi?: string
          id?: string
          istifadeci_id?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      odenisler: {
        Row: {
          id: string
          komissiya: number
          komissiya_ayar_id: string
          mebleg: number
          odenis_tarixi: string
          qaytarilan: number
          rezervasiya_id: string
          status: string
        }
        Insert: {
          id?: string
          komissiya: number
          komissiya_ayar_id: string
          mebleg: number
          odenis_tarixi?: string
          qaytarilan?: number
          rezervasiya_id: string
          status?: string
        }
        Update: {
          id?: string
          komissiya?: number
          komissiya_ayar_id?: string
          mebleg?: number
          odenis_tarixi?: string
          qaytarilan?: number
          rezervasiya_id?: string
          status?: string
        }
        Relationships: []
      }
      profiller: {
        Row: {
          ad_soyad: string
          email: string
          id: string
          istifadeci_id: string
          razilik_tarixi: string | null
          rol: string
          status: string
          telefon: string | null
          yaradilma_tarixi: string
          yenilenme_tarixi: string
        }
        Insert: {
          ad_soyad?: string
          email?: string
          id?: string
          istifadeci_id: string
          razilik_tarixi?: string | null
          rol?: string
          status?: string
          telefon?: string | null
          yaradilma_tarixi?: string
          yenilenme_tarixi?: string
        }
        Update: {
          ad_soyad?: string
          email?: string
          id?: string
          istifadeci_id?: string
          razilik_tarixi?: string | null
          rol?: string
          status?: string
          telefon?: string | null
          yaradilma_tarixi?: string
          yenilenme_tarixi?: string
        }
        Relationships: []
      }
      regionlar: {
        Row: {
          ad: string
          id: string
          merkez_x: number
          merkez_y: number
          qisa_tesvir: string
          sira: number
          slug: string
          svg_path: string
          yaradilma_tarixi: string
        }
        Insert: {
          ad: string
          id?: string
          merkez_x?: number
          merkez_y?: number
          qisa_tesvir?: string
          sira?: number
          slug: string
          svg_path?: string
          yaradilma_tarixi?: string
        }
        Update: {
          ad?: string
          id?: string
          merkez_x?: number
          merkez_y?: number
          qisa_tesvir?: string
          sira?: number
          slug?: string
          svg_path?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      reyler: {
        Row: {
          ad_soyad: string
          elan_id: string
          id: string
          istifadeci_id: string | null
          metn: string
          rezervasiya_id: string | null
          status: string
          ulduz: number
          yaradilma_tarixi: string
        }
        Insert: {
          ad_soyad?: string
          elan_id: string
          id?: string
          istifadeci_id?: string | null
          metn?: string
          rezervasiya_id?: string | null
          status?: string
          ulduz?: number
          yaradilma_tarixi?: string
        }
        Update: {
          ad_soyad?: string
          elan_id?: string
          id?: string
          istifadeci_id?: string | null
          metn?: string
          rezervasiya_id?: string | null
          status?: string
          ulduz?: number
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      rezervasiyalar: {
        Row: {
          cavab_muddeti: string
          cixis: string
          elan_id: string
          gecelik_qiymet: number
          giris: string
          id: string
          legv_eden: string | null
          legv_sebebi: string | null
          odenis_muddeti: string | null
          qonaq_id: string
          qonaq_sayi: number
          status: string
          yaradilma_tarixi: string
        }
        Insert: {
          cavab_muddeti?: string
          cixis: string
          elan_id: string
          gecelik_qiymet?: number
          giris: string
          id?: string
          legv_eden?: string | null
          legv_sebebi?: string | null
          odenis_muddeti?: string | null
          qonaq_id: string
          qonaq_sayi?: number
          status?: string
          yaradilma_tarixi?: string
        }
        Update: {
          cavab_muddeti?: string
          cixis?: string
          elan_id?: string
          gecelik_qiymet?: number
          giris?: string
          id?: string
          legv_eden?: string | null
          legv_sebebi?: string | null
          odenis_muddeti?: string | null
          qonaq_id?: string
          qonaq_sayi?: number
          status?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      sevimliler: {
        Row: {
          elan_id: string
          id: string
          istifadeci_id: string
          yaradilma_tarixi: string
        }
        Insert: {
          elan_id: string
          id?: string
          istifadeci_id: string
          yaradilma_tarixi?: string
        }
        Update: {
          elan_id?: string
          id?: string
          istifadeci_id?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      sikayetler: {
        Row: {
          elan_id: string | null
          hell_eden: string | null
          hell_tarixi: string | null
          id: string
          mesaj_id: string | null
          qerar: string | null
          rey_id: string | null
          rezervasiya_id: string | null
          sebeb: string
          sikayetci_id: string
          status: string
          yaradilma_tarixi: string
        }
        Insert: {
          elan_id?: string | null
          hell_eden?: string | null
          hell_tarixi?: string | null
          id?: string
          mesaj_id?: string | null
          qerar?: string | null
          rey_id?: string | null
          rezervasiya_id?: string | null
          sebeb: string
          sikayetci_id: string
          status?: string
          yaradilma_tarixi?: string
        }
        Update: {
          elan_id?: string | null
          hell_eden?: string | null
          hell_tarixi?: string | null
          id?: string
          mesaj_id?: string | null
          qerar?: string | null
          rey_id?: string | null
          rezervasiya_id?: string | null
          sebeb?: string
          sikayetci_id?: string
          status?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
      sohbetler: {
        Row: {
          elan_id: string
          id: string
          qonaq_id: string
          yaradilma_tarixi: string
        }
        Insert: {
          elan_id: string
          id?: string
          qonaq_id: string
          yaradilma_tarixi?: string
        }
        Update: {
          elan_id?: string
          id?: string
          qonaq_id?: string
          yaradilma_tarixi?: string
        }
        Relationships: []
      }
    }
    Views: {
      rezervasiya_detallari: {
        Row: {
          cavab_muddeti: string | null
          cixis: string | null
          elan_basliq: string | null
          elan_id: string | null
          elan_slug: string | null
          gece: number | null
          gecelik_qiymet: number | null
          giris: string | null
          id: string | null
          komissiya: number | null
          legv_eden: string | null
          legv_sebebi: string | null
          mebleg: number | null
          odenis_muddeti: string | null
          odenis_statusu: string | null
          qaytarilan: number | null
          qonaq_id: string | null
          qonaq_sayi: number | null
          rey_yazilib: boolean | null
          sahib_id: string | null
          status: string | null
          yaradilma_tarixi: string | null
          qonaq_cavabi: string | null
          qonaq_sebebi: string | null
          kod_istifade_olunub: boolean | null
          menim_qiymetim_var: boolean | null
          qonaq_adi: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_statistika: { Args: never; Returns: Json }
      admindir: { Args: never; Returns: boolean }
      elan_sahibi: { Args: { _elan: string }; Returns: string }
      ev_sahibi_telefonu: { Args: { _elan: string }; Returns: string }
      rezervasiyalari_yenile: { Args: never; Returns: undefined }
      rezervasiyani_ode: { Args: { _rez: string }; Returns: undefined }
      sistemdir: { Args: never; Returns: boolean }
      qonaq_cavabi: { Args: { _rez: string; _netice: string; _sebeb?: string }; Returns: undefined }
      odenis_kodu_gonderildi: { Args: { _rez: string; _email_ile: boolean }; Returns: undefined }
      odenis_kodunu_tesdiqle: { Args: { _rez: string; _kod: string }; Returns: string }
      qarsi_terefi_qiymetlendir: { Args: { _rez: string; _ulduz: number; _serh?: string }; Returns: undefined }
      istifadeci_reytinqi: {
        Args: { _id: string }
        Returns: { reyting: number; say: number; yari_odenis: number }[]
      }
      sohbet_istirakcisi: { Args: { _s: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
