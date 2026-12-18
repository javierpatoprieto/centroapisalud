# Centro Apisalud: web en Astro

Migración de www.centroapisalud.com, que antes era WordPress con WooCommerce, a [Astro](https://astro.build). Se aloja en Vercel y cobra con Stripe Checkout.

## Cómo funciona

- **Todo es estático** salvo `/api/checkout/`, una función de Vercel que crea el pago en Stripe.
- **Contenido**: está en `src/content/`.
  - `pages/` guarda las páginas importadas de WordPress, en HTML ya saneado.
  - `posts/` guarda las entradas del blog.
  - `products/` tiene un JSON por producto, con nombre, precio, imágenes y descripción.
- **Imágenes**: están en `public/wp-content/uploads/`, con las mismas rutas que en WordPress, para no romper enlaces.
- **URLs**: son las mismas que en WordPress (`/producto/...`, `/categoria-producto/...`, `/salud/`...). Las páginas de WooCommerce que desaparecen redirigen en `astro.config.mjs`.
- **Carrito**: se guarda en el navegador (`src/lib/cart.ts`). Los precios **solo** los calcula el servidor, a partir de `src/content/products`.

## Editar precios y productos

Cada producto es un archivo `src/content/products/<slug>.json`. El campo `"price"` indica el precio:

```json
"price": 12.5
```

- El precio va en euros, con el IVA incluido.
- `null` muestra "Consultar precio" y no deja comprar el producto online.
- `"inStock": false` lo marca como agotado.

El envío (tarifas, envío gratis a partir de un importe, países) se configura en `src/site.config.ts`.

## Desarrollo

```bash
npm install
cp .env.example .env   # pon tu clave sk_test_ de Stripe
npm run dev
```

`npm run build` genera la web y `npm run check` revisa los tipos.

## Despliegue en Vercel

1. Importar el repositorio en Vercel. Detecta Astro solo.
2. En **Settings → Environment Variables**, añadir `STRIPE_SECRET_KEY`:
   - `sk_test_...` en Preview.
   - `sk_live_...` en Production, cuando se publique.
3. Cada push a `main` publica la web.

En Stripe conviene activar **Settings → Emails → Successful payments**, para que el cliente reciba su recibo y la tienda un aviso de cada pedido.

## Reimportar desde WordPress

`npm run import` vuelve a descargar páginas, entradas, productos e imágenes desde la web antigua, mientras siga en línea. **Sobrescribe** `src/content/`, así que no lo ejecutes después de haber editado contenido a mano.

El importador elimina el spam de casinos que estaba inyectado en el WordPress, que estaba hackeado.
