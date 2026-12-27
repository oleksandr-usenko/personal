import type { CvText } from './cv-text';

/**
 * What the CV data says, in Spanish: Spain's, in the first person, and with no form that marks the writer's gender. Each
 * sentence stands beside the English one it was made from.
 */
export const cvEs: CvText = {
  identity: {
    role: { from: 'Senior Frontend Engineer', text: 'Senior Frontend Engineer' },
    headline: {
      from: 'Senior frontend engineer. Ten years building B2B products, seven of them owning the frontend architecture, and I ship whole products on my own.',
      text: 'Senior Frontend Engineer. Llevo diez años creando productos B2B, siete de ellos como responsable de la arquitectura frontend, y también lanzo productos completos por mi cuenta.',
    },
    summary: {
      from: 'Senior Frontend Engineer with 10+ years building complex B2B SaaS applications in React, Vue and TypeScript. Most recently worked on Twind, a compliance platform in React 19, TypeScript and TanStack inside a large multi-team monorepo, delivering one of its modules single-handedly, and currently building a React and React Native booking platform end to end as a side project. Owned frontend architecture for 7 years at a Swiss SaaS company, leading two frontend migrations (AngularJS to Vue 2, Vue 2 to Vue 3) and cutting build time by 94% (43s to 2.6s) by moving the build to Vite. Earlier, led frontend teams of 5 to 8 engineers.',
      text: 'Senior Frontend Engineer con más de 10 años creando aplicaciones SaaS B2B complejas en React, Vue y TypeScript. Recientemente he trabajado en Twind, una plataforma de cumplimiento normativo en React 19, TypeScript y TanStack, en un gran monorepo compartido por varios equipos, donde desarrollé en solitario uno de sus módulos. Como proyecto personal, estoy creando de principio a fin una plataforma de reservas en React y React Native. Durante 7 años fui responsable de la arquitectura frontend en una empresa suiza de SaaS: lideré dos migraciones del frontend (de AngularJS a Vue 2 y de Vue 2 a Vue 3) y reduje el tiempo de build un 94\u00A0% (de 43\u00A0s a 2,6\u00A0s) al pasar a Vite. Antes lideré equipos de frontend de entre 5 y 8 personas.',
    },
    workAuthorization: { from: 'Authorized to work in Spain', text: 'Con autorización para trabajar en España' },
    remoteNote: {
      from: 'Remote, EU and international teams',
      text: 'En remoto, con equipos de la UE e internacionales',
    },
  },
  experience: {
    ctaima: {
      title: { from: 'Senior Frontend Developer', text: 'Senior Frontend Developer' },
      location: { from: 'Remote, Spain', text: 'En remoto, España' },
      bullets: [
        {
          from: 'Built the Inspections and Incidents module on my own, in React and TypeScript, for Twind, a B2B compliance platform that manages the relationship between client companies and their subcontractors, following WCAG accessibility standards',
          text: 'Desarrollé en solitario, en React y TypeScript y según los estándares de accesibilidad WCAG, el módulo de Inspecciones e Incidencias de Twind, una plataforma B2B de cumplimiento normativo que gestiona la relación entre empresas cliente y sus subcontratas',
        },
        {
          from: "Authored the Architecture Decision Record (ADR) defining the module's architecture and contributed to a second ADR",
          text: 'Redacté el Architecture Decision Record (ADR) que define la arquitectura del módulo y contribuí a otro ADR',
        },
        {
          from: 'Cut the initial JS chunk by 30% (1.3 MB to 0.9 MB) and improved LCP from 1.7s to 1.1s by lazy-loading a large third-party library',
          text: 'Reduje el chunk inicial de JS un 30\u00A0% (de 1,3\u00A0MB a 0,9\u00A0MB) y mejoré el LCP de 1,7\u00A0s a 1,1\u00A0s con la carga diferida de una librería externa de gran tamaño',
        },
        {
          from: "Contributed to many of the platform's other modules as part of the team, in a large monorepo (4 apps, 3 teams with multiple subteams), collaborating closely with design, product and backend",
          text: 'Participé con el equipo en muchos otros módulos de la plataforma, en un gran monorepo (4 aplicaciones, 3 equipos con varios subequipos), en estrecha colaboración con diseño, producto y backend',
        },
        {
          from: 'Applied spec-driven development (SDD) with Claude Code: specs were challenged and refined before implementation, then drove feature work, testing and refactoring',
          text: 'Apliqué spec-driven development (SDD) con Claude Code: las especificaciones se cuestionaban y refinaban antes de implementar, y después guiaban el desarrollo, las pruebas y la refactorización',
        },
        {
          from: 'Conducted code reviews, wrote technical documentation for the codebase, and took part in the PagerDuty on-call rotation for production incidents',
          text: 'Hice code reviews, escribí documentación técnica del código y participé en las guardias de PagerDuty para incidencias en producción',
        },
      ],
    },
    datacave: {
      title: { from: 'Senior Frontend Developer', text: 'Senior Frontend Developer' },
      location: { from: 'Remote, Switzerland', text: 'En remoto, Suiza' },
      bullets: [
        {
          from: 'Owned frontend architecture and development of a B2B productivity SaaS (task management, time tracking, project planning) used by around 100 client companies, working fully remote in a 3-engineer Swiss team',
          text: 'Fui responsable de la arquitectura y el desarrollo frontend de un SaaS B2B de productividad (gestión de tareas, registro de horas, planificación de proyectos) usado por unas 100 empresas cliente, en remoto, en un equipo suizo de ingeniería de 3 personas',
        },
        {
          from: 'Built most of the frontend from scratch: around 50 screens across 8 modules',
          text: 'Desarrollé desde cero la mayor parte del frontend: unas 50 pantallas en 8 módulos',
        },
        {
          from: 'Led two frontend migrations with redesign, AngularJS to Vue 2 and later Vue 2 to Vue 3 (about a year each), and made the architectural decisions for each',
          text: 'Lideré dos migraciones del frontend con rediseño, de AngularJS a Vue 2 y después de Vue 2 a Vue 3 (alrededor de un año cada una), y tomé las decisiones de arquitectura de ambas',
        },
        {
          from: "Cut build time by 94% (43s to 2.6s) by migrating the build tooling from Webpack to Vite, shortening the team's development feedback loop",
          text: 'Reduje el tiempo de build un 94\u00A0% (de 43\u00A0s a 2,6\u00A0s) al migrar de Webpack a Vite, lo que acortó el ciclo de feedback del equipo',
        },
        {
          from: 'Developed real-time collaboration features over WebSocket (comments, notifications) and reporting tools, including Gantt-based project planning and data exports',
          text: 'Desarrollé funciones de colaboración en tiempo real con WebSocket (comentarios, notificaciones) y herramientas de informes, con planificación de proyectos en diagramas de Gantt y exportación de datos',
        },
        {
          from: 'Mentored a junior developer through code reviews and day-to-day guidance',
          text: 'Mentoricé a un perfil junior con code reviews y orientación en el día a día',
        },
      ],
    },
    cleveroad: {
      title: { from: 'Frontend Tech Lead', text: 'Frontend Tech Lead' },
      location: { from: 'Dnipro, Ukraine', text: 'Dnipró, Ucrania' },
      bullets: [
        {
          from: 'Led a team of 8 engineers and coordinated the full product cycle, from roadmap to delivery and maintenance',
          text: 'Lideré un equipo de ingeniería de 8 personas y coordiné el ciclo completo del producto, desde el roadmap hasta la entrega y el mantenimiento',
        },
        {
          from: 'Managed collaboration across frontend, backend and product teams',
          text: 'Gestioné la colaboración entre los equipos de frontend, backend y producto',
        },
      ],
    },
    computools: {
      title: {
        from: 'Frontend Developer, then Frontend Tech Lead',
        text: 'Frontend Developer y después Frontend Tech Lead',
      },
      location: { from: 'Zaporizhzhia, Ukraine', text: 'Zaporiyia, Ucrania' },
      bullets: [
        {
          from: 'Progressed from Frontend Developer to Tech Lead, delivering 4 major projects across real estate, sports, fintech and delivery services',
          text: 'Pasé de Frontend Developer a Tech Lead, con 4 grandes proyectos: inmobiliario, deportivo, fintech y de reparto',
        },
        {
          from: 'Led a team of 5 frontend engineers and designed the architecture of a complex healthcare application',
          text: 'Lideré un equipo de frontend de 5 personas y diseñé la arquitectura de una aplicación sanitaria compleja',
        },
      ],
    },
  },
  projects: {
    apunterra: {
      role: { from: 'Sole owner and developer, side project', text: 'Proyecto propio, desarrollado en solitario' },
      status: {
        from: 'Live. The mobile app is on the App Store outside the EU, with the EU to follow.',
        text: 'En funcionamiento. La app móvil está en el App Store fuera de la UE; en la UE, más adelante.',
      },
      product: {
        from: 'An online booking platform for beauty and wellness professionals: their clients book appointments on the web or in the app, without back-and-forth messages.',
        text: 'Una plataforma de reservas online para profesionales de la belleza y el bienestar: sus clientes piden cita en la web o en la app, sin intercambiar mensajes.',
      },
      built: {
        from: 'All of it, on my own: a React web portal, a React Native mobile app and a Go backend. I designed the product, the UX and the end-to-end booking flow (service selection, time-slot availability, appointment confirmation), and I run deployment and operations.',
        text: 'Todo, en solitario: un portal web en React, una app móvil en React Native y un backend en Go. Diseñé el producto, la UX y todo el proceso de reserva (elección del servicio, horas disponibles, confirmación de la cita), y me encargo del despliegue y la operación.',
      },
      cvBullets: [
        {
          from: 'Side project that grew into a complete online booking platform for beauty and wellness services: a React web portal, a React Native mobile app and a Go backend',
          text: 'Proyecto personal que se ha convertido en una plataforma completa de reservas online para servicios de belleza y bienestar: portal web en React, app móvil en React Native y backend en Go',
        },
        {
          from: 'Responsible for all of it: product design, UX, frontend architecture, backend, deployment and operations',
          text: 'Me encargo de todo: diseño de producto, UX, arquitectura frontend, backend, despliegue y operación',
        },
        {
          from: 'Designed the end-to-end booking flow (service selection, time-slot availability, appointment confirmation) across web and mobile',
          text: 'Diseñé todo el proceso de reserva (servicio, horas disponibles, confirmación de la cita) en web y móvil',
        },
        {
          from: 'Build the web portal, mobile app and backend as a solo engineer by pairing Claude Code with written specs that drive implementation, testing and refactoring',
          text: 'Construyo en solitario el portal web, la app móvil y el backend con Claude Code y especificaciones escritas que guían la implementación, las pruebas y la refactorización',
        },
      ],
    },
    lessonberg: {
      role: { from: 'Sole owner and developer, side project', text: 'Proyecto propio, desarrollado en solitario' },
      status: { from: 'Live and free to use.', text: 'En funcionamiento y de uso gratuito.' },
      product: {
        from: 'A workspace for language tutors, built around its homework generator: AI writes the exercises for each lesson, and the answers are checked automatically. It also has a lesson calendar and storage for teaching files.',
        text: 'Un espacio de trabajo para profesores de idiomas, creado en torno a su generador de deberes: la IA escribe los ejercicios de cada clase y las respuestas se corrigen automáticamente. También tiene un calendario de clases y espacio para guardar materiales.',
      },
      built: {
        from: 'A TypeScript monorepo: a Vue 3 web app and a Hono API on PostgreSQL. The interface comes in English, Spanish, Ukrainian and Russian, and the project has its own GDPR record of processing and DPIA.',
        text: 'Un monorepo en TypeScript: una aplicación web en Vue 3 y una API en Hono sobre PostgreSQL. La interfaz está en inglés, español, ucraniano y ruso, y el proyecto cuenta con su propio registro de actividades de tratamiento y su evaluación de impacto, según el RGPD.',
      },
      cvBullets: [
        {
          from: 'AI homework generator for language tutors, with answer checking, a lesson calendar and file storage',
          text: 'Generador de deberes con IA para profesores de idiomas, con corrección automática, calendario y archivos',
        },
        {
          from: 'TypeScript monorepo with a Vue 3 web app and a Hono API on PostgreSQL',
          text: 'Monorepo en TypeScript con una aplicación web en Vue 3 y una API en Hono sobre PostgreSQL',
        },
        {
          from: 'Four interface languages (English, Spanish, Ukrainian, Russian), with a GDPR record of processing and a DPIA',
          text: 'Interfaz en inglés, español, ucraniano y ruso, con registro de tratamientos y evaluación de impacto (RGPD)',
        },
        {
          from: 'Responsible for all of it: product, design, frontend, backend and operations',
          text: 'Me encargo de todo: producto, diseño, frontend, backend y operación',
        },
      ],
    },
    twind: {
      role: { from: 'Senior frontend developer, CTAIMA', text: 'Senior Frontend Developer, CTAIMA' },
      product: {
        from: "CTAIMA's compliance platform that manages the relationship between client companies and their subcontractors.",
        text: 'La plataforma de cumplimiento normativo de CTAIMA, que gestiona la relación entre empresas cliente y sus subcontratas.',
      },
      cvBullets: [],
    },
    acteamo: {
      role: { from: 'Senior frontend developer, Datacave AG', text: 'Senior Frontend Developer, Datacave AG' },
      product: {
        from: 'A B2B productivity SaaS for task management, time tracking and project planning, used by around 100 client companies.',
        text: 'Un SaaS B2B de productividad para gestionar tareas, registrar horas y planificar proyectos, usado por unas 100 empresas cliente.',
      },
      cvBullets: [],
    },
  },
  labels: {
    Spain: 'España',
    'AI-assisted development': 'Desarrollo asistido por IA',
    'Frontend architecture': 'Arquitectura frontend',
    Performance: 'Rendimiento',
    Accessibility: 'Accesibilidad',
    Languages: 'Lenguajes',
    'Frameworks & State': 'Frameworks y estado',
    'Styling & Design': 'Estilos y diseño',
    'Build & Tooling': 'Build y herramientas',
    'Data & Integrations': 'Datos e integraciones',
    'AI-Assisted Development': 'Desarrollo asistido por IA',
    Practices: 'Prácticas',
    'Frontend Architecture': 'Arquitectura frontend',
    'Performance Optimisation (Core Web Vitals, bundle size)':
      'Optimización del rendimiento (Core Web Vitals, tamaño del bundle)',
    'Accessibility (WCAG)': 'Accesibilidad (WCAG)',
    'Incident Response (PagerDuty)': 'Respuesta a incidencias (PagerDuty)',
    Mentoring: 'Mentoría',
    "Master's Degree in Applied Mathematics": 'Máster en Matemáticas Aplicadas',
    'Zaporizhzhia National University': 'Universidad Nacional de Zaporiyia',
    English: 'Inglés',
    Spanish: 'Español',
    Ukrainian: 'Ucraniano',
    Russian: 'Ruso',
    Native: 'Lengua materna',
  },
  kept: [
    'Oleksandr Usenko', 'Valencia',
    // Technologies.
    'React', 'React Native', 'TypeScript', 'JavaScript', 'HTML5', 'CSS', 'SCSS', 'Go', 'TanStack', 'Vue 3', 'Vue 2/3',
    'Nuxt', 'Pinia', 'Vuex', 'Angular', 'NgRx', 'Tailwind CSS', 'Figma', 'Vite', 'Webpack', 'pnpm', 'Vitest',
    'React Testing Library', 'REST', 'WebSocket', 'Highcharts', 'Chart.js', 'Claude Code',
    // What the trade says in English.
    'Monorepos', 'GitHub Actions (CI/CD)', 'Testing', 'Spec-Driven Development (SDD)', 'Architecture Decision Records',
    'Code Review',
    // Levels of the European framework for languages.
    'C1', 'B1',
  ],
};
