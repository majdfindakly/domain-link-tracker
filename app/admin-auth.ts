import { headers } from 'next/headers';
import { env } from 'cloudflare:workers';
import { validAdmin } from '../lib/admin-auth';
export async function getAdminUser() {
 const h=await headers();
 return await validAdmin(h.get('authorization'),env.ADMIN_PASSWORD) ? {userId:'owner',displayName:'Admin'} : null;
}
export async function requireAdminUser() {
 const user=await getAdminUser(); if(!user) throw new Error('Admin authentication required');
 return user;
}

