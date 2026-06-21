interface ProductInput {
  id: number | string;
  name?: string;
  title?: string;
  description: string;
  price: string;
  category: string;
  brand: string;
  stock: number;
  sku: string;
  images?: string[];
  image?: string;
  url?: string;
  link?: string;
}

interface ProductOutput {
  id: number | string;
  name: string;
  description: string;
  price: string;
  category: string;
  brand: string;
  stock: number;
  sku: string;
  images: string[];
  url: string | null;
}

export const ItemDTOs = (items: ProductInput[]): ProductOutput[] =>
  items.map((item) => ({
    id: item.id,
    name: item.name ?? item.title ?? "",
    description: item.description,
    price: item.price,
    category: item.category,
    brand: item.brand,
    stock: item.stock,
    sku: item.sku,
    images: Array.isArray(item.images)
      ? item.images
      : item.image
        ? [item.image]
        : [],
    url: item.url ?? item.link ?? null,
  }));
