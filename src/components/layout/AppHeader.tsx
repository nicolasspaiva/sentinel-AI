'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Bell, UserCircle, Languages } from 'lucide-react'; // Added Languages icon
import Link from 'next/link'; // Use standard Next.js Link
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage, type Locale } from '@/contexts/LanguageContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppHeader() {
  const t = useTranslation();
  const { locale, setLocale } = useLanguage();

  const changeLanguage = (newLocale: Locale) => {
    setLocale(newLocale);
    // No router push needed as language is managed via context and localStorage
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <div className="flex-1">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold md:text-base">
           <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-primary">
            <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
            <path d="M2 17l10 5 10-5"></path>
            <path d="M2 12l10 5 10-5"></path>
            <circle cx="12" cy="12" r="3" fill="currentColor" stroke="hsl(var(--background))" strokeWidth="1.5"></circle>
          </svg>
          <span className="text-xl font-bold text-foreground">{t('AppHeader.title')}</span>
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Languages className="h-5 w-5" />
              <span className="sr-only">{t('AppHeader.language')}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => changeLanguage('en')} disabled={locale === 'en'}>
              {t('AppHeader.english')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => changeLanguage('pt-BR')} disabled={locale === 'pt-BR'}>
              {t('AppHeader.portuguese')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon" className="rounded-full">
          <Bell className="h-5 w-5" />
          <span className="sr-only">{t('AppHeader.toggleNotifications')}</span>
        </Button>
        <Avatar className="h-9 w-9">
          <AvatarImage src="https://placehold.co/100x100.png" alt="User Avatar" data-ai-hint="person user" />
          <AvatarFallback>
            <UserCircle className="h-6 w-6" />
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
