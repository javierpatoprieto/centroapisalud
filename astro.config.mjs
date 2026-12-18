// @ts-check
import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.centroapisalud.com',
  trailingSlash: 'always',
  // Todo es estático salvo los endpoints de /api (pago con Stripe).
  adapter: vercel(),
  integrations: [sitemap({ filter: (page) => !/\/(carrito|pedido-completado)\//.test(page) })],
  env: {
    schema: {
      // Claves de Stripe: se configuran en Vercel (Settings → Environment Variables), nunca en el código.
      STRIPE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  redirects: {
    // Páginas de WooCommerce que ya no existen
    '/finalizar-compra/': '/carrito/',
    '/mi-cuenta/': '/tienda/',
    '/stripe-checkout-result/': '/tienda/',
    '/contacto/': '/contact/',
  },
});
