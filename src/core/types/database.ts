export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRole = "OWNER" | "ADMIN" | "EDITOR";
export type AdminSessionFlow = "admin" | "recovery";
export type PublicationStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ProductAvailability =
  | "AVAILABLE"
  | "OUT_OF_STOCK"
  | "ON_REQUEST"
  | "COMING_SOON";

type TableDefinition<Row, RequiredInsertKeys extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, RequiredInsertKeys> & Partial<Omit<Row, RequiredInsertKeys>>;
  Update: Partial<Row>;
  Relationships: [];
};

type MediaAssetRow = {
  id: string;
  storage_bucket: string;
  storage_path: string;
  original_name: string;
  mime_type: string;
  byte_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  visibility: "PUBLIC" | "PRIVATE";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ProductRow = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  reference: string | null;
  short_description: string;
  description: string;
  price_amount: number | null;
  old_price_amount: number | null;
  pricing_type: "FIXED" | "ON_REQUEST";
  currency: string;
  sale_unit: string;
  minimum_quantity: number;
  stock_quantity: number | null;
  low_stock_threshold: number | null;
  availability: ProductAvailability;
  publication_status: PublicationStatus;
  is_featured: boolean;
  display_order: number;
  seo_title: string | null;
  seo_description: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type ProductImageRow = {
  id: string;
  product_id: string;
  media_asset_id: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
  created_at: string;
};

type ProductAttributeRow = {
  id: string;
  product_id: string;
  attribute_key: string;
  attribute_value: string;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type SiteSettingRow = {
  setting_key: string;
  value_text: string;
  description: string;
  updated_by: string | null;
  updated_at: string;
};

type SitePageRow = {
  id: string;
  page_key: string;
  title: string;
  meta_description: string;
  publication_status: PublicationStatus;
  is_indexable: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type SiteSectionRow = {
  id: string;
  page_id: string;
  section_key: string;
  eyebrow: string;
  heading: string;
  body: string;
  image_asset_id: string | null;
  image_alt_text: string;
  call_to_action_label: string;
  call_to_action_url: string;
  display_order: number;
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
};

type GalleryItemRow = {
  id: string;
  media_asset_id: string;
  title: string;
  caption: string;
  alt_text: string;
  display_order: number;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type FaqItemRow = {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type QuoteRequestRow = {
  id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  product_id: string | null;
  product_name_snapshot: string;
  product_reference_snapshot: string | null;
  sale_unit_snapshot: string;
  price_amount_snapshot: number | null;
  requested_quantity: number;
  customer_type: "INDIVIDUAL" | "PROFESSIONAL" | "RESELLER" | "OTHER";
  location: string;
  additional_information: string;
  status: "NEW" | "IN_PROGRESS" | "CLOSED" | "SPAM";
  consent: boolean;
  created_at: string;
  updated_at: string;
};

type ContactMessageRow = {
  id: string;
  customer_name: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  consent: boolean;
  status: "NEW" | "READ" | "ARCHIVED" | "SPAM";
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

type AuditLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
};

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
      media_assets: TableDefinition<
        MediaAssetRow,
        "storage_bucket" | "storage_path" | "original_name" | "mime_type" | "byte_size"
      >;
      categories: TableDefinition<CategoryRow, "name" | "slug">;
      products: TableDefinition<ProductRow, "category_id" | "name" | "slug">;
      product_images: TableDefinition<ProductImageRow, "product_id" | "media_asset_id">;
      product_attributes: TableDefinition<
        ProductAttributeRow,
        "product_id" | "attribute_key" | "attribute_value"
      >;
      site_settings: TableDefinition<SiteSettingRow, "setting_key">;
      site_pages: TableDefinition<SitePageRow, "page_key" | "title">;
      site_sections: TableDefinition<SiteSectionRow, "page_id" | "section_key">;
      gallery_items: TableDefinition<GalleryItemRow, "media_asset_id">;
      faq_items: TableDefinition<FaqItemRow, "question" | "answer">;
      quote_requests: TableDefinition<
        QuoteRequestRow,
        | "customer_name"
        | "phone"
        | "product_name_snapshot"
        | "sale_unit_snapshot"
        | "requested_quantity"
        | "customer_type"
      >;
      contact_messages: TableDefinition<
        ContactMessageRow,
        "customer_name" | "phone" | "subject" | "message"
      >;
      audit_logs: TableDefinition<AuditLogRow, "action" | "entity_type">;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type AdminSessionRow = Database["public"]["Tables"]["admin_sessions"]["Row"];
