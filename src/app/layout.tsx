import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import { DEFAULT_THEME, THEMES } from '@/components/themes/theme.config';
import ThemeProvider from '@/components/themes/theme-provider';
import { cn } from '@/lib/utils';
import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { getAllowedRoutes } from '@/lib/auth/access';
import { getSession } from '@/lib/auth/session';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { NextIntlClientProvider } from 'next-intl';
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';
import '../styles/globals.css';

const MESSAGES: Record<Locale, Record<string, string>> = {
  zh: messagesZh,
  en: messagesEn,
  ja: messagesJa
};

const META_THEME_COLORS = {
  light: '#ffffff',
  dark: '#09090b'
};

const APP_TITLE_KEY = '纤检对照台 - 纤维成分与检测标准查询助手';
const APP_DESC_KEY = '按面料成分查询检测方法、标准号与检测路线，依据可追溯。';

async function currentLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get('NEXT_LOCALE')?.value;
  return isLocale(raw) ? raw : DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  const m = MESSAGES[locale];
  const title = m[APP_TITLE_KEY] ?? APP_TITLE_KEY;
  const description = m[APP_DESC_KEY] ?? APP_DESC_KEY;
  return {
    ...(process.env.NEXT_PUBLIC_APP_URL
      ? { metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL) }
      : {}),
    title: {
      default: title,
      template: `%s | ${m['纤检对照台'] ?? '纤检对照台'}`
    },
    description,
    openGraph: {
      title,
      description,
      siteName: m['纤检对照台'] ?? '纤检对照台',
      type: 'website',
      images: [
        {
          url: '/shadcn-dashboard.png',
          width: 3200,
          height: 1600,
          alt: m['纤检对照台首页'] ?? '纤检对照台首页'
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/shadcn-dashboard.png']
    }
  };
}

export const viewport: Viewport = {
  themeColor: META_THEME_COLORS.light
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const session = await getSession();
  const allowedRoutes = session ? await getAllowedRoutes(session.role) : [];
  const activeThemeValue = cookieStore.get('active_theme')?.value;
  const isValidTheme = THEMES.some((t) => t.value === activeThemeValue);
  const themeToApply = isValidTheme ? activeThemeValue! : DEFAULT_THEME;
  const locale = await currentLocale();
  const messages = MESSAGES[locale];
  const htmlLang = locale === 'zh' ? 'zh-CN' : locale;

  return (
    <html lang={htmlLang} suppressHydrationWarning data-theme={themeToApply}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                // Set meta theme color
                if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `
          }}
        />
      </head>
      <body
        className={cn(
          'bg-background overflow-x-hidden overscroll-none font-sans antialiased',
          fontVariables
        )}
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <NextTopLoader color='var(--primary)' showSpinner={false} />
          <NuqsAdapter>
            <ThemeProvider
              attribute='class'
              defaultTheme='system'
              enableSystem
              disableTransitionOnChange
              enableColorScheme
            >
              <Providers
                activeThemeValue={themeToApply}
                user={session}
                allowedRoutes={allowedRoutes}
              >
                <Toaster />
                {children}
              </Providers>
            </ThemeProvider>
          </NuqsAdapter>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
