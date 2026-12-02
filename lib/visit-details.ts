export type VisitDetails = {
 city: string | null; region: string | null; timezone: string | null;
 asn: number | null; network: string | null; browser: string; os: string; device: string; deviceName?: string;
 language: string | null; referrer: string | null;
};

export function browserDetails(agent: string | null) {
 const ua=agent || '';
 let browser='Unknown';
 for(const [name,pattern] of [
  ['Edge',/(?:Edg|EdgiOS|EdgA)\/([\d.]+)/],['Opera',/(?:OPR|OPiOS)\/([\d.]+)/],
  ['Samsung Internet',/SamsungBrowser\/([\d.]+)/],['Firefox',/(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Chrome',/(?:Chrome|CriOS)\/([\d.]+)/],['Safari',/Version\/([\d.]+).*Safari\//],
 ] as const) {const match=ua.match(pattern);if(match){browser=`${name} ${match[1]}`;break;}}
 const os=/iPad/.test(ua)?'iPadOS':/iPhone|iPod/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Windows NT 10/.test(ua)?'Windows 10 / 11':/Windows/.test(ua)?'Windows':/CrOS/.test(ua)?'ChromeOS':/Macintosh|Mac OS X/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Unknown';
 const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?'Tablet':/Mobile|iPhone|iPod/i.test(ua)?'Mobile':/Windows|Macintosh|X11|CrOS/.test(ua)?'Desktop':'Unknown';
 const deviceName=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/iPod/.test(ua)?'iPod touch':/Android/.test(ua)?(device==='Tablet'?'Android tablet':'Android phone'):/Windows/.test(ua)?'Windows PC':/CrOS/.test(ua)?'ChromeOS device':/Macintosh|Mac OS X/.test(ua)?'Mac':/Linux/.test(ua)?'Linux device':'Unknown device';
 return {browser,os,device,deviceName};
}

export function collectVisitDetails(request: Request, cf: Record<string,unknown> = {}): VisitDetails {
 const text=(value:unknown)=>typeof value==='string' && value.length ? value.slice(0,200) : null;
 let referrer: string|null=null;
 try {const url=new URL(request.headers.get('referer') || '');if(['https:','http:'].includes(url.protocol))referrer=url.hostname.slice(0,253);} catch {}
 const language=request.headers.get('accept-language')?.split(',')[0]?.split(';')[0]?.trim() || '';
 return {city:text(cf.city),region:text(cf.region),timezone:text(cf.timezone),
  asn:typeof cf.asn==='number' && Number.isSafeInteger(cf.asn)?cf.asn:null,network:text(cf.asOrganization),
  ...browserDetails(request.headers.get('user-agent')),
  language:/^[a-z]{1,8}(?:-[a-z0-9]{1,8})*$/i.test(language)?language:null,referrer};
}

export function readVisitDetails(raw:string|null): VisitDetails|null {
 try{return raw?JSON.parse(raw) as VisitDetails:null;}catch{return null;}
}
