import { cvSchema, type Cv } from './schema';

/**
 * Every CV fact the site, the CV page and the PDF show. Transcribed from the December 2026 CV.
 * There is deliberately no phone number: the schema rejects one.
 * Case-study copy (problem / built / outcome) is a draft for Oleksandr to edit.
 */
export const cv: Cv = cvSchema.parse({
  identity: {
    name: 'Oleksandr Usenko',
    role: 'Senior Frontend Engineer',
    stackLine: 'React, TypeScript, Vue',
    // To be confirmed by Oleksandr before launch (go-live gate).
    headline:
      'Senior frontend engineer. Ten years owning the architecture of B2B products, and I ship whole products on my own.',
    summary:
      'Senior Frontend Engineer with 10+ years building complex B2B SaaS applications in React, Vue and TypeScript. Most recently built a compliance platform in React 19, TypeScript and TanStack inside a large multi-team monorepo, and currently building a React and React Native booking platform end to end as a side project. Owned frontend architecture for 7 years at a Swiss SaaS company, leading two full rewrites (AngularJS to Vue 2, Vue 2 to Vue 3) and cutting build time by 94% (43s to 2.6s) with a Vite migration. Earlier, led frontend teams of 5 to 8 engineers.',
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

  proofs: [
    { id: 'vite-build', value: '43 s to 2.6 s', label: 'Build time after I moved Acteamo from Webpack to Vite' },
    { id: 'rewrites', value: '2 rewrites', label: 'AngularJS to Vue 2, then Vue 2 to Vue 3, both led and designed by me' },
    { id: 'solo-codebases', value: '3 codebases', label: 'Web, mobile and Go backend for Apunterra, built alone' },
  ],

  experience: [
    {
      id: 'ctaima',
      company: 'CTAIMA',
      title: 'Senior Frontend Developer',
      start: '2025-10',
      end: '2026-10',
      location: 'Remote, Spain',
      stack: ['React 19', 'TypeScript', 'TanStack', 'Tailwind CSS', 'Vitest', 'React Testing Library', 'Monorepo'],
      bullets: [
        'Built the Inspections and Incidents module in React and TypeScript for a B2B compliance platform that manages the relationship between client companies and their subcontractors, following WCAG accessibility standards',
        "Authored the Architecture Decision Record (ADR) defining the module's architecture and contributed to a second ADR",
        'Cut the initial JS chunk by 30% (1.3 MB to 0.9 MB) and improved LCP from 1.7s to 1.4s by lazy-loading a large third-party library',
        'Worked in a large monorepo (4 apps, 3 teams with multiple subteams), collaborating closely with design, product and backend',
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
        'Led two full frontend rewrites with redesign, AngularJS to Vue 2 and later Vue 2 to Vue 3 (about a year each), and made the architectural decisions for each',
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
      title: 'Frontend Developer → Frontend Tech Lead',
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
      role: 'Full-stack engineer, side project',
      status: 'Closed beta. The mobile app went to App Store review on 16 December 2026.',
      stack: ['React', 'React Native', 'Go'],
      problem:
        'Beauty and wellness professionals need clients to book appointments online, on the web and on their phones, without back-and-forth messages.',
      built:
        'A complete booking platform on my own: a React web portal, a React Native mobile app and a Go backend. I designed the product, the UX and the end-to-end booking flow (service selection, time-slot availability, appointment confirmation), and I run deployment and operations.',
      outcome:
        'Three codebases shipped by one engineer, using written specs with Claude Code to drive implementation, testing and refactoring.',
      cvBullets: [
        'Side project that grew into a complete online booking platform for beauty and wellness services: a React web portal, a React Native mobile app and a Go backend',
        'Sole owner and developer: product design, UX, frontend architecture, backend, deployment and operations',
        'Designed the end-to-end booking flow (service selection, time-slot availability, appointment confirmation) across web and mobile',
        'Ship three codebases as a solo engineer by pairing Claude Code with written specs that drive implementation, testing and refactoring',
      ],
      showOnCv: true,
    },
    {
      id: 'lessonberg',
      name: 'Lessonberg',
      url: 'https://lessonberg.com',
      role: 'Solo developer, side project',
      status: 'Live and free to use.',
      stack: ['Vue 3', 'TypeScript', 'Hono', 'PostgreSQL', 'Claude API'],
      problem: 'Language tutors write homework by hand for every lesson, which takes time away from teaching.',
      built:
        'A homework generator in a TypeScript monorepo: a Vue 3 web app and a Hono API on PostgreSQL. Exercises are generated with AI and answers are checked automatically. The interface comes in English, Spanish, Ukrainian and Russian, and the project has its own GDPR record of processing and DPIA.',
      outcome: 'Live and free to use, designed, built and run by me alone.',
      cvBullets: [
        'Homework generator for language tutors: AI-generated exercises with automatic answer checking',
        'TypeScript monorepo with a Vue 3 web app and a Hono API on PostgreSQL',
        'Four interface languages (English, Spanish, Ukrainian, Russian), with a GDPR record of processing and a DPIA',
        'Sole developer: product, design, frontend, backend and operations',
      ],
      showOnCv: true,
    },
    {
      id: 'acteamo-rewrites',
      name: 'Two frontend rewrites at Acteamo',
      role: 'Frontend architect, Datacave AG',
      status: 'Shipped.',
      stack: ['AngularJS', 'Vue 2', 'Vue 3', 'Pinia', 'TypeScript', 'Vite'],
      problem:
        'A B2B productivity SaaS used by around 100 client companies ran on AngularJS, and later on Vue 2, as each framework reached the end of its life.',
      built:
        'Two full rewrites with a redesign, AngularJS to Vue 2 and then Vue 2 to Vue 3, about a year each. I made the architectural decisions for both and moved the build from Webpack to Vite.',
      outcome: 'Build time cut by 94%, from 43 s to 2.6 s. Around 50 screens across 8 modules, most of them built by me.',
      cvBullets: [],
      showOnCv: false,
    },
    {
      id: 'ctaima-inspections',
      name: 'Inspections and Incidents module',
      role: 'Senior frontend developer, CTAIMA',
      status: 'Shipped.',
      stack: ['React 19', 'TypeScript', 'TanStack', 'Tailwind CSS', 'Vitest'],
      problem:
        'A B2B compliance platform for client companies and their subcontractors needed a module for inspections and incidents, inside a monorepo shared by three teams.',
      built:
        'The module in React and TypeScript, to WCAG accessibility standards, plus the Architecture Decision Record that defines its architecture.',
      outcome:
        'Initial JS chunk cut by 30% (1.3 MB to 0.9 MB) and LCP improved from 1.7 s to 1.4 s by lazy-loading a large third-party library.',
      cvBullets: [],
      showOnCv: false,
    },
  ],

  skillTags: [
    { name: 'React', tier: 'core' },
    { name: 'TypeScript', tier: 'core' },
    { name: 'Vue 3', tier: 'core' },
    { name: 'TanStack', tier: 'strong' },
    { name: 'Vite', tier: 'strong' },
    { name: 'Frontend architecture', tier: 'strong' },
    { name: 'Performance', tier: 'strong' },
    { name: 'React Native', tier: 'working' },
    { name: 'Go', tier: 'working' },
    { name: 'Accessibility', tier: 'working' },
  ],

  skillGroups: [
    { label: 'Languages', items: ['TypeScript', 'JavaScript', 'HTML5', 'CSS', 'SCSS', 'Go'] },
    {
      label: 'Frameworks & State',
      items: ['React', 'React Native', 'TanStack', 'Vue 2/3', 'Pinia', 'Vuex', 'Angular', 'NgRx'],
    },
    { label: 'Styling & Design', items: ['Tailwind CSS', 'Figma'] },
    { label: 'Build & Tooling', items: ['Vite', 'Webpack', 'pnpm', 'Monorepos', 'GitHub Actions (CI/CD)'] },
    { label: 'Testing', items: ['Vitest', 'React Testing Library'] },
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
