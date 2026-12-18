// Crea una sesión de Stripe Checkout a partir del carrito.
// Los precios salen SIEMPRE del catálogo del servidor (src/content/products),
// nunca del navegador.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { STRIPE_SECRET_KEY } from 'astro:env/server';
import Stripe from 'stripe';
import { shop, site } from '../../site.config';

export const prerender = false;

const MAX_QTY = 20;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const POST: APIRoute = async ({ request, url }) => {
  if (!STRIPE_SECRET_KEY) {
    console.error('Falta STRIPE_SECRET_KEY en las variables de entorno');
    return json({ error: 'El pago online no está disponible en este momento. Contacta con nosotros para hacer tu pedido.' }, 503);
  }
  let items: { id: string; qty: number }[];
  try {
    const body = await request.json();
    items = Array.isArray(body?.items) ? body.items : [];
  } catch {
    return json({ error: 'Petición no válida' }, 400);
  }
  if (items.length === 0 || items.length > 50) return json({ error: 'El carrito está vacío' }, 400);

  const products = new Map((await getCollection('products')).map((p) => [p.id, p]));
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  let subtotal = 0;

  for (const { id, qty } of items) {
    const product = products.get(String(id));
    const quantity = Math.floor(Number(qty));
    if (!product || !Number.isFinite(quantity) || quantity < 1 || quantity > MAX_QTY) {
      return json({ error: 'Hay un producto no válido en el carrito' }, 400);
    }
    const { name, price, inStock, images } = product.data;
    if (price === null || !inStock) {
      return json({ error: `«${name}» no se puede comprar online` }, 400);
    }
    const unitAmount = Math.round(price * 100);
    subtotal += unitAmount * quantity;
    lineItems.push({
      quantity,
      price_data: {
        currency: shop.currency,
        unit_amount: unitAmount,
        product_data: {
          name,
          images: images.slice(0, 1).map((i) => new URL(i.src, site.url).href),
          metadata: { product_id: product.id },
        },
      },
    });
  }

  const freeShipping = shop.freeShippingFrom !== null && subtotal >= shop.freeShippingFrom * 100;
  const shippingOptions: Stripe.Checkout.SessionCreateParams.ShippingOption[] = shop.shippingRates.map((r) => ({
    shipping_rate_data: {
      type: 'fixed_amount',
      display_name: r.name,
      fixed_amount: { amount: freeShipping ? 0 : Math.round(r.amount * 100), currency: shop.currency },
      delivery_estimate: {
        minimum: { unit: 'business_day', value: r.minDays },
        maximum: { unit: 'business_day', value: r.maxDays },
      },
    },
  }));

  const stripe = new Stripe(STRIPE_SECRET_KEY);
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'es',
      line_items: lineItems,
      shipping_address_collection: { allowed_countries: [...shop.shippingCountries] },
      shipping_options: shippingOptions,
      phone_number_collection: { enabled: true },
      billing_address_collection: 'auto',
      success_url: `${url.origin}/pedido-completado/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${url.origin}/carrito/`,
    });
    return json({ url: session.url });
  } catch (err) {
    console.error('Stripe checkout error', err);
    return json({ error: 'No se ha podido iniciar el pago. Inténtalo de nuevo.' }, 502);
  }
};
