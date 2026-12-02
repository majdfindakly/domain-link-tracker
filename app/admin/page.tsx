import Dashboard from '../dashboard';
import { requireAdminUser } from '../admin-auth';
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
 const user = await requireAdminUser();
 return <Dashboard name={user.displayName} />;
}
