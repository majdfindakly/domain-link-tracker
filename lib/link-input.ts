import { z } from 'zod';

// Custom names and existing random IDs share one primary-key namespace.
export const linkIdPattern = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;
export const linkFields = z.object({
  title: z.string().trim().min(1).max(100),
  destination: z.string().url().max(2048),
});
export const createLinkInput = linkFields.extend({
  slug: z.string().trim().toLowerCase().refine(value => value === '' || linkIdPattern.test(value),
    'Use 3–64 letters, numbers, or hyphens; start and end with a letter or number.').optional(),
}).strict();
export const editLinkInput = linkFields.strict();

export function destinationUrl(destination: string, requestUrl: string): string {
  const url = new URL(destination);
  if (url.protocol !== 'https:' || url.username || url.password || url.hostname === new URL(requestUrl).hostname) {
    throw new Error('Use an external HTTPS destination without credentials.');
  }
  return url.href;
}
