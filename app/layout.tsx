import type { Metadata, Viewport } from 'next';
import { Vazirmatn, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const basePath = process.env.GITHUB_PAGES === 'true' ? '/zangban-call-blocker' : '';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0B1324',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'زنگ‌بان | زمان‌بندی هوشمند تماس و بوق اشغال',
  description:
    'وب‌اپ نصب‌شونده (PWA) و همراه اندرویدی رایگان برای انتخاب شماره‌ها از مخاطبین، تعیین بازه ساعت دستی و ارسال بوق اشغال خودکار.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'زنگ‌بان',
  },
  icons: {
    icon: `${basePath}/icon.svg`,
    apple: `${basePath}/apple-touch-icon.png`,
  },
  openGraph: {
    title: 'زنگ‌بان | زمان‌بندی هوشمند تماس و بوق اشغال',
    description:
      'انتخاب شماره از مخاطبین گوشی، تعیین ساعت دستی و همگام‌سازی رایگان با سرویس غربالگر تماس اندروید.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-sky-600/20 selection:text-sky-950"
      >
        {children}
      </body>
    </html>
  );
}
