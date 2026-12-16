/**
 * Why a production build must stop, or undefined when it may go on. A dry run answers every visitor "Message sent"
 * and sends nothing, so it is for local work, tests and previews only. `astro.config.ts` calls this with the
 * build's environment; Vercel sets VERCEL_ENV to "production" for the live site.
 */
export function productionSettingsError(env: Record<string, string | undefined>): string | undefined {
  const dryRun = ['true', '1'].includes((env.CONTACT_DRY_RUN ?? '').trim().toLowerCase());
  if (env.VERCEL_ENV === 'production' && dryRun) {
    return 'CONTACT_DRY_RUN is on in a production build: every contact message would be dropped. Turn it off in Vercel.';
  }
  return undefined;
}
