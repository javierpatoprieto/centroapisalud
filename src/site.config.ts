export const site = {
  name: 'ApiSalud',
  legalName: 'Api Salud SLL',
  title: 'Centro Apisalud',
  tagline: 'Centro integral de apiterapia, salud, belleza y bienestar',
  url: 'https://www.centroapisalud.com',
  phone: '+34 942 377 446',
  emails: ['consulta@centroapisalud.com', 'consulta@apiterapiasantander.com'],
  address: 'Centro Empresarial El Crucero, Barrio El Crucero Nº5, A-4. 39600, Revilla de Camargo, Cantabria',
  mapsUrl: 'https://maps.google.com/?q=Centro+Empresarial+El+Crucero+Revilla+de+Camargo',
  social: [
    { label: 'Centro ApiSalud', href: 'https://www.facebook.com/Centro-Apisalud-394219994541205/' },
    { label: 'Apiterapia Santander', href: 'https://www.facebook.com/apiterapiasantander' },
  ],
};

/** Envío y pago. Importes en euros.
 * PENDIENTE: confirmar con el cliente. Son valores provisionales, no los de la web antigua. */
export const shop = {
  currency: 'eur',
  shippingCountries: ['ES'] as const,
  shippingRates: [
    { name: 'Envío estándar (península)', amount: 6, minDays: 2, maxDays: 5 },
    { name: 'Recogida en el centro (Revilla de Camargo)', amount: 0, minDays: 1, maxDays: 3 },
  ],
  freeShippingFrom: 60, // pedidos desde este importe: envío estándar gratis. null para desactivar
};

type NavItem = { label: string; href: string; children?: NavItem[] };
export const nav: NavItem[] = [
  { label: 'Inicio', href: '/' },
  {
    label: 'Salud',
    href: '/salud/',
    children: [
      { label: 'Apiterapia', href: '/salud/' },
      { label: 'Osteopatía', href: '/salud/#osteopatia' },
      { label: 'Ozonoterapia', href: '/salud/#ozonoterapia' },
      { label: 'Reflexología', href: '/salud/#reflexologia' },
      { label: 'Iridología', href: '/salud/#iridologia' },
      { label: 'Fitoterapia', href: '/salud/#fitoterapia' },
    ],
  },
  {
    label: 'Fitness',
    href: '/fitness/',
    children: [
      { label: 'Pilates', href: '/fitness/#pilates' },
      { label: 'Yoga', href: '/fitness/#yoga' },
      { label: 'Zumba', href: '/fitness/#zumba' },
      { label: 'Cardio-tonificación', href: '/fitness/#cardio' },
      { label: 'Horarios', href: '/fitness/#horarios' },
      { label: 'Entrenamientos individuales', href: '/fitness/#entrenamientos-individuales' },
    ],
  },
  { label: 'Belleza', href: '/belleza/' },
  { label: 'INDIBA', href: '/indiba/' },
  { label: 'Triphase', href: '/triphase/' },
  {
    label: 'Tienda',
    href: '/tienda/',
    children: [
      { label: 'Alimentación ecológica', href: '/categoria-producto/alimentacion-ecologica/' },
      { label: 'Productos de la colmena', href: '/categoria-producto/alimentacion-ecologica/productos-de-la-colmena/' },
      { label: 'Cosmética', href: '/categoria-producto/cosmetica/' },
      { label: 'Biocenter', href: '/categoria-producto/biocenter/' },
      { label: 'Hogar natural', href: '/categoria-producto/hogar-natural/' },
    ],
  },
  { label: 'Talleres', href: '/talleres/' },
  { label: 'Contacto', href: '/contact/' },
];
