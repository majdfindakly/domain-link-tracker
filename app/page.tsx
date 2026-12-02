import { redirect } from 'next/navigation';
import { env } from 'cloudflare:workers';
import { rootDestination } from '../lib/config';
export const dynamic = 'force-dynamic';
export default function Page() { redirect(rootDestination(env.ROOT_REDIRECT_URL)); }
