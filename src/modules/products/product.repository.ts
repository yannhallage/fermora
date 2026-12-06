import { randomUUID } from "node:crypto";
import { env } from "../../config/env.js";
import { createSupabasePrivilegedClient } from "../../config/supabase.js";
import type { ProductAvailability, PublicationStatus } from "../../core/types/database.js";
import { formatXof, type ProductCatalog, type ProductCatalogItem, type ProductCategory } from "./product.types.js";

const productColumns =
  "id, category_id, name, slug, short_description, description, price_amount, pricing_type, sale_unit, availability, publication_status, display_order";

export class ProductStoreError extends Error {
  constructor(operation: string) {
    super(`La base de données n’a pas pu ${operation} le catalogue des produits.`);
    this.name = "ProductStoreError";
  }
}

export class ProductCategoryUnavailableError extends Error {
  constructor() {
    super("La catégorie sélectionnée n’est plus disponible.");
    this.name = "ProductCategoryUnavailableError";
  }
}

export type NewProductRecord = {
  categoryId: string;
  name: string;
  description: string;
  priceAmount: number;
  unit: string;
  createdBy: string;
  image: {
    buffer: Buffer;
    mimeType: string;
    extension: string;
    originalName: string;
    altText: string;
  };
};

export type ProductUpdateRecord = {
  productId: string;
  categoryId: string;
  name: string;
  description: string;
  priceAmount: number;
  unit: string;
  updatedBy: string;
  image?: NewProductRecord["image"];
};

type ProductRow = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price_amount: number | null;
  pricing_type: "FIXED" | "ON_REQUEST";
  sale_unit: string;
  availability: ProductAvailability;
  publication_status: PublicationStatus;
  display_order: number;
};

function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "produit";
}

function toPublicUrl(bucket: string, path: string): string {
  return createSupabasePrivilegedClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function loadCatalog(publicOnly: boolean): Promise<ProductCatalog> {
  const supabase = createSupabasePrivilegedClient();
  const categoriesQuery = supabase
    .from("categories")
    .select("id, name, slug, is_active, display_order")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });
  const productsQuery = publicOnly
    ? supabase
        .from("products")
        .select(productColumns)
        .eq("publication_status", "PUBLISHED")
        .eq("pricing_type", "FIXED")
        .not("price_amount", "is", null)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true })
    : supabase
        .from("products")
        .select(productColumns)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });

  const [categoriesResult, productsResult] = await Promise.all([categoriesQuery, productsQuery]);
  if (categoriesResult.error) {
    console.error("Chargement des catégories impossible", categoriesResult.error);
    throw new ProductStoreError("charger");
  }
  if (productsResult.error) {
    console.error("Chargement des produits impossible", productsResult.error);
    throw new ProductStoreError("charger");
  }

  const categoryRows = (categoriesResult.data ?? []).filter((category) => !publicOnly || category.is_active);
  const categoryMap = new Map<string, ProductCategory>(
    categoryRows.map((category) => [category.id, { id: category.id, name: category.name, slug: category.slug }]),
  );
  const rows = (productsResult.data ?? []) as ProductRow[];
  const visibleRows = rows.filter((product) => categoryMap.has(product.category_id));
  const productIds = visibleRows.map((product) => product.id);

  let imageRows: Array<{
    product_id: string;
    media_asset_id: string;
    alt_text: string;
    display_order: number;
    is_primary: boolean;
  }> = [];
  if (productIds.length > 0) {
    const { data, error } = await supabase
      .from("product_images")
      .select("product_id, media_asset_id, alt_text, display_order, is_primary")
      .in("product_id", productIds)
      .order("is_primary", { ascending: false })
      .order("display_order", { ascending: true });
    if (error) {
      console.error("Chargement des images produits impossible", error);
      throw new ProductStoreError("charger");
    }
    imageRows = data ?? [];
  }

  const assetIds = [...new Set(imageRows.map((image) => image.media_asset_id))];
  const assetUrls = new Map<string, string>();
  if (assetIds.length > 0) {
    const { data, error } = await supabase
      .from("media_assets")
      .select("id, storage_bucket, storage_path")
      .in("id", assetIds);
    if (error) {
      console.error("Chargement des fichiers produits impossible", error);
      throw new ProductStoreError("charger");
    }
    for (const asset of data ?? []) {
      assetUrls.set(asset.id, toPublicUrl(asset.storage_bucket, asset.storage_path));
    }
  }

  const imageByProduct = new Map<string, (typeof imageRows)[number]>();
  for (const image of imageRows) {
    if (!imageByProduct.has(image.product_id)) imageByProduct.set(image.product_id, image);
  }

  const products: ProductCatalogItem[] = visibleRows.flatMap((product) => {
    const category = categoryMap.get(product.category_id);
    if (!category) return [];
    const image = imageByProduct.get(product.id);
    return [{
      id: product.id,
      categoryId: product.category_id,
      name: product.name,
      slug: product.slug,
      category,
      priceAmount: product.price_amount,
      priceLabel: product.price_amount === null ? null : formatXof(product.price_amount),
      unit: product.sale_unit,
      description: product.short_description || product.description,
      image: image ? assetUrls.get(image.media_asset_id) ?? null : null,
      imageAlt: image?.alt_text || product.name,
      availability: product.availability,
      publicationStatus: product.publication_status,
    }];
  });

  return {
    categories: categoryRows
      .filter((category) => category.is_active)
      .map(({ id, name, slug }) => ({ id, name, slug })),
    products,
  };
}

function safeOriginalName(name: string): string {
  const baseName = name
    .split(/[\\/]/)
    .pop()
    ?.split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("")
    .trim();
  return (baseName || "image-produit").slice(0, 255);
}

async function cleanupUnreferencedMedia(
  supabase: ReturnType<typeof createSupabasePrivilegedClient>,
  mediaAssetId: string,
): Promise<void> {
  const [productUse, galleryUse, sectionUse] = await Promise.all([
    supabase.from("product_images").select("id").eq("media_asset_id", mediaAssetId).limit(1),
    supabase.from("gallery_items").select("id").eq("media_asset_id", mediaAssetId).limit(1),
    supabase.from("site_sections").select("id").eq("image_asset_id", mediaAssetId).limit(1),
  ]);
  if (productUse.error || galleryUse.error || sectionUse.error) {
    console.error("Vérification des références média impossible", productUse.error ?? galleryUse.error ?? sectionUse.error);
    return;
  }
  if ((productUse.data?.length ?? 0) > 0 || (galleryUse.data?.length ?? 0) > 0 || (sectionUse.data?.length ?? 0) > 0) {
    return;
  }

  const { data: asset, error: assetError } = await supabase
    .from("media_assets")
    .select("id, storage_bucket, storage_path")
    .eq("id", mediaAssetId)
    .maybeSingle();
  if (assetError || !asset) {
    if (assetError) console.error("Lecture du média à supprimer impossible", assetError);
    return;
  }

  const { error: storageError } = await supabase.storage.from(asset.storage_bucket).remove([asset.storage_path]);
  if (storageError) {
    console.error("Suppression du fichier Supabase Storage impossible", storageError);
    return;
  }
  const { error: deleteError } = await supabase.from("media_assets").delete().eq("id", mediaAssetId);
  if (deleteError) console.error("Suppression des métadonnées du média impossible", deleteError);
}

export const productRepository = {
  getPublicCatalog(): Promise<ProductCatalog> {
    return loadCatalog(true);
  },

  getAdminCatalog(): Promise<ProductCatalog> {
    return loadCatalog(false);
  },

  async create(input: NewProductRecord): Promise<void> {
    const supabase = createSupabasePrivilegedClient();
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("id", input.categoryId)
      .eq("is_active", true)
      .maybeSingle();
    if (categoryError) {
      console.error("Vérification de la catégorie impossible", categoryError);
      throw new ProductStoreError("créer");
    }
    if (!category) throw new ProductCategoryUnavailableError();

    const objectPath = `products/${randomUUID()}.${input.image.extension}`;
    let uploaded = false;
    let mediaAssetId: string | undefined;
    let productId: string | undefined;

    try {
      const { error: uploadError } = await supabase.storage
        .from(env.SUPABASE_STORAGE_BUCKET)
        .upload(objectPath, input.image.buffer, {
          cacheControl: "3600",
          contentType: input.image.mimeType,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      uploaded = true;

      const { data: mediaAsset, error: mediaError } = await supabase
        .from("media_assets")
        .insert({
          storage_bucket: env.SUPABASE_STORAGE_BUCKET,
          storage_path: objectPath,
          original_name: safeOriginalName(input.image.originalName),
          mime_type: input.image.mimeType,
          byte_size: input.image.buffer.byteLength,
          alt_text: input.image.altText,
          visibility: "PUBLIC",
          created_by: input.createdBy,
        })
        .select("id")
        .single();
      if (mediaError || !mediaAsset) throw mediaError ?? new Error("Métadonnées image absentes");
      mediaAssetId = mediaAsset.id;

      const slug = `${slugify(input.name)}-${randomUUID().slice(0, 8)}`;
      const { data: product, error: productError } = await supabase
        .from("products")
        .insert({
          category_id: input.categoryId,
          name: input.name,
          slug,
          short_description: input.description,
          description: input.description,
          price_amount: input.priceAmount,
          pricing_type: "FIXED",
          currency: "XOF",
          sale_unit: input.unit,
          availability: "ON_REQUEST",
          publication_status: "DRAFT",
          published_at: null,
          created_by: input.createdBy,
        })
        .select("id")
        .single();
      if (productError || !product) throw productError ?? new Error("Produit absent");
      productId = product.id;

      const { error: imageLinkError } = await supabase.from("product_images").insert({
        product_id: product.id,
        media_asset_id: mediaAsset.id,
        alt_text: input.image.altText,
        is_primary: true,
        display_order: 0,
      });
      if (imageLinkError) throw imageLinkError;

      const { error: publishError } = await supabase
        .from("products")
        .update({ publication_status: "PUBLISHED", published_at: new Date().toISOString() })
        .eq("id", product.id);
      if (publishError) throw publishError;
    } catch (error) {
      if (productId) {
        try {
          const { error: cleanupProductError } = await supabase.from("products").delete().eq("id", productId);
          if (cleanupProductError) console.error("Annulation du produit partiel impossible", cleanupProductError);
        } catch (cleanupProductError) {
          console.error("Annulation du produit partiel impossible", cleanupProductError);
        }
      }
      if (mediaAssetId) {
        try {
          const { error: cleanupMediaError } = await supabase.from("media_assets").delete().eq("id", mediaAssetId);
          if (cleanupMediaError) console.error("Annulation des métadonnées image impossible", cleanupMediaError);
        } catch (cleanupMediaError) {
          console.error("Annulation des métadonnées image impossible", cleanupMediaError);
        }
      }
      if (uploaded) {
        try {
          const { error: cleanupStorageError } = await supabase.storage
            .from(env.SUPABASE_STORAGE_BUCKET)
            .remove([objectPath]);
          if (cleanupStorageError) console.error("Annulation du fichier Storage impossible", cleanupStorageError);
        } catch (cleanupStorageError) {
          console.error("Annulation du fichier Storage impossible", cleanupStorageError);
        }
      }
      console.error("Création du produit impossible", error);
      throw new ProductStoreError("créer");
    }
  },

  async update(input: ProductUpdateRecord): Promise<boolean> {
    const supabase = createSupabasePrivilegedClient();
    const { data: category, error: categoryError } = await supabase
      .from("categories")
      .select("id")
      .eq("id", input.categoryId)
      .eq("is_active", true)
      .maybeSingle();
    if (categoryError) {
      console.error("Vérification de la catégorie impossible", categoryError);
      throw new ProductStoreError("modifier");
    }
    if (!category) throw new ProductCategoryUnavailableError();

    const { data: updated, error: updateError } = await supabase
      .from("products")
      .update({
        category_id: input.categoryId,
        name: input.name,
        short_description: input.description,
        description: input.description,
        price_amount: input.priceAmount,
        pricing_type: "FIXED",
        sale_unit: input.unit,
      })
      .eq("id", input.productId)
      .select("id")
      .maybeSingle();
    if (updateError) {
      console.error("Modification du produit impossible", updateError);
      throw new ProductStoreError("modifier");
    }
    if (!updated) return false;
    if (!input.image) return true;

    const { data: oldImages, error: oldImagesError } = await supabase
      .from("product_images")
      .select("id, media_asset_id")
      .eq("product_id", input.productId);
    if (oldImagesError) {
      console.error("Lecture des images du produit impossible", oldImagesError);
      throw new ProductStoreError("modifier");
    }

    const objectPath = `products/${randomUUID()}.${input.image.extension}`;
    let uploaded = false;
    let mediaAssetId: string | undefined;
    try {
      const { error: uploadError } = await supabase.storage
        .from(env.SUPABASE_STORAGE_BUCKET)
        .upload(objectPath, input.image.buffer, {
          cacheControl: "3600",
          contentType: input.image.mimeType,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      uploaded = true;

      const { data: mediaAsset, error: mediaError } = await supabase
        .from("media_assets")
        .insert({
          storage_bucket: env.SUPABASE_STORAGE_BUCKET,
          storage_path: objectPath,
          original_name: safeOriginalName(input.image.originalName),
          mime_type: input.image.mimeType,
          byte_size: input.image.buffer.byteLength,
          alt_text: input.image.altText,
          visibility: "PUBLIC",
          created_by: input.updatedBy,
        })
        .select("id")
        .single();
      if (mediaError || !mediaAsset) throw mediaError ?? new Error("Métadonnées image absentes");
      mediaAssetId = mediaAsset.id;

      const oldIds = (oldImages ?? []).map((image) => image.id);
      if (oldIds.length > 0) {
        const { error: unlinkError } = await supabase.from("product_images").delete().in("id", oldIds);
        if (unlinkError) throw unlinkError;
      }
      const { error: linkError } = await supabase.from("product_images").insert({
        product_id: input.productId,
        media_asset_id: mediaAsset.id,
        alt_text: input.image.altText,
        is_primary: true,
        display_order: 0,
      });
      if (linkError) throw linkError;
    } catch (error) {
      if (mediaAssetId) {
        const { error: cleanupError } = await supabase.from("media_assets").delete().eq("id", mediaAssetId);
        if (cleanupError) console.error("Annulation des métadonnées image impossible", cleanupError);
      }
      if (uploaded) {
        const { error: cleanupError } = await supabase.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([objectPath]);
        if (cleanupError) console.error("Annulation du fichier Storage impossible", cleanupError);
      }
      console.error("Remplacement de l’image impossible", error);
      throw new ProductStoreError("modifier");
    }

    for (const oldMediaId of new Set((oldImages ?? []).map((image) => image.media_asset_id))) {
      try {
        await cleanupUnreferencedMedia(supabase, oldMediaId);
      } catch (cleanupError) {
        console.error("Nettoyage de l’ancienne image impossible", cleanupError);
      }
    }
    return true;
  },

  async delete(productId: string): Promise<boolean> {
    const supabase = createSupabasePrivilegedClient();
    const { data: images, error: imagesError } = await supabase
      .from("product_images")
      .select("media_asset_id")
      .eq("product_id", productId);
    if (imagesError) {
      console.error("Lecture des images avant suppression impossible", imagesError);
      throw new ProductStoreError("supprimer");
    }

    const { data: deleted, error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", productId)
      .select("id")
      .maybeSingle();
    if (deleteError) {
      console.error("Suppression du produit impossible", deleteError);
      throw new ProductStoreError("supprimer");
    }
    if (!deleted) return false;

    for (const mediaAssetId of new Set((images ?? []).map((image) => image.media_asset_id))) {
      try {
        await cleanupUnreferencedMedia(supabase, mediaAssetId);
      } catch (cleanupError) {
        console.error("Nettoyage d’une image produit impossible", cleanupError);
      }
    }
    return true;
  },
};
