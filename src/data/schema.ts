import { z } from 'astro/zod';

const yearMonth = z.string().regex(/^\d{4}-\d{2}$/);
const text = z.string().min(1);

export const tierSchema = z.enum(['core', 'strong', 'working']);
export type Tier = z.infer<typeof tierSchema>;

export const openToSchema = z.enum(['full-time', 'b2b-contract']);
export type OpenTo = z.infer<typeof openToSchema>;

export const cvSchema = z.strictObject({
  identity: z.strictObject({
    name: text,
    role: text,
    stackLine: text,
    headline: text,
    summary: text,
    workAuthorization: text,
    email: z.email(),
    location: z.strictObject({
      city: text,
      country: text,
      countryCode: z.string().length(2),
      timezone: text,
      remoteNote: text,
    }),
    availability: z.strictObject({
      status: z.enum(['available-now', 'open', 'not-looking']),
      openTo: z.array(openToSchema).min(1),
    }),
    links: z.strictObject({
      linkedin: z.url(),
      github: z.url(),
      website: z.url(),
    }),
  }),
  experience: z.array(
    z.strictObject({
      id: text,
      company: text,
      companyNote: text.optional(),
      // On a role that is a product of Oleksandr's own, not a job: the project's id. Its link and its status are there.
      project: text.optional(),
      title: text,
      start: yearMonth,
      end: z.union([yearMonth, z.literal('present')]),
      location: text,
      stack: z.array(text),
      bullets: z.array(text),
    }),
  ),
  projects: z.array(
    z.strictObject({
      id: text,
      name: text,
      // The product's own site: every project, side or work, is named after its product and links to it.
      url: z.url(),
      role: text,
      // Where a product stands (a side project's beta, say). Work products leave it out.
      status: text.optional(),
      stack: z.array(text),
      // What the product is and who it serves.
      product: text,
      // The home page shows what was built on a side project only: Experience tells the work projects'. It shows no
      // outcome. Both stay in the data, as facts of the project.
      built: text,
      outcome: text,
      cvBullets: z.array(text),
      showOnCv: z.boolean(),
      // In order, each done or not, worded only from what the project already says. Fantasy mode's raid bosses.
      milestones: z.array(z.strictObject({ id: text, label: text, done: z.boolean() })).min(1),
    }),
  ),
  skillTags: z.array(z.strictObject({ name: text, tier: tierSchema })),
  skillGroups: z.array(z.strictObject({ label: text, items: z.array(text) })),
  education: z.array(z.strictObject({ degree: text, institution: text, year: text })),
  languages: z.array(z.strictObject({ name: text, level: text })),
});

export type Cv = z.infer<typeof cvSchema>;
