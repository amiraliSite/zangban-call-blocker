'use client';

import { useState } from 'react';
import { CheckCircle2, Clock, PhoneCall, PhoneOff, Play, Trash2 } from 'lucide-react';
import {
  PERSIAN_DAYS,
  evaluateIncomingCall,
  formatPhoneDisplay,
  type CallSimulationLog,
  type ContactBlockRule,
} from '@/lib/call-rules';

interface CallSimulatorProps {
  rules: ContactBlockRule[];
  logs: CallSimulationLog[];
  onAddLog: (entry: CallSimulationLog) => void;
  onClearLogs: () => void;
}

export default function CallSimulator({
  rules,
  logs,
  onAddLog,
  onClearLogs,
}: CallSimulatorProps) {
  const [testPhone, setTestPhone] = useState(
    rules[0]?.phoneNumber ?? '09123456789'
  );
  const [testTime, setTestTime] = useState('15:15');
  const [testDay, setTestDay] = useState<number>(() => new Date().getDay());
  const [lastResult, setLastResult] = useState<ReturnType<
    typeof evaluateIncomingCall
  > | null>(null);

  function setNow() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setTestTime(`${hh}:${mm}`);
    setTestDay(now.getDay());
  }

  function handleRunTest(e: React.FormEvent) {
    e.preventDefault();
    const res = evaluateIncomingCall(testPhone, rules, testTime, testDay);
    setLastResult(res);

    if (res.normalizedNumber) {
      onAddLog({
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `log_${Date.now()}`,
        callerPhone: res.normalizedNumber,
        callerName: res.matchedRule?.contactName ?? 'شماره ناشناس',
        checkedTime: testTime,
        checkedDay: testDay,
        blocked: res.blocked,
        reason: res.reason,
        timestamp: new Date().toLocaleTimeString('fa-IR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
      {/* Test Input Controls */}
      <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="space-y-1 border-b border-slate-100 pb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            تست و شبیه‌ساز تماس ورودی
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            دقیقاً بررسی کنید اگر شماره خاصی در ساعت مشخصی زنگ بزند چه پاسخی از
            سرویس غربالگر اندروید می‌گیرد.
          </p>
        </div>

        {rules.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              انتخاب سریع از لیست قوانین شما:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {rules.slice(0, 5).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTestPhone(r.phoneNumber)}
                  className="px-3 min-h-[34px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  {r.contactName}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleRunTest} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="sim-phone"
              className="text-xs font-semibold text-slate-700 block"
            >
              شماره تماس‌گیرنده
            </label>
            <input
              id="sim-phone"
              type="tel"
              required
              dir="ltr"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="09123456789"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sim-time"
                  className="text-xs font-semibold text-slate-700"
                >
                  ساعت تماس
                </label>
                <button
                  type="button"
                  onClick={setNow}
                  className="text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  ساعت الان
                </button>
              </div>
              <input
                id="sim-time"
                type="time"
                required
                value={testTime}
                onChange={(e) => setTestTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sim-day"
                className="text-xs font-semibold text-slate-700 block"
              >
                روز هفته
              </label>
              <select
                id="sim-day"
                value={testDay}
                onChange={(e) => setTestDay(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                {PERSIAN_DAYS.map((d) => (
                  <option key={d.day} value={d.day}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>بررسی نتیجه تماس در این ساعت</span>
          </button>
        </form>
      </div>

      {/* Simulation Outcome + History */}
      <div className="lg:col-span-7 min-w-0 space-y-5">
        {lastResult ? (
          <div
            className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
              lastResult.blocked
                ? 'bg-rose-950 text-white border-rose-800'
                : 'bg-emerald-950 text-white border-emerald-800'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    lastResult.blocked
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {lastResult.blocked ? (
                    <PhoneOff className="w-5 h-5" />
                  ) : (
                    <PhoneCall className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-300 block">
                    پاسخ سیستم غربالگر تماس اندروید
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold">
                    {lastResult.blocked
                      ? 'رد فوری تماس — پخش بوق اشغال'
                      : 'برقراری عادی تماس (زنگ گوشی)'}
                  </h3>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {lastResult.reason}
            </p>

            <div
              dir="ltr"
              className="rounded-xl bg-slate-950/70 border border-white/10 p-3.5 font-mono text-xs text-sky-300 overflow-x-auto"
            >
              {lastResult.blocked
                ? `CallResponse(disallowCall = true, rejectCall = true, skipNotification = true) // ${lastResult.normalizedNumber}`
                : `CallResponse(disallowCall = false, rejectCall = false) // ${lastResult.normalizedNumber}`}
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 space-y-2">
            <p className="text-xs font-semibold text-sky-400">آماده بررسی</p>
            <h3 className="text-base sm:text-lg font-bold">
              روی «بررسی نتیجه تماس در این ساعت» بزنید
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              نتیجه دقیق تطبیق شماره نرمال‌سازی‌شده (+۹۸ / ۰۹) و بازه ساعت در همین بخش
              نمایش داده می‌شود.
            </p>
          </div>
        )}

        {/* Recent Simulation Log */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              تاریخچه تست‌های اخیر
            </h3>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>پاک کردن</span>
              </button>
            )}
          </div>

          {logs.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-500 py-4 text-center">
              هنوز تستی ثبت نشده است.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((item) => {
                const dayName =
                  PERSIAN_DAYS.find((d) => d.day === item.checkedDay)?.label ?? '';
                return (
                  <div
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.blocked ? (
                        <PhoneOff className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 ml-2">
                          {item.callerName}
                        </span>
                        <span dir="ltr" className="font-mono text-slate-500">
                          {formatPhoneDisplay(item.callerPhone)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-slate-500 tabular-nums shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {dayName} {item.checkedTime}
                      </span>
                      <span
                        className={`font-bold ${
                          item.blocked ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {item.blocked ? 'بوق اشغال' : 'زنگ عادی'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
