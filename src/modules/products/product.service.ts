import {
  productRepository,
  type NewProductRecord,
  type ProductUpdateRecord,
} from "./product.repository.js";
import type { ProductCreateInput } from "./product.schemas.js";
import type { ProductCatalog } from "./product.types.js";

export class ProductImageValidationError extends Error {
  constructor() {
    super(
      "La photo doit être une image JPEG, PNG ou WebP valide, de 5 Mo maximum.",
    );
    this.name = "ProductImageValidationError";
  }
}

function identifyImage(
  buffer: Buffer,
): { mimeType: string; extension: string } | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return { mimeType: "image/png", extension: "png" };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mimeType: "image/webp", extension: "webp" };
  }
  return null;
}

function validateImage(file: Express.Multer.File, altText: string): NewProductRecord["image"] {
  const imageType = identifyImage(file.buffer);
  if (!imageType || imageType.mimeType !== file.mimetype || file.size > 5 * 1024 * 1024) {
    throw new ProductImageValidationError();
  }
  return {
    buffer: file.buffer,
    mimeType: imageType.mimeType,
    extension: imageType.extension,
    originalName: file.originalname,
    altText,
  };
}

export const productService = {
  getPublicCatalog(): Promise<ProductCatalog> {
    return productRepository.getPublicCatalog();
  },

  getAdminCatalog(): Promise<ProductCatalog> {
    return productRepository.getAdminCatalog();
  },

  async create(
    input: ProductCreateInput,
    file: Express.Multer.File | undefined,
    createdBy: string,
  ): Promise<void> {
    if (!file) throw new ProductImageValidationError();
    const imageType = identifyImage(file.buffer);
    if (
      !imageType ||
      imageType.mimeType !== file.mimetype ||
      file.size > 5 * 1024 * 1024
    ) {
      throw new ProductImageValidationError();
    }

    const record: NewProductRecord = {
      categoryId: input.category_id,
      name: input.name,
      description: input.description,
      priceAmount: input.price_amount,
      unit: input.sale_unit,
      createdBy,
      image: {
        buffer: file.buffer,
        mimeType: imageType.mimeType,
        extension: imageType.extension,
        originalName: file.originalname,
        altText: input.name,
      },
    };
    await productRepository.create(record);
  },

  update(
    productId: string,
    input: ProductCreateInput,
    file: Express.Multer.File | undefined,
    updatedBy: string,
  ): Promise<boolean> {
    const record: ProductUpdateRecord = {
      productId,
      categoryId: input.category_id,
      name: input.name,
      description: input.description,
      priceAmount: input.price_amount,
      unit: input.sale_unit,
      updatedBy,
      ...(file ? { image: validateImage(file, input.name) } : {}),
    };
    return productRepository.update(record);
  },

  delete(productId: string): Promise<boolean> {
    return productRepository.delete(productId);
  },
};
