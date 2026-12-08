import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const basePath = process.env.GITHUB_PAGES === 'true' ? '/zangban-call-blocker' : '';
const rootScope = basePath ? `${basePath}/` : '/';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: rootScope,
    name: 'زنگ‌بان — مدیریت زمان‌بندی تماس و بوق اشغال',
    short_name: 'زنگ‌بان',
    description:
      'وب‌اپ و اپلیکیشن اندرویدی کاملاً رایگان برای مسدودسازی زمان‌بندی‌شده مخاطبین و ارسال خودکار بوق اشغال در ساعات دلخواه.',
    start_url: rootScope,
    scope: rootScope,
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#0B1324',
    lang: 'fa',
    dir: 'rtl',
    icons: [
      {
        src: `${basePath}/pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}/pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}/pwa-maskable-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
