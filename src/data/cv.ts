import { cvSchema, type Cv } from './schema';

/**
 * Every CV fact the site, the CV page and the PDF show. Transcribed from the December 2026 CV, and changed since where
 * site spec §14 says so.
 * There is deliberately no phone number: the schema rejects one.
 */
export const cv: Cv = cvSchema.parse({
  identity: {
    name: 'Oleksandr Usenko',
    role: 'Senior Frontend Engineer',
    stackLine: 'React, React Native, TypeScript',
    headline:
      'Senior frontend engineer. Ten years building B2B products, seven of them owning the frontend architecture, and I ship whole products on my own.',
    summary:
      'Senior Frontend Engineer working in React 19, React Native and TypeScript, with 10+ years in frontend. Built a module of a B2B compliance platform single-handedly, and a booking product of my own with an App Store app. Owned frontend architecture for 7 years at a Swiss SaaS company, leading two frontend migrations (AngularJS to Vue 2, Vue 2 to Vue 3) and cutting build time by 94% (43s to 2.6s) by moving the build to Vite. Earlier, led frontend teams of 5 to 8 engineers.',
    workAuthorization: 'Authorized to work in Spain',
    email: 'olexandr.usenko@gmail.com',
    location: {
      city: 'Valencia',
      country: 'Spain',
      countryCode: 'ES',
      timezone: 'CET',
      remoteNote: 'Remote, EU and international teams',
    },
    availability: {
      status: 'available-now',
      openTo: ['full-time', 'b2b-contract'],
    },
    links: {
      linkedin: 'https://linkedin.com/in/oleksandr-usenko',
      github: 'https://github.com/oleksandr-usenko',
      website: 'https://oleksandr-usenko.com',
    },
  },

  experience: [
    {
      id: 'own-product',
      company: 'Apunterra',
      project: 'apunterra',
      title: 'Sole owner and developer, own product',
      start: '2025-08',
      end: 'present',
      location: 'Valencia, Spain',
      stack: [
        'React 19',
        'React Native',
        'TypeScript',
        'TanStack Query',
        'React Router',
        'React Hook Form',
        'Tailwind CSS',
        'Go',
      ],
      bullets: [
        'Side project that grew into a complete online booking platform for beauty and wellness services: a React web portal, a React Native mobile app and a Go backend',
        'Responsible for all of it: product design, UX, frontend architecture, backend, deployment and operations',
        'Designed the end-to-end booking flow (service selection, time-slot availability, appointment confirmation) across web and mobile',
        'Build the web portal, mobile app and backend as a solo engineer by pairing Claude Code with written specs that drive implementation, testing and refactoring',
      ],
    },
    {
      id: 'ctaima',
      company: 'CTAIMA',
      title: 'Senior Frontend Developer',
      start: '2025-10',
      end: '2026-10',
      location: 'Remote, Spain',
      stack: ['React 19', 'TypeScript', 'TanStack', 'Tailwind CSS', 'Vitest', 'React Testing Library', 'Monorepo'],
      bullets: [
        'Built the Inspections and Incidents module on my own, in React and TypeScript, for Twind, a B2B compliance platform that manages the relationship between client companies and their subcontractors, following WCAG accessibility standards',
        "Authored the Architecture Decision Record (ADR) defining the module's architecture and contributed to a second ADR",
        'Cut the initial JS chunk by 30% (1.3 MB to 0.9 MB) and improved LCP from 1.7s to 1.1s by lazy-loading a large third-party library',
        "Contributed to many of the platform's other modules as part of the team, in a large monorepo (4 apps, 3 teams with multiple subteams), collaborating closely with design, product and backend",
        'Applied spec-driven development (SDD) with Claude Code: specs were challenged and refined before implementation, then drove feature work, testing and refactoring',
        'Conducted code reviews, wrote technical documentation for the codebase, and took part in the PagerDuty on-call rotation for production incidents',
      ],
    },
    {
      id: 'datacave',
      company: 'Datacave AG',
      companyNote: 'Acteamo',
      title: 'Senior Frontend Developer',
      start: '2018-08',
      end: '2025-10',
      location: 'Remote, Switzerland',
      stack: ['Vue 3', 'Pinia', 'Vue 2', 'Vuex', 'TypeScript', 'TanStack', 'Tailwind CSS', 'Vite'],
      bullets: [
        'Owned frontend architecture and development of a B2B productivity SaaS (task management, time tracking, project planning) used by around 100 client companies, working fully remote in a 3-engineer Swiss team',
        'Built most of the frontend from scratch: around 50 screens across 8 modules',
        'Led two frontend migrations with redesign, AngularJS to Vue 2 and later Vue 2 to Vue 3 (about a year each), and made the architectural decisions for each',
        "Cut build time by 94% (43s to 2.6s) by migrating the build tooling from Webpack to Vite, shortening the team's development feedback loop",
        'Developed real-time collaboration features over WebSocket (comments, notifications) and reporting tools, including Gantt-based project planning and data exports',
        'Mentored a junior developer through code reviews and day-to-day guidance',
      ],
    },
    {
      id: 'cleveroad',
      company: 'Cleveroad',
      title: 'Frontend Tech Lead',
      start: '2018-01',
      end: '2018-06',
      location: 'Dnipro, Ukraine',
      stack: ['Angular', 'TypeScript', 'NgRx'],
      bullets: [
        'Led a team of 8 engineers and coordinated the full product cycle, from roadmap to delivery and maintenance',
        'Managed collaboration across frontend, backend and product teams',
      ],
    },
    {
      id: 'computools',
      company: 'Computools',
      title: 'Frontend Developer, then Frontend Tech Lead',
      start: '2015-05',
      end: '2017-12',
      location: 'Zaporizhzhia, Ukraine',
      stack: ['Angular', 'AngularJS', 'TypeScript', 'NgRx'],
      bullets: [
        'Progressed from Frontend Developer to Tech Lead, delivering 4 major projects across real estate, sports, fintech and delivery services',
        'Led a team of 5 frontend engineers and designed the architecture of a complex healthcare application',
      ],
    },
  ],

  projects: [
    {
      id: 'apunterra',
      name: 'Apunterra',
      url: 'https://apunterra.com',
      role: 'Sole owner and developer, side project',
      status: 'Live. The mobile app is on the App Store outside the EU, with the EU to follow.',
      stack: ['React', 'React Native', 'Go'],
      product:
        'An online booking platform for beauty and wellness professionals: their clients book appointments on the web or in the app, without back-and-forth messages.',
      built:
        'All of it, on my own: a React web portal, a React Native mobile app and a Go backend. I designed the product, the UX and the end-to-end booking flow (service selection, time-slot availability, appointment confirmation), and I run deployment and operations.',
      outcome:
        'Web portal, mobile app and backend built by one engineer, with written specs driving Claude Code through implementation, testing and refactoring.',
      cvBullets: [],
      showOnCv: false,
      milestones: [
        { id: 'web-portal', label: 'React web portal', done: true },
        { id: 'go-backend', label: 'Go backend', done: true },
        { id: 'mobile-app', label: 'React Native mobile app', done: true },
        { id: 'public-launch', label: 'Public launch', done: true },
      ],
    },
    {
      id: 'lessonberg',
      name: 'Lessonberg',
      url: 'https://lessonberg.com',
      role: 'Sole owner and developer, side project',
      status: 'Live and free to use.',
      stack: ['Vue 3', 'TypeScript', 'Hono', 'PostgreSQL', 'Claude API'],
      product:
        'A workspace for language tutors, built around its homework generator: AI writes the exercises for each lesson, and the answers are checked automatically. It also has a lesson calendar and storage for teaching files.',
      built:
        'A TypeScript monorepo: a Vue 3 web app and a Hono API on PostgreSQL. The interface comes in English, Spanish, Ukrainian and Russian, and the project has its own GDPR record of processing and DPIA.',
      outcome: 'Designed, built and run by me alone.',
      cvBullets: [
        'AI homework generator for language tutors, with answer checking, a lesson calendar and file storage',
        'TypeScript monorepo with a Vue 3 web app and a Hono API on PostgreSQL',
        'Four interface languages (English, Spanish, Ukrainian, Russian), with a GDPR record of processing and a DPIA',
        'Responsible for all of it: product, design, frontend, backend and operations',
      ],
      showOnCv: true,
      milestones: [
        { id: 'app-and-api', label: 'Vue 3 web app and Hono API on PostgreSQL', done: true },
        { id: 'four-languages', label: 'Four interface languages', done: true },
        { id: 'live', label: 'Live and free to use', done: true },
      ],
    },
    {
      id: 'twind',
      name: 'Twind',
      url: 'https://twind.ai',
      role: 'Senior frontend developer, CTAIMA',
      stack: ['React 19', 'TypeScript', 'TanStack', 'Tailwind CSS', 'Vitest'],
      product:
        "CTAIMA's compliance platform that manages the relationship between client companies and their subcontractors.",
      built:
        "The Inspections and Incidents module, on my own: its Architecture Decision Record and a React and TypeScript interface built to WCAG standards. As part of the team, I worked on many of the platform's other modules, in a monorepo shared by three teams.",
      outcome:
        'Initial JS chunk cut by 30% (1.3 MB to 0.9 MB) and LCP improved from 1.7 s to 1.1 s by lazy-loading a large third-party library.',
      cvBullets: [],
      showOnCv: false,
      milestones: [
        {
          id: 'module-adr',
          label: 'Architecture Decision Record for the Inspections and Incidents module',
          done: true,
        },
        { id: 'module', label: 'Inspections and Incidents module', done: true },
        { id: 'bundle-and-lcp', label: 'Initial JS chunk and LCP cut', done: true },
      ],
    },
    {
      id: 'acteamo',
      name: 'Acteamo',
      url: 'https://acteamo.com',
      role: 'Senior frontend developer, Datacave AG',
      stack: ['AngularJS', 'Vue 2', 'Vue 3', 'Pinia', 'TypeScript', 'Vite'],
      product:
        'A B2B productivity SaaS for task management, time tracking and project planning, used by around 100 client companies.',
      built:
        'Most of the frontend: around 50 screens across 8 modules. I led two frontend migrations with a redesign, AngularJS to Vue 2 and then Vue 2 to Vue 3, about a year each, made the architectural decisions for both, and moved the build from Webpack to Vite.',
      outcome: 'Build time cut by 94%, from 43 s to 2.6 s, with the move to Vite.',
      cvBullets: [],
      showOnCv: false,
      milestones: [
        { id: 'angularjs-to-vue-2', label: 'Migration from AngularJS to Vue 2', done: true },
        { id: 'vue-2-to-vue-3', label: 'Migration from Vue 2 to Vue 3', done: true },
        { id: 'webpack-to-vite', label: 'Build moved from Webpack to Vite', done: true },
      ],
    },
  ],

  skillTags: [
    { name: 'React', tier: 'core' },
    { name: 'TypeScript', tier: 'core' },
    { name: 'Vue 3', tier: 'core' },
    { name: 'AI-assisted development', tier: 'core' },
    { name: 'React Native', tier: 'strong' },
    { name: 'TanStack', tier: 'strong' },
    { name: 'Vite', tier: 'strong' },
    { name: 'Frontend architecture', tier: 'strong' },
    { name: 'Performance', tier: 'strong' },
    { name: 'Go', tier: 'working' },
    { name: 'Nuxt', tier: 'working' },
    { name: 'Accessibility', tier: 'working' },
  ],

  skillGroups: [
    { label: 'Languages', items: ['TypeScript', 'JavaScript', 'HTML5', 'CSS', 'SCSS', 'Go'] },
    {
      label: 'Frameworks & State',
      items: [
        'React',
        'React Native',
        'TanStack Query',
        'React Router',
        'React Hook Form',
        'Vue 2/3',
        'Nuxt',
        'Pinia',
        'Vuex',
        'Angular',
        'NgRx',
      ],
    },
    { label: 'Styling & Design', items: ['Tailwind CSS', 'Figma'] },
    { label: 'Build & Tooling', items: ['Vite', 'Webpack', 'pnpm', 'Monorepos', 'GitHub Actions (CI/CD)'] },
    { label: 'Testing', items: ['Vitest', 'React Testing Library', 'Playwright'] },
    { label: 'Data & Integrations', items: ['REST', 'WebSocket', 'Highcharts', 'Chart.js'] },
    { label: 'AI-Assisted Development', items: ['Claude Code', 'Spec-Driven Development (SDD)'] },
    {
      label: 'Practices',
      items: [
        'Frontend Architecture',
        'Architecture Decision Records',
        'Performance Optimisation (Core Web Vitals, bundle size)',
        'Accessibility (WCAG)',
        'Code Review',
        'Incident Response (PagerDuty)',
        'Mentoring',
      ],
    },
  ],

  education: [
    { degree: "Master's Degree in Applied Mathematics", institution: 'Zaporizhzhia National University', year: '2015' },
  ],

  languages: [
    { name: 'English', level: 'C1' },
    { name: 'Spanish', level: 'B1' },
    { name: 'Ukrainian', level: 'Native' },
    { name: 'Russian', level: 'Native' },
  ],
});
