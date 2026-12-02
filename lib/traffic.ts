export type Traffic = 'likely_browser' | 'automated' | 'unknown';

// Classification is a reporting heuristic, not an authentication boundary.
export function classifyTraffic(agent: string | null, headers?: Headers): Traffic {
 const purpose = `${headers?.get('purpose') || ''} ${headers?.get('sec-purpose') || ''} ${headers?.get('x-purpose') || ''}`;
 if (/prefetch|prerender|preview/i.test(purpose)) return 'automated';
 if (!agent?.trim()) return 'unknown';
 if (/bot\b|crawler|spider|facebookexternalhit|facebot|slackbot|discordbot|twitterbot|telegrambot|whatsapp|skypeuripreview|linkpreview|headlesschrome|google-inspectiontool|bingpreview|embedly|iframely|vkshare|pinterest|preview/i.test(agent)) return 'automated';
 if (/Mozilla\/5\.0/.test(agent) && /Firefox\/|Chrome\/|Safari\/|Edg\//.test(agent)) return 'likely_browser';
 return 'unknown';
}

export function reportedTraffic(traffic: string, agent: string | null): Traffic {
 return traffic === 'likely_browser' || traffic === 'automated' || traffic === 'unknown'
  ? traffic : classifyTraffic(agent);
}
