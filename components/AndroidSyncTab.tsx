'use client';

import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldAlert,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  createSyncBundle,
  parseSyncBundle,
  type ContactBlockRule,
} from '@/lib/call-rules';

interface AndroidSyncTabProps {
  ownerName: string;
  rules: ContactBlockRule[];
  onImportRules: (imported: ContactBlockRule[]) => void;
}

const KOTLIN_PREVIEW = `class CallGuardScreeningService : CallScreeningService() {
  override fun onScreenCall(callDetails: Call.Details) {
    val rawNumber = callDetails.handle?.schemeSpecificPart ?: ""
    val normalized = PhoneNormalizer.normalize(rawNumber)
    val shouldReject = RuleMatcher.isBlockedNow(applicationContext, normalized)

    val response = CallResponse.Builder()
      .setDisallowCall(shouldReject)
      .setRejectCall(shouldReject) // Caller hears busy signal
      .setSkipCallLog(false)
      .setSkipNotification(shouldReject)
      .build()

    respondToCall(callDetails, response)
  }
}`;

export default function AndroidSyncTab({
  ownerName,
  rules,
  onImportRules,
}: AndroidSyncTabProps) {
  const [copiedJson, setCopiedJson] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function downloadJsonSync() {
    const bundle = createSyncBundle(ownerName, rules);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zangban-rules.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setErrorMsg(null);
    setStatusMsg('فایل zangban-rules.json آماده و دانلود شد.');
  }

  async function copySyncJson() {
    try {
      const bundle = createSyncBundle(ownerName, rules);
      await navigator.clipboard.writeText(JSON.stringify(bundle));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setErrorMsg('امکان کپی خودکار در کلیپ‌بورد وجود نداشت.');
    }
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseSyncBundle(text);
        onImportRules(parsed);
        setErrorMsg(null);
        setStatusMsg(`${parsed.length} قانون از فایل با موفقیت بارگذاری شد.`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'فایل قوانین معتبر نیست.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
      {/* Sync Controls Card */}
      <div className="lg:col-span-6 min-w-0 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              همگام‌سازی رایگان با اپلیکیشن اندروید
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              تنظیمات شماره‌ها و ساعات مسدودسازی را با یک کلیک به‌صورت فایل سبک{' '}
              <span dir="ltr" className="font-mono">zangban-rules.json</span> دریافت
              کنید و در اپ اندروید وارد نمایید.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={downloadJsonSync}
            className="min-h-[46px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>دانلود فایل قوانین ({rules.length})</span>
          </button>

          <button
            type="button"
            onClick={copySyncJson}
            className="min-h-[46px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedJson ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>کد قوانین کپی شد</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>کپی متن قوانین JSON</span>
              </>
            )}
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            بازیابی نسخه پشتیبان یا فایل ارسالی از گوشی:
          </span>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>بارگذاری فایل قوانین</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            {errorMsg}
          </p>
        )}

        {/* Step-by-Step Android Activation Guide */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>نحوه فعال‌سازی بوق اشغال واقعی روی گوشی اندروید</span>
          </h3>
          <ol className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-decimal pr-4">
            <li>
              سورس کامل پروژه اندروید (<span dir="ltr" className="font-mono">android-app/</span>) را
              در Android Studio باز کرده و خروجی APK رایگان بگیرید.
            </li>
            <li>
              پس از نصب روی گوشی، دکمه <strong>«فعال‌سازی غربالگر تماس پیش‌فرض»</strong> را
              تأیید کنید (<span dir="ltr" className="font-mono">ROLE_CALL_SCREENING</span>).
            </li>
            <li>
              فایل <span dir="ltr" className="font-mono">zangban-rules.json</span> را درون اپ
              اندروید وارد کنید یا همان‌جا شماره را از مخاطبین برگزینید.
            </li>
            <li>
              از این لحظه حتی با صفحه خاموش گوشی، تماس در بازه تعیین‌شده رد شده و بوق اشغال
              پخش می‌شود.
            </li>
          </ol>
        </div>
      </div>

      {/* Native Android Kotlin Source Reference */}
      <div className="lg:col-span-6 min-w-0 bg-[#0B1324] text-white border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-sky-400">
              معماری نیتیو اندروید (Kotlin + Jetpack Compose)
            </p>
            <h3 className="text-base font-bold mt-0.5">
              سرویس غربالگر تماس واقعی اندروید (Android 7+)
            </h3>
          </div>
          <a
            href="https://github.com/amiraliSite/zangban-call-blocker/tree/main/android-app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <span>سورس اندروید در گیت‌هاب</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          این سرویس بدون نیاز به روت و بدون اشتراک پولی روی سیستم‌عامل اندروید ثبت می‌شود
          و هنگام دریافت تماس با چک‌کردن ساعت دستی، فرمان{' '}
          <span dir="ltr" className="font-mono text-sky-300">setRejectCall(true)</span>{' '}
          را اجرا می‌کند.
        </p>

        <pre
          dir="ltr"
          className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-[11px] sm:text-xs font-mono text-slate-100 overflow-x-auto max-w-full leading-relaxed"
        >
          <code>{KOTLIN_PREVIEW}</code>
        </pre>
      </div>
    </div>
  );
}
