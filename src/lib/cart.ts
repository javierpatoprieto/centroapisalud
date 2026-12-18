// Carrito en el navegador (localStorage). Solo guarda id y cantidad:
// los precios los pone siempre el servidor al crear el pago en Stripe.
export type CartLine = { id: string; qty: number };

const KEY = 'apisalud-cart';
const MAX_QTY = 20;

export function getCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((l) => typeof l?.id === 'string' && l.qty > 0) : [];
  } catch {
    return [];
  }
}

function save(cart: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent('cart:change'));
}

export function addToCart(id: string, qty = 1) {
  const cart = getCart();
  const line = cart.find((l) => l.id === id);
  if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
  else cart.push({ id, qty: Math.min(MAX_QTY, qty) });
  save(cart);
}

export function setQty(id: string, qty: number) {
  const cart = getCart()
    .map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, Math.max(0, qty)) } : l))
    .filter((l) => l.qty > 0);
  save(cart);
}

export function clearCart() {
  save([]);
}

export const cartCount = () => getCart().reduce((n, l) => n + l.qty, 0);
