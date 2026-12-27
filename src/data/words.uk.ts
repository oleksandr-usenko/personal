import { cv } from './cv';
import { cvUk } from './cv.uk';
import type { Cv, OpenTo } from './schema';
import type { WordsFor } from './words';

const MONTHS = [
  ...['січ.', 'лют.', 'берез.', 'квіт.', 'трав.', 'черв.'],
  ...['лип.', 'серп.', 'верес.', 'жовт.', 'листоп.', 'груд.'],
];

function yearMonth(value: string): string {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

type Case = 'genitive' | 'dative' | 'locative';

/** The forms a sentence here gives the name and the city, each once, by the word `cv.uk.ts` has for them. */
const FORMS: Record<string, Partial<Record<Case, string>>> = {
  'Олександр Усенко': { genitive: 'Олександра Усенка', dative: 'Олександрові Усенку' },
  Валенсія: { genitive: 'Валенсії', locative: 'Валенсії' },
};

/** A word as a sentence needs it. One without that form stops the build, so a new city never stands undeclined. */
function form(word: string, of: Case): string {
  const declined = Object.hasOwn(FORMS, word) ? FORMS[word]![of] : undefined;
  if (declined === undefined) throw new Error(`words.uk.ts has no ${of} form of "${word}"`);
  return declined;
}

/** A label of the CV data in Ukrainian; one without a translation as it is, so that `form` can name it. */
const label = (english: string) => cvUk.labels[english] ?? english;
const NAME = label(cv.identity.name);
const CITY = label(cv.identity.location.city);

type Status = Cv['identity']['availability']['status'];

/** What is open, in whatever order it comes. Each case has its line whole: a negative one changes the endings. */
type Open = OpenTo | 'both';
const openOf = (openTo: readonly OpenTo[]): Open => (openTo.length > 1 ? 'both' : openTo[0]!);

const AVAILABILITY: Record<Status, Record<Open, string>> = {
  'available-now': {
    both: 'Можу почати одразу: повна зайнятість або B2B-контракт',
    'full-time': 'Можу почати одразу: повна зайнятість',
    'b2b-contract': 'Можу почати одразу: B2B-контракт',
  },
  open: {
    both: 'Розглядаю пропозиції: повна зайнятість або B2B-контракт',
    'full-time': 'Розглядаю пропозиції: повна зайнятість',
    'b2b-contract': 'Розглядаю пропозиції: B2B-контракт',
  },
  'not-looking': {
    both: 'Зараз не шукаю ні повної зайнятості, ні B2B-контрактів',
    'full-time': 'Зараз не шукаю повної зайнятості',
    'b2b-contract': 'Зараз не шукаю B2B-контрактів',
  },
};

// Each is a link of the bar and the title of its section.
const PORTFOLIO = 'Портфоліо';
const EXPERIENCE = 'Досвід';
const SKILLS = 'Навички';
const CONTACT = 'Контакти';

/** The Ukrainian pages' words. They say "ви" to the reader. */
export const wordsUk: WordsFor<false> = {
  languageNames: { en: 'англійська', es: 'іспанська', uk: 'українська' },
  format: {
    period: (start, end) => `${yearMonth(start)} – ${end === 'present' ? 'дотепер' : yearMonth(end)}`,
    availabilityLine: (status, openTo, city, timezone) =>
      `${AVAILABILITY[status][openOf(openTo)]}. Працюю з ${form(city, 'genitive')} (${timezone})`,
    tier: { core: 'ключова навичка', strong: 'впевнене володіння', working: 'робочий рівень' },
  },
  meta: {
    home: {
      title: `${NAME}, Senior Frontend Engineer`,
      description: `Senior Frontend Engineer у ${form(CITY, 'locative')}: React, TypeScript, Vue. B2B-продукти розробляю десять років, сім із них відповідав за архітектуру фронтенду. Можу почати одразу.`,
    },
    sent: {
      title: `Повідомлення надіслано, ${NAME}`,
      description: `Ваше повідомлення надійшло ${form(NAME, 'dative')}.`,
    },
    notSent: {
      title: `Повідомлення не надіслано, ${NAME}`,
      description: `Ваше повідомлення для ${form(NAME, 'genitive')} не надіслано.`,
    },
  },
  layout: { skipLink: 'Перейти до вмісту' },
  header: {
    navLabel: 'Основна',
    portfolio: PORTFOLIO,
    experience: EXPERIENCE,
    skills: SKILLS,
    contact: CONTACT,
    cv: 'CV',
    modeLabel: 'Режим сайту',
    languageLabel: 'Мова',
  },
  hero: {
    write: 'Напишіть мені',
    downloadCv: 'Завантажити CV (PDF, англійською)',
    portraitAlt: (name) => `Портрет ${form(name, 'genitive')}`,
    skillsLabel: 'Основні навички',
  },
  portfolio: {
    title: PORTFOLIO,
    intro:
      'Apunterra і Lessonberg — продукти, які я створив сам. Twind і Acteamo — продукти, над якими я працював у CTAIMA та Datacave.',
    product: 'Продукт',
    built: 'Моя робота',
    stackLabel: (name) => `Технології ${name}`,
  },
  experience: { title: EXPERIENCE, more: 'Усі посади докладно на сторінці CV (англійською)' },
  skills: { title: SKILLS, spoken: 'Володіння мовами', education: 'Освіта' },
  contact: {
    title: CONTACT,
    intro: 'Розкажіть про вакансію чи контракт, і я відповім протягом одного-двох днів.',
    privacy:
      'Усе, що ви надсилаєте, я використовую лише для відповіді вам. Повідомлення надходить мені електронною поштою й більше ніде не зберігається.',
    direct: 'Або напишіть мені на пошту:',
    emailLabel: 'Електронна пошта',
    submit: 'Надіслати повідомлення',
    fields: {
      name: 'Ім’я',
      email: 'Електронна пошта',
      topicLegend: 'Про що йдеться?',
      topics: { 'full-time': 'Повна зайнятість', 'b2b-contract': 'B2B-контракт', other: 'Інше' },
      message: 'Повідомлення',
      honeypot: 'Залиште це поле порожнім',
    },
    sending: 'Надсилання…',
    sentTitle: 'Повідомлення надіслано.',
    sentDetail: 'Відповім протягом одного-двох днів.',
    notSentTitle: 'Повідомлення не надіслано.',
    errors: {
      generic: 'Щось пішло не так, і ваше повідомлення не надіслано. Будь ласка, напишіть мені на пошту.',
      rate_limited:
        'Забагато повідомлень із вашого з’єднання за короткий час. Зачекайте десять хвилин або напишіть мені на пошту.',
      send_failed: 'Поштовий сервіс не прийняв вашого повідомлення. Будь ласка, напишіть мені на пошту.',
      invalid:
        'Деякі дані не прийнято, тому ваше повідомлення не надіслано. Поверніться, щоб перевірити ім’я, електронну адресу й повідомлення, або напишіть мені на пошту.',
    },
    invalid: {
      name: 'Укажіть своє ім’я.',
      email: 'Укажіть електронну адресу, на яку я зможу відповісти.',
      topic: 'Виберіть, про що йдеться.',
      messageShort: 'Напишіть кілька слів про те, що вам потрібно (щонайменше 10 символів).',
      messageLong: 'Повідомлення має бути коротшим за 5000 символів. Якщо воно довше, напишіть мені на пошту.',
    },
  },
  result: { backHome: 'На головну сторінку', backToForm: 'Назад до форми' },
  links: { newTab: '(відкривається в новій вкладці)', emailAt: '[at]' },
  englishCv: { note: ', англійською' },
};
