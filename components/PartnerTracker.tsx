'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {preparePartnerTracking} from '@/lib/partners-client';
export default function PartnerTracker(){const path=usePathname();useEffect(()=>{void preparePartnerTracking();},[path]);return null;}
