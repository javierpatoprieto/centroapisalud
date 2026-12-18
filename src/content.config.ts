import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    route: z.string(),
    hero: z.string().optional(),
    seoTitle: z.string().optional(),
    description: z.string().optional(),
    wpId: z.number().optional(),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    route: z.string(),
    date: z.coerce.date(),
    image: z.string().optional(),
    excerpt: z.string().optional(),
    seoTitle: z.string().optional(),
    description: z.string().optional(),
    wpId: z.number().optional(),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/products' }),
  schema: z.object({
    name: z.string(),
    sku: z.string().optional(),
    /** Euros, IVA incluido. null = sin precio: se muestra "Consultar precio" y no se puede comprar online. */
    price: z.number().positive().nullable(),
    regularPrice: z.number().positive().optional(),
    inStock: z.boolean().default(true),
    categories: z.array(z.string()),
    images: z.array(z.object({ src: z.string(), alt: z.string() })),
    shortDescription: z.string().default(''),
    description: z.string().default(''),
    wpId: z.number().optional(),
  }),
});

export const collections = { pages, posts, products };
