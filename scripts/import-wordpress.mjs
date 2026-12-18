// Importa el contenido del WordPress antiguo a colecciones de Astro.
// Uso: node scripts/import-wordpress.mjs
// Lee solo la API pública y las páginas públicas. Quita el spam inyectado
// (enlaces a casinos) y descarga las imágenes a public/wp-content/uploads,
// manteniendo las mismas rutas que en WordPress.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import sanitizeHtml from 'sanitize-html';

const SITE = 'https://www.centroapisalud.com';
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = (...p) => path.join(ROOT, ...p);

// Páginas que se rehacen a mano o que desaparecen (WooCommerce, cuenta, etc.)
const SKIP_PAGES = new Set([
  'home', 'tienda', 'carrito', 'finalizar-compra', 'mi-cuenta', 'stripe-checkout-result', 'blog', 'contact',
]);

const SPAM_WORDS =
  /casino|apuesta|tragaperras|\bslots?\b|jugador|bonificaci|tiradas|\bfichas\b|\bbet[a-z]*\b|gambl|azar|ruleta|p[óo]ker|wager/i;
const TRUSTED_LINK = /centroapisalud\.com|apiterapiasantander\.com|boe\.es|youtube\.com|youtu\.be|facebook\.com|mozilla\.org|apple\.com|microsoft\.com|google\.com|admiracosmetics\.com/i;

const images = new Set();

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}
async function getAll(endpoint) {
  const items = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${SITE}/wp-json/${endpoint}${endpoint.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    if (!res.ok) break;
    const batch = await res.json();
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

const decode = (s = '') => cheerio.load(`<p>${s}</p>`)('p').text().trim();

function localUrl(url) {
  if (!url) return url;
  const u = new URL(url, SITE);
  if (!/centroapisalud\.com$/.test(u.hostname)) return url;
  if (u.pathname.startsWith('/wp-content/uploads/')) {
    images.add(u.pathname);
    return u.pathname;
  }
  return u.pathname + u.hash;
}

/** Quita el spam inyectado. Devuelve el HTML limpio. */
function removeSpam($) {
  $('[style*="-5000px"], [data-sheets-root]').remove();
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    if (/^https?:/.test(href) && !TRUSTED_LINK.test(href)) {
      // El enlace a un dominio desconocido se lleva consigo su párrafo.
      const block = $(a).closest('p, li, div');
      (block.length ? block : $(a)).remove();
    }
  });
  $('p, li, h1, h2, h3, h4, h5, h6').each((_, el) => {
    if (SPAM_WORDS.test($(el).text())) $(el).remove();
  });
}

function clean(html) {
  const $ = cheerio.load(html, null, false);
  removeSpam($);
  // Vídeos de YouTube con carga diferida (Ultimate VC) -> iframe normal
  $('.ultv-video__play[data-src]').each((_, el) => {
    const id = ($(el).attr('data-src').match(/embed\/([\w-]+)/) || [])[1];
    $(el).closest('.ult-video').replaceWith(id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}" allowfullscreen></iframe>` : '');
  });
  // Números decorativos de los bloques ("1", "2"...)
  $('h1, h2, h3, h4').each((_, h) => {
    if (/^\s*\d+\s*$/.test($(h).text())) $(h).remove();
  });
  // Anclas del menú (p. ej. /salud/#osteopatia): pasar el id del bloque a su primer título
  $('[id]').each((_, el) => {
    const id = $(el).attr('id');
    if (!/^[A-Za-z][a-z-]+$/.test(id) || /^(content|main)$/.test(id)) return;
    const h = $(el).is('h2, h3, h4') ? $(el) : $(el).find('h1, h2, h3, h4').first();
    if (h.length && !h.attr('data-anchor')) h.attr('data-anchor', id);
  });
  // Imágenes con lazy-load
  $('img').each((_, img) => {
    const $img = $(img);
    const src = $img.attr('data-src') || $img.attr('data-lazy-src') || $img.attr('src');
    $img.attr('src', src);
  });
  let out = sanitizeHtml($.html(), {
    allowedTags: [
      'h2', 'h3', 'h4', 'h5', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 'a', 'img', 'figure',
      'figcaption', 'blockquote', 'br', 'hr', 'iframe', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    allowedAttributes: {
      a: ['href'], img: ['src', 'alt'], iframe: ['src', 'allowfullscreen'],
      h2: ['data-anchor'], h3: ['data-anchor'], h4: ['data-anchor'],
    },
    allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'www.facebook.com'],
    transformTags: { h1: 'h2', b: 'strong', i: 'em' },
    exclusiveFilter: (f) => ['p', 'li', 'strong', 'em', 'h2', 'h3', 'h4', 'h5'].includes(f.tag) && !f.text.trim() && !f.mediaChildren?.length,
  });
  out = out.replace(/\[\/?[a-z_]+[^\]]*\]/gi, ''); // shortcodes sueltos
  const $2 = cheerio.load(out, null, false);
  $2('a[href]').each((_, a) => $2(a).attr('href', localUrl($2(a).attr('href'))));
  $2('img[src]').each((_, img) => {
    const src = $2(img).attr('src').replace(/\?.*$/, '');
    $2(img).attr('src', localUrl(src));
    $2(img).attr('loading', 'lazy');
  });
  $2('[data-anchor]').each((_, h) => {
    $2(h).attr('id', $2(h).attr('data-anchor')).removeAttr('data-anchor');
  });
  return $2
    .html()
    .replace(/(\s*<br\s*\/?>\s*){2,}/g, '<br>')
    .replace(/^[ \t]+/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function frontmatter(obj) {
  return (
    '---\n' +
    Object.entries(obj)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
      .join('\n') +
    '\n---\n\n'
  );
}

const LOREM = /lorem ipsum|ut egestas|vivamus|curabitur|consectetur/i;

function seo(item, bodyHtml = '') {
  const y = item.yoast_head_json || {};
  let desc = decode(y.description || y.og_description || '')
    .replace(/\[\/?[a-z_]+[^\]]*\]?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!desc || desc.length < 40 || SPAM_WORDS.test(desc) || LOREM.test(desc)) {
    // Sin descripción válida: primer párrafo del contenido
    const text = cheerio.load(bodyHtml)('p').first().text().replace(/\s+/g, ' ').trim();
    desc = text && !LOREM.test(text) ? text : '';
  }
  if (desc.length > 160) desc = desc.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  return {
    seoTitle: y.title && !SPAM_WORDS.test(y.title) ? decode(y.title) : undefined,
    description: desc || undefined,
  };
}

async function importPages() {
  const pages = await getAll('wp/v2/pages?_fields=id,slug,link,title,yoast_head_json,parent');
  await fs.mkdir(OUT('src/content/pages'), { recursive: true });
  const index = [];
  for (const p of pages) {
    if (SKIP_PAGES.has(p.slug)) continue;
    const html = await (await fetch(p.link)).text();
    const $ = cheerio.load(html);
    const hero = (html.match(/background-image:\s*url\('([^']+)'\)/) || [])[1];
    const body = clean($('#content').html() || '');
    const route = new URL(p.link).pathname;
    const fm = {
      title: decode(p.title.rendered),
      route,
      hero: hero ? localUrl(hero.replace(/\?.*$/, '')) : undefined,
      wpId: p.id,
      ...seo(p, body),
    };
    await fs.writeFile(OUT('src/content/pages', `${p.slug}.md`), frontmatter(fm) + body + '\n');
    index.push(route);
    console.log('página', route);
  }
  return index;
}

async function importPosts() {
  const posts = await getAll('wp/v2/posts?_embed=wp:featuredmedia');
  await fs.mkdir(OUT('src/content/posts'), { recursive: true });
  for (const p of posts) {
    const body = clean(p.content.rendered);
    const media = p._embedded?.['wp:featuredmedia']?.[0]?.source_url;
    const fm = {
      title: decode(p.title.rendered),
      route: new URL(p.link).pathname,
      date: p.date,
      image: media ? localUrl(media) : undefined,
      excerpt: decode(p.excerpt?.rendered).slice(0, 300) || undefined,
      wpId: p.id,
      ...seo(p, body),
    };
    await fs.writeFile(OUT('src/content/posts', `${p.slug}.md`), frontmatter(fm) + body + '\n');
    console.log('entrada', fm.route);
  }
}

async function importShop() {
  const cats = await getJSON(`${SITE}/wp-json/wc/store/v1/products/categories`);
  const bySlugId = Object.fromEntries(cats.map((c) => [c.id, c]));
  const categories = cats.map((c) => ({
    slug: c.slug,
    name: decode(c.name),
    parent: c.parent ? bySlugId[c.parent]?.slug : null,
    description: c.description ? clean(c.description) : '',
    route: new URL(c.permalink).pathname,
  }));
  await fs.mkdir(OUT('src/data'), { recursive: true });
  await fs.writeFile(OUT('src/data/categories.json'), JSON.stringify(categories, null, 2) + '\n');

  const products = await getAll('wc/store/v1/products?');
  await fs.mkdir(OUT('src/content/products'), { recursive: true });
  for (const p of products) {
    const minor = p.prices.currency_minor_unit;
    const price = Number(p.prices.price) / 10 ** minor;
    const regular = Number(p.prices.regular_price) / 10 ** minor;
    const data = {
      name: decode(p.name),
      sku: p.sku || undefined,
      // Precio en euros, IVA incluido. null = "Consultar precio" (no se puede comprar online).
      price: price > 0 ? price : null,
      regularPrice: regular > price ? regular : undefined,
      inStock: p.is_in_stock,
      categories: p.categories.map((c) => c.slug),
      images: p.images.map((i) => ({ src: localUrl(i.src), alt: decode(i.alt) || decode(p.name) })),
      shortDescription: clean(p.short_description || ''),
      description: clean(p.description || ''),
      wpId: p.id,
    };
    await fs.writeFile(OUT('src/content/products', `${p.slug}.json`), JSON.stringify(data, null, 2) + '\n');
    console.log('producto', p.slug);
  }
}

async function downloadImages() {
  let n = 0;
  for (const rel of images) {
    const dest = OUT('public', decodeURIComponent(rel));
    try {
      await fs.access(dest);
      continue;
    } catch {}
    const res = await fetch(SITE + rel);
    if (!res.ok) {
      console.warn('  imagen no encontrada', rel);
      continue;
    }
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
    n++;
  }
  console.log(`imágenes descargadas: ${n} (referenciadas: ${images.size})`);
}

await importPages();
await importPosts();
await importShop();
// Imágenes fijas que usan las páginas hechas a mano
for (const extra of (await fs.readFile(OUT('scripts/extra-images.txt'), 'utf8').catch(() => '')).split('\n')) {
  if (extra.trim()) images.add(extra.trim());
}
await downloadImages();
