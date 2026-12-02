export function rootDestination(value?: string, requestUrl?: string): string {
 const url = new URL(value || 'https://example.com/');
 if (url.protocol !== 'https:' || url.username || url.password || (requestUrl && url.hostname === new URL(requestUrl).hostname)) throw new Error('ROOT_REDIRECT_URL must be an external HTTPS URL without credentials.');
 return url.href;
}
