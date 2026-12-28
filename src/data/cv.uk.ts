import type { CvTextFor } from './cv-text';

/**
 * What the CV data says, in Ukrainian: in the first person, with masculine forms. Its readers get the English CV, so it
 * holds only what the home page shows. Each sentence stands beside the English one it was made from.
 */
export const cvUk: CvTextFor<false> = {
  identity: {
    role: { from: 'Senior Frontend Engineer', text: 'Senior Frontend Engineer' },
    headline: {
      from: 'Senior frontend engineer. Ten years building B2B products, seven of them owning the frontend architecture, and I ship whole products on my own.',
      text: 'Senior Frontend Engineer. B2B-продукти розробляю десять років, сім із них відповідав за архітектуру фронтенду. Також самостійно створюю й запускаю продукти від початку до кінця.',
    },
  },
  experience: {
    // Its bullets are on the CV only: on the home page the product's tile tells them.
    'own-product': {
      title: { from: 'Sole owner and developer, own product', text: 'Власний продукт, самостійна розробка' },
      location: { from: 'Valencia, Spain', text: 'Валенсія, Іспанія' },
      bullets: [],
    },
    ctaima: {
      title: { from: 'Senior Frontend Developer', text: 'Senior Frontend Developer' },
      location: { from: 'Remote, Spain', text: 'Віддалено, Іспанія' },
      bullets: [
        {
          from: 'Built the Inspections and Incidents module on my own, in React and TypeScript, for Twind, a B2B compliance platform that manages the relationship between client companies and their subcontractors, following WCAG accessibility standards',
          text: 'Самостійно розробив модуль інспекцій та інцидентів на React і TypeScript, за стандартами доступності WCAG, для Twind — B2B-платформи контролю відповідності вимогам, яка керує відносинами між компаніями-замовниками та їхніми підрядниками',
        },
        {
          from: "Authored the Architecture Decision Record (ADR) defining the module's architecture and contributed to a second ADR",
          text: 'Написав Architecture Decision Record (ADR), що визначає архітектуру модуля, і долучився до підготовки ще одного ADR',
        },
        {
          from: 'Cut the initial JS chunk by 30% (1.3 MB to 0.9 MB) and improved LCP from 1.7s to 1.1s by lazy-loading a large third-party library',
          text: 'Зменшив початковий JS-чанк на 30% (з 1,3\u00A0МБ до 0,9\u00A0МБ) і покращив LCP з 1,7\u00A0с до 1,1\u00A0с завдяки відкладеному завантаженню великої сторонньої бібліотеки',
        },
        {
          from: "Contributed to many of the platform's other modules as part of the team, in a large monorepo (4 apps, 3 teams with multiple subteams), collaborating closely with design, product and backend",
          text: 'Працював над багатьма іншими модулями платформи в складі команди, у великому монорепозиторії (4 застосунки, 3 команди з кількома підкомандами), у тісній співпраці з командами дизайну, продукту й бекенду',
        },
      ],
    },
    datacave: {
      title: { from: 'Senior Frontend Developer', text: 'Senior Frontend Developer' },
      location: { from: 'Remote, Switzerland', text: 'Віддалено, Швейцарія' },
      bullets: [
        {
          from: 'Owned frontend architecture and development of a B2B productivity SaaS (task management, time tracking, project planning) used by around 100 client companies, working fully remote in a 3-engineer Swiss team',
          text: 'Відповідав за архітектуру й розробку фронтенду B2B SaaS-продукту для організації роботи (керування завданнями, облік часу, планування проєктів), яким користуються близько 100 компаній-клієнтів; працював повністю віддалено у швейцарській команді з 3 інженерів',
        },
        {
          from: 'Built most of the frontend from scratch: around 50 screens across 8 modules',
          text: 'Розробив більшу частину фронтенду з нуля: близько 50 екранів у 8 модулях',
        },
        {
          from: 'Led two frontend migrations with redesign, AngularJS to Vue 2 and later Vue 2 to Vue 3 (about a year each), and made the architectural decisions for each',
          text: 'Керував двома міграціями фронтенду з редизайном: з AngularJS на Vue 2, згодом із Vue 2 на Vue 3 (приблизно рік кожна) — і ухвалював архітектурні рішення для обох',
        },
        {
          from: "Cut build time by 94% (43s to 2.6s) by migrating the build tooling from Webpack to Vite, shortening the team's development feedback loop",
          text: 'Скоротив час збірки на 94% (із 43\u00A0с до 2,6\u00A0с) завдяки переходу з Webpack на Vite: цикл зворотного зв’язку під час розробки став для команди коротшим',
        },
      ],
    },
    cleveroad: {
      title: { from: 'Frontend Tech Lead', text: 'Frontend Tech Lead' },
      location: { from: 'Dnipro, Ukraine', text: 'Дніпро, Україна' },
      bullets: [
        {
          from: 'Led a team of 8 engineers and coordinated the full product cycle, from roadmap to delivery and maintenance',
          text: 'Керував командою з 8 інженерів і координував повний цикл роботи над продуктом, від роадмапу до релізу та підтримки',
        },
        {
          from: 'Managed collaboration across frontend, backend and product teams',
          text: 'Організовував співпрацю між командами фронтенду, бекенду та продукту',
        },
      ],
    },
    computools: {
      title: {
        from: 'Frontend Developer, then Frontend Tech Lead',
        text: 'Frontend Developer, згодом Frontend Tech Lead',
      },
      location: { from: 'Zaporizhzhia, Ukraine', text: 'Запоріжжя, Україна' },
      bullets: [
        {
          from: 'Progressed from Frontend Developer to Tech Lead, delivering 4 major projects across real estate, sports, fintech and delivery services',
          text: 'Пройшов шлях від Frontend Developer до Tech Lead і реалізував 4 великі проєкти в різних галузях: нерухомість, спорт, фінтех і служби доставки',
        },
        {
          from: 'Led a team of 5 frontend engineers and designed the architecture of a complex healthcare application',
          text: 'Керував командою з 5 фронтенд-інженерів і спроєктував архітектуру складного медичного застосунку',
        },
      ],
    },
  },
  projects: {
    apunterra: {
      role: { from: 'Sole owner and developer, side project', text: 'Власний проєкт, самостійна розробка' },
      status: {
        from: 'Live. The mobile app is on the App Store outside the EU, with the EU to follow.',
        text: 'Працює. Мобільний застосунок доступний в App Store за межами ЄС, а в ЄС з’явиться згодом.',
      },
      product: {
        from: 'An online booking platform for beauty and wellness professionals: their clients book appointments on the web or in the app, without back-and-forth messages.',
        text: 'Платформа онлайн-запису для фахівців індустрії краси та велнесу: їхні клієнти записуються на сайті або в застосунку, без листування.',
      },
      built: {
        from: 'All of it, on my own: a React web portal, a React Native mobile app and a Go backend. I designed the product, the UX and the end-to-end booking flow (service selection, time-slot availability, appointment confirmation), and I run deployment and operations.',
        text: 'Усе зробив сам: вебпортал на React, мобільний застосунок на React Native і бекенд на Go. Спроєктував продукт, UX і весь процес запису (вибір послуги, вільні години, підтвердження візиту). Розгортання й експлуатація теж на мені.',
      },
    },
    lessonberg: {
      role: { from: 'Sole owner and developer, side project', text: 'Власний проєкт, самостійна розробка' },
      status: { from: 'Live and free to use.', text: 'Працює, користуватися можна безкоштовно.' },
      product: {
        from: 'A workspace for language tutors, built around its homework generator: AI writes the exercises for each lesson, and the answers are checked automatically. It also has a lesson calendar and storage for teaching files.',
        text: 'Робочий простір для викладачів мов, в основі якого генератор домашніх завдань: ШІ складає вправи до кожного уроку, а відповіді перевіряються автоматично. Є також календар уроків і сховище для навчальних матеріалів.',
      },
      built: {
        from: 'A TypeScript monorepo: a Vue 3 web app and a Hono API on PostgreSQL. The interface comes in English, Spanish, Ukrainian and Russian, and the project has its own GDPR record of processing and DPIA.',
        text: 'Монорепозиторій на TypeScript: вебзастосунок на Vue 3 та API на Hono з PostgreSQL. Інтерфейс доступний англійською, іспанською, українською та російською, а проєкт має власні документи за GDPR: реєстр обробки даних і оцінку впливу на захист даних (DPIA).',
      },
    },
    twind: {
      role: { from: 'Senior frontend developer, CTAIMA', text: 'Senior Frontend Developer, CTAIMA' },
      product: {
        from: "CTAIMA's compliance platform that manages the relationship between client companies and their subcontractors.",
        text: 'Платформа CTAIMA для контролю відповідності вимогам, яка керує відносинами між компаніями-замовниками та їхніми підрядниками.',
      },
    },
    acteamo: {
      role: { from: 'Senior frontend developer, Datacave AG', text: 'Senior Frontend Developer, Datacave AG' },
      product: {
        from: 'A B2B productivity SaaS for task management, time tracking and project planning, used by around 100 client companies.',
        text: 'B2B SaaS для організації роботи: керування завданнями, облік часу та планування проєктів. Ним користуються близько 100 компаній-клієнтів.',
      },
    },
  },
  labels: {
    'Oleksandr Usenko': 'Олександр Усенко',
    Valencia: 'Валенсія',
    'AI-assisted development': 'Розробка із ШІ',
    'Frontend architecture': 'Архітектура фронтенду',
    Performance: 'Продуктивність',
    Accessibility: 'Вебдоступність',
    Languages: 'Мови',
    'Frameworks & State': 'Фреймворки та керування станом',
    'Styling & Design': 'Стилі та дизайн',
    'Build & Tooling': 'Збірка та інструменти',
    Testing: 'Тестування',
    'Data & Integrations': 'Дані та інтеграції',
    'AI-Assisted Development': 'Розробка із ШІ',
    Practices: 'Практики',
    Monorepos: 'Монорепозиторії',
    'Frontend Architecture': 'Архітектура фронтенду',
    'Performance Optimisation (Core Web Vitals, bundle size)':
      'Оптимізація продуктивності (Core Web Vitals, розмір бандла)',
    'Accessibility (WCAG)': 'Доступність (WCAG)',
    'Incident Response (PagerDuty)': 'Реагування на інциденти (PagerDuty)',
    Mentoring: 'Менторство',
    "Master's Degree in Applied Mathematics": 'Ступінь магістра з прикладної математики',
    'Zaporizhzhia National University': 'Запорізький національний університет',
    English: 'Англійська',
    Spanish: 'Іспанська',
    Ukrainian: 'Українська',
    Russian: 'Російська',
    Native: 'Рідна',
  },
  kept: [
    // Technologies.
    'React', 'React Native', 'TypeScript', 'JavaScript', 'HTML5', 'CSS', 'SCSS', 'Go', 'TanStack', 'TanStack Query',
    'React Router', 'React Hook Form', 'Vue 3', 'Vue 2/3', 'Nuxt', 'Pinia', 'Vuex', 'Angular', 'NgRx', 'Tailwind CSS',
    'Figma', 'Vite', 'Webpack', 'pnpm', 'Vitest', 'React Testing Library', 'Playwright', 'REST', 'WebSocket', 'Highcharts', 'Chart.js', 'Claude Code',
    // What the trade says in English.
    'GitHub Actions (CI/CD)', 'Spec-Driven Development (SDD)', 'Architecture Decision Records', 'Code Review',
    // Levels of the European framework for languages.
    'C1', 'B1',
  ],
};
