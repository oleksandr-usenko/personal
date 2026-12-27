import type { OpenTo } from './schema';
import type { PageWords } from './words';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

function yearMonth(value: string): string {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

type Format = PageWords['format'];

/** What is open, in whatever order it comes. Each case has its line whole: in a negative one "y" turns into "ni". */
type Open = OpenTo | 'both';
const openOf = (openTo: readonly OpenTo[]): Open => (openTo.length > 1 ? 'both' : openTo[0]!);

const OPEN_TO: Record<Open, string> = {
  both: 'Puestos a jornada completa y contratos B2B',
  'full-time': 'Puestos a jornada completa',
  'b2b-contract': 'Contratos B2B',
};

const AVAILABILITY: Record<keyof Format['status'], Record<Open, string>> = {
  'available-now': {
    both: 'Disponible ahora para puestos a jornada completa y contratos B2B',
    'full-time': 'Disponible ahora para puestos a jornada completa',
    'b2b-contract': 'Disponible ahora para contratos B2B',
  },
  open: {
    both: 'Escucho ofertas para puestos a jornada completa y contratos B2B',
    'full-time': 'Escucho ofertas para puestos a jornada completa',
    'b2b-contract': 'Escucho ofertas para contratos B2B',
  },
  'not-looking': {
    both: 'Ahora mismo no busco puestos a jornada completa ni contratos B2B',
    'full-time': 'Ahora mismo no busco puestos a jornada completa',
    'b2b-contract': 'Ahora mismo no busco contratos B2B',
  },
};

const availabilityShort: Format['availabilityShort'] = (status, openTo) => AVAILABILITY[status][openOf(openTo)];

/** The Spanish pages' words: Spain's Spanish, which says "tú" to the reader. */
export const wordsEs: PageWords = {
  languageNames: { en: 'inglés', es: 'español', uk: 'ucraniano' },
  format: {
    period: (start, end) => `${yearMonth(start)} – ${end === 'present' ? 'actualidad' : yearMonth(end)}`,
    status: {
      'available-now': 'Disponible ahora',
      open: 'Escucho ofertas',
      'not-looking': 'Ahora mismo no busco trabajo',
    },
    openTo: (openTo) => OPEN_TO[openOf(openTo)],
    availabilityShort,
    availabilityLine: (status, openTo, city, timezone) =>
      `${availabilityShort(status, openTo)}, desde ${city} (${timezone})`,
    tier: { core: 'habilidad principal', strong: 'habilidad sólida', working: 'conocimientos prácticos' },
  },
  meta: {
    home: {
      title: 'Oleksandr Usenko, Senior Frontend Engineer',
      description:
        'Senior Frontend Engineer en Valencia: React, TypeScript, Vue. Diez años creando productos B2B, siete como responsable de la arquitectura frontend. Disponible ahora.',
    },
    cv: {
      title: 'CV de Oleksandr Usenko',
      description:
        'CV de Oleksandr Usenko, Senior Frontend Engineer en Valencia: React, TypeScript y Vue. Experiencia, portfolio, habilidades y formación, con un PDF para descargar.',
    },
    sent: { title: 'Mensaje enviado, Oleksandr Usenko', description: 'Tu mensaje ha llegado a Oleksandr Usenko.' },
    notSent: {
      title: 'Mensaje no enviado, Oleksandr Usenko',
      description: 'Tu mensaje para Oleksandr Usenko no se ha enviado.',
    },
  },
  layout: { skipLink: 'Saltar al contenido' },
  header: {
    navLabel: 'Principal',
    portfolio: 'Portfolio',
    experience: 'Experiencia',
    skills: 'Habilidades',
    contact: 'Contacto',
    cv: 'CV',
    modeLabel: 'Modo del sitio',
    languageLabel: 'Idioma',
  },
  hero: {
    write: 'Escríbeme',
    downloadCv: 'Descargar CV (PDF)',
    portraitAlt: (name) => `Retrato de ${name}`,
    skillsLabel: 'Habilidades principales',
  },
  portfolio: {
    title: 'Portfolio',
    intro:
      'Apunterra y Lessonberg son productos que he creado en solitario. Twind y Acteamo son los productos en los que trabajé en CTAIMA y Datacave.',
    product: 'El producto',
    built: 'Mi trabajo',
    stackLabel: (name) => `Tecnologías de ${name}`,
  },
  experience: { title: 'Experiencia', more: 'Todos los puestos en detalle, en la página del CV' },
  skills: { title: 'Habilidades', spoken: 'Idiomas', education: 'Formación' },
  contact: {
    title: 'Contacto',
    intro: 'Cuéntame en qué consiste el puesto o el contrato y te respondo en uno o dos días.',
    privacy: 'Uso lo que me envías solo para responderte. Me llega por correo y no se guarda en ningún otro sitio.',
    direct: 'O escríbeme por correo:',
    emailLabel: 'Correo electrónico',
    submit: 'Enviar mensaje',
    fields: {
      name: 'Nombre',
      email: 'Correo electrónico',
      topicLegend: '¿De qué se trata?',
      topics: { 'full-time': 'Puesto a jornada completa', 'b2b-contract': 'Contrato B2B', other: 'Otra cosa' },
      message: 'Mensaje',
      honeypot: 'Deja este campo vacío',
    },
    sending: 'Enviando…',
    sentTitle: 'Mensaje enviado.',
    sentDetail: 'Te respondo en uno o dos días.',
    notSentTitle: 'Mensaje no enviado.',
    errors: {
      generic: 'Algo ha fallado y tu mensaje no se ha enviado. Escríbeme por correo, por favor.',
      rate_limited: 'Demasiados mensajes desde tu conexión en poco tiempo. Espera diez minutos o escríbeme por correo.',
      send_failed: 'El servicio de correo no ha aceptado tu mensaje. Escríbeme por correo, por favor.',
      invalid:
        'Algún dato no es válido y tu mensaje no se ha enviado. Vuelve atrás para revisar tu nombre, tu correo y tu mensaje, o escríbeme por correo.',
    },
    invalid: {
      name: 'Escribe tu nombre.',
      email: 'Indica un correo electrónico al que pueda responderte.',
      topic: 'Elige de qué se trata.',
      messageShort: 'Cuéntame brevemente qué necesitas (al menos 10 caracteres).',
      messageLong: 'El mensaje debe tener menos de 5000 caracteres. Si es más largo, escríbeme por correo.',
    },
  },
  result: { backHome: 'Volver a la página principal', backToForm: 'Volver al formulario' },
  cv: {
    navLabel: 'CV',
    back: 'Volver a la web',
    facts: { availability: 'Disponibilidad', openTo: 'Busco', basedIn: 'Ubicación', mainStack: 'Stack principal' },
    sections: {
      summary: 'Perfil',
      experience: 'Experiencia',
      portfolio: 'Portfolio',
      skills: 'Habilidades',
      education: 'Formación',
      languages: 'Idiomas',
    },
    stack: 'Stack',
  },
  links: { newTab: '(se abre en una pestaña nueva)', emailAt: '[arroba]' },
};
