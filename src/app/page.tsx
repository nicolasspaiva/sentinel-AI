'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation'; // Use from next/navigation
import { useTranslation } from '@/hooks/useTranslation';

export default function HomePage() {
  const router = useRouter();
  const t = useTranslation();

  useEffect(() => {
    router.replace('/dashboard'); // No locale prefix needed anymore
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center">
      <p>{t('Loading.text')}</p>
    </div>
  );
}
