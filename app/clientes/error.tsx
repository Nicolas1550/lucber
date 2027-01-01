'use client';
import RecoveryScreen from '@/components/RecoveryScreen';
export default function ErrorPage(props:{error:unknown;retry?:()=>void;reset?:()=>void}){return <RecoveryScreen {...props} area="clientes"/>}
