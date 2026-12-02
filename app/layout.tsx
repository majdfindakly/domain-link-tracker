import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Domain Link Tracker', description: 'Branded links and private visit analytics.', robots: { index: false, follow: false } };
export default function Layout({children}: {children: React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
