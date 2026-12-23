'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthContext';

export default function LoginRoutePage() {
  const { authorized } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (authorized) router.replace('/');
  }, [authorized, router]);
  return null;
}