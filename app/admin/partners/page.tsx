import {redirect} from 'next/navigation';
import {adminSession} from '@/lib/admin-auth';
import Dashboard from '../dashboard';
export const dynamic='force-dynamic';
export default async function Page(){const user=await adminSession();if(!user)redirect('/admin/login/');return <Dashboard user={user} initialTab="partners"/>;}
