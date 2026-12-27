import type { OpenTo } from './schema';
import type { PageWords } from './words';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function yearMonth(value: string): string {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

const STATUS: PageWords['format']['status'] = {
  'available-now': 'Available now',
  open: 'Open to offers',
  'not-looking': 'Not looking right now',
};

const OPEN_TO: Record<OpenTo, string> = {
  'full-time': 'full-time roles',
  'b2b-contract': 'B2B contracts',
};

function joinAnd(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const openToList = (openTo: readonly OpenTo[]) => joinAnd(openTo.map((o) => OPEN_TO[o]));

const availabilityShort: PageWords['format']['availabilityShort'] = (status, openTo) =>
  `${STATUS[status]} for ${openToList(openTo)}`;

/** The English pages' words. The strings the site spec fixes ("Write to me") are quoted from it, never reworded. */
export const wordsEn: PageWords = {
  languageNames: { en: 'English', es: 'Spanish', uk: 'Ukrainian' },
  format: {
    period: (start, end) => `${yearMonth(start)} – ${end === 'present' ? 'present' : yearMonth(end)}`,
    status: STATUS,
    openTo(openTo) {
      const list = openToList(openTo);
      return list.charAt(0).toUpperCase() + list.slice(1);
    },
    availabilityShort,
    availabilityLine: (status, openTo, city, timezone) =>
      `${availabilityShort(status, openTo)}, from ${city} (${timezone})`,
    tier: { core: 'core skill', strong: 'strong skill', working: 'working knowledge' },
  },
  meta: {
    home: {
      title: 'Oleksandr Usenko, senior frontend engineer',
      description:
        'Senior frontend engineer in Valencia: React, TypeScript, Vue. Ten years building B2B products, seven owning the frontend architecture. Available now.',
    },
    cv: {
      title: 'Oleksandr Usenko, CV',
      description:
        'CV of Oleksandr Usenko, senior frontend engineer in Valencia: React, TypeScript and Vue. Experience, portfolio, skills and education on one page, with a PDF to download.',
    },
    sent: { title: 'Message sent, Oleksandr Usenko', description: 'Your message reached Oleksandr Usenko.' },
    notSent: {
      title: 'Message not sent, Oleksandr Usenko',
      description: "Your message to Oleksandr Usenko wasn't sent.",
    },
  },
  layout: { skipLink: 'Skip to content' },
  header: {
    navLabel: 'Main',
    portfolio: 'Portfolio',
    experience: 'Experience',
    skills: 'Skills',
    contact: 'Contact',
    cv: 'CV',
    modeLabel: 'Site mode',
    languageLabel: 'Language',
  },
  hero: {
    write: 'Write to me',
    downloadCv: 'Download CV (PDF)',
    portraitAlt: (name) => `Portrait of ${name}`,
    skillsLabel: 'Main skills',
  },
  portfolio: {
    title: 'Portfolio',
    intro:
      'Apunterra and Lessonberg are products I built alone. Twind and Acteamo are the products I worked on at CTAIMA and Datacave.',
    product: 'The product',
    built: 'What I built',
    stackLabel: (name) => `${name} stack`,
  },
  experience: { title: 'Experience', more: 'Read every role in full on the CV page' },
  skills: { title: 'Skills', spoken: 'Spoken languages', education: 'Education' },
  contact: {
    title: 'Contact',
    intro: "Tell me about the role or the contract, and I'll reply within a day or two.",
    privacy: "I use what you send only to reply to you. It reaches me by email and isn't stored anywhere else.",
    direct: 'Or email me directly:',
    emailLabel: 'Email',
    submit: 'Send message',
    fields: {
      name: 'Name',
      email: 'Email',
      topicLegend: 'What is this about?',
      topics: { 'full-time': 'Full-time role', 'b2b-contract': 'B2B contract', other: 'Something else' },
      message: 'Message',
      honeypot: 'Leave this field empty',
    },
    sending: 'Sending…',
    sentTitle: 'Message sent.',
    sentDetail: "I'll reply within a day or two.",
    notSentTitle: 'Message not sent.',
    errors: {
      generic: "Something went wrong and your message wasn't sent. Please email me directly.",
      rate_limited: 'Too many messages from your connection in a short time. Wait ten minutes, or email me directly.',
      send_failed: "The mail service didn't accept your message. Please email me directly.",
      invalid:
        "Some of what you entered wasn't accepted, so your message wasn't sent. Go back to check your name, email and message, or email me directly.",
    },
    invalid: {
      name: 'Enter your name.',
      email: 'Enter an email address I can reply to.',
      topic: 'Choose what this is about.',
      messageShort: 'Write a few words about what you need (at least 10 characters).',
      messageLong: 'Keep the message under 5,000 characters, or email me directly.',
    },
  },
  result: { backHome: 'Back to the home page', backToForm: 'Back to the form' },
  cv: {
    navLabel: 'CV',
    back: 'Back to site',
    facts: { availability: 'Availability', openTo: 'Open to', basedIn: 'Based in', mainStack: 'Main stack' },
    sections: {
      summary: 'Summary',
      experience: 'Experience',
      portfolio: 'Portfolio',
      skills: 'Skills',
      education: 'Education',
      languages: 'Languages',
    },
    stack: 'Stack',
  },
  links: { newTab: '(opens in a new tab)', emailAt: '[at]' },
};
