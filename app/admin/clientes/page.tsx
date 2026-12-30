import {redirect} from 'next/navigation';
import {adminSession} from '@/lib/admin-auth';
import AdminClientProjects from '@/components/AdminClientProjects';
export const dynamic='force-dynamic';
export default async function Page(){if(!await adminSession())redirect('/admin/login/');return <AdminClientProjects/>;}
