import {redirect} from 'next/navigation';
import {adminSession} from '@/lib/admin-auth';
import Login from './login';
export const dynamic='force-dynamic';
export default async function Page(){if(await adminSession())redirect('/admin/');return <Login/>;}
