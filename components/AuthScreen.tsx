'use client';

import { useState } from 'react';
import { Lock, LogIn, ShieldCheck, Smartphone, UserPlus } from 'lucide-react';
import {
  loginAccount,
  loginDemoAccount,
  registerAccount,
  type AuthSession,
} from '@/lib/auth-store';
import PWAInstallButton from '@/components/PWAInstallButton';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const session =
        mode === 'register'
          ? await registerAccount({ fullName, identifier, password })
          : await loginAccount({ identifier, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ورود به حساب.');
    } finally {
      setBusy(false);
    }
  }

  function handleDemo() {
    const session = loginDemoAccount();
    onAuthenticated(session);
  }

  return (
    <div className="min-h-screen bg-[#0B1324] text-white flex flex-col justify-between">
      <header className="border-b border-slate-800/80 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap">
            زنگ‌بان
          </span>
        </div>
        <PWAInstallButton compact darkSurface />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-4xl grid lg:grid-cols-12 gap-8 items-center min-w-0">
          {/* Pitch & Capabilities Summary */}
          <div className="lg:col-span-6 min-w-0 space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-sky-400">
              وب‌اپ نصب‌شونده PWA + سرویس غربالگر تماس اندروید · ۱۰۰٪ رایگان
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-[1.3]">
              ارسال بوق اشغال خودکار برای مخاطبین در ساعات تعیین‌شده
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              شماره‌های دلخواه را از مخاطبین گوشی انتخاب کنید، بازه ساعت و روزهای هفته را
              دستی تنظیم کنید و فایل همگام‌سازی را روی اپ اندروید اجرا کنید تا در زمان
              ممنوعه برای تماس‌گیرنده بوق اشغال پخش شود.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <span className="font-bold text-white block">بدون هزینه سرور</span>
                <span>ذخیره امن و رایگان روی دستگاه و همگام‌سازی JSON</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <span className="font-bold text-white block">کد نیتیو اندروید</span>
                <span>مجهز به CallScreeningService برای رد فوری تماس</span>
              </div>
            </div>
          </div>

          {/* Login / Register Card */}
          <div className="lg:col-span-6 min-w-0">
            <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-6 shadow-xl">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[42px] text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ورود به حساب
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`min-h-[42px] text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ثبت‌نام رایگان
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="auth-fullname"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      نام و نام خانوادگی
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="مثلاً: علی محمدی"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-identifier"
                    className="text-xs font-semibold text-slate-700 block"
                  >
                    شماره موبایل یا ایمیل
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    required
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="09123456789"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 font-mono text-left focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-semibold text-slate-700 block"
                  >
                    رمز عبور
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                {error && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {mode === 'register' ? (
                    <>
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>ساخت حساب و ورود</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>ورود به پنل زمان‌بندی</span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <button
                  type="button"
                  onClick={handleDemo}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>ورود سریع با حساب آزمایشی (با قوانین نمونه)</span>
                </button>

                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 text-center">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>اطلاعات رمزنگاری‌شده روی مرورگر شما نگهداری می‌شود.</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
