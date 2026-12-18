import { getCollection, type CollectionEntry } from 'astro:content';
import categoriesData from '../data/categories.json';

export type Product = CollectionEntry<'products'>;
export type Category = (typeof categoriesData)[number];

export const categories: Category[] = categoriesData;

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

export const productUrl = (p: Product) => `/producto/${p.id}/`;

export async function getProducts() {
  const all = await getCollection('products');
  return all.sort((a, b) => a.data.name.localeCompare(b.data.name, 'es'));
}

/** Productos de una categoría, incluidas sus subcategorías. */
export function inCategory(products: Product[], slug: string) {
  const slugs = new Set([slug, ...categories.filter((c) => c.parent === slug).map((c) => c.slug)]);
  return products.filter((p) => p.data.categories.some((c) => slugs.has(c)));
}

export const isBuyable = (p: Product) => p.data.price !== null && p.data.inStock;
