'use client';

import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export default function PWAInstallButton({
  compact = false,
  darkSurface = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
      return;
    }
    setShowGuide(true);
  }

  const btnStyle = darkSurface
    ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
    : 'bg-slate-900 text-white hover:bg-slate-800';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${btnStyle} ${
          compact ? 'px-3 min-h-[38px] text-xs' : 'px-4 min-h-[44px] text-xs sm:text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'نصب اپ' : 'نصب وب‌اپ روی موبایل'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب برنامه"
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  نصب «زنگ‌بان» روی گوشی یا دسکتاپ
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن راهنمای نصب"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-decimal pr-5">
                <li>
                  در مرورگر <strong>Safari</strong> دکمه{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-sky-700">
                    <Share className="w-3.5 h-3.5" />
                    اشتراک‌گذاری (Share)
                  </span>{' '}
                  را لمس کنید.
                </li>
                <li>
                  به پایین اسکرول کرده و گزینه{' '}
                  <strong>Add to Home Screen</strong> را بزنید.
                </li>
                <li>در گوشه بالا <strong>Add</strong> را تأیید کنید.</li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-700 leading-relaxed list-decimal pr-5">
                <li>
                  لینک سایت را مستقیماً در مرورگر <strong>Chrome اندروید</strong>{' '}
                  باز کنید.
                </li>
                <li>
                  منوی سه‌نقطه بالا (<span dir="ltr">⋮</span>) را بزنید و گزینه{' '}
                  <strong>Install app / Add to Home screen</strong> را انتخاب کنید.
                </li>
                <li>
                  برای مسدودسازی واقعی تماس سیم‌کارت (بوق اشغال)، از بخش{' '}
                  <strong>اندروید</strong> نسخه نیتیو اندروید را نصب و همگام کنید.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
