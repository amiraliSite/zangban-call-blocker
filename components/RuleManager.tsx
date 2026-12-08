'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Contact,
  Edit3,
  FileUp,
  PhoneOff,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ALL_DAYS,
  PERSIAN_DAYS,
  formatPhoneDisplay,
  normalizePhoneNumber,
  type ContactBlockRule,
} from '@/lib/call-rules';

interface RuleManagerProps {
  rules: ContactBlockRule[];
  onSaveRules: (next: ContactBlockRule[]) => void;
  focusAddForm?: boolean;
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (
      properties: string[],
      options?: { multiple?: boolean }
    ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
  };
}

function parseVcfContacts(vcfText: string): Array<{ name: string; phone: string }> {
  const cards = vcfText.split(/BEGIN:VCARD/i).slice(1);
  const results: Array<{ name: string; phone: string }> = [];

  for (const card of cards) {
    const fnMatch = card.match(/^FN[^:]*:(.+)$/im);
    const telMatch = card.match(/^TEL[^:]*:(.+)$/im);
    if (telMatch && telMatch[1]) {
      const phone = telMatch[1].trim();
      const name = fnMatch?.[1]?.trim() || 'مخاطب دفترچه تلفن';
      if (normalizePhoneNumber(phone).length >= 5) {
        results.push({ name, phone });
      }
    }
  }
  return results;
}

export default function RuleManager({
  rules,
  onSaveRules,
  focusAddForm = false,
}: RuleManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('17:00');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([...ALL_DAYS]);
  const [note, setNote] = useState('');
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'paused'>('all');

  const vcfInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedPreview = useMemo(
    () => normalizePhoneNumber(phoneNumber),
    [phoneNumber]
  );

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (statusFilter === 'enabled' && !r.enabled) return false;
      if (statusFilter === 'paused' && r.enabled) return false;
      if (!q) return true;
      return (
        r.contactName.toLowerCase().includes(q) ||
        r.phoneNumber.includes(q) ||
        r.normalizedNumber.includes(q)
      );
    });
  }, [rules, searchQuery, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setContactName('');
    setPhoneNumber('');
    setStartTime('14:00');
    setEndTime('17:00');
    setDaysOfWeek([...ALL_DAYS]);
    setNote('');
    setFormError(null);
  }

  function toggleDay(dayNum: number) {
    setDaysOfWeek((prev) => {
      if (prev.includes(dayNum)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayNum) : prev;
      }
      return [...prev, dayNum];
    });
  }

  async function handlePickDeviceContacts() {
    setFormError(null);
    setFormMsg(null);

    const nav = navigator as NavigatorWithContacts;
    if (nav.contacts && typeof nav.contacts.select === 'function') {
      try {
        const picked = await nav.contacts.select(['name', 'tel'], {
          multiple: true,
        });
        if (!picked || picked.length === 0) return;

        if (picked.length === 1) {
          const first = picked[0];
          const tel = first.tel?.[0] ?? '';
          const name = first.name?.[0] ?? 'مخاطب گوشی';
          setContactName(name);
          setPhoneNumber(tel);
          setFormMsg(`شماره «${name}» از مخاطبین گوشی وارد فرم شد.`);
          return;
        }

        // Batch add multiple selected phone contacts with currently selected hours
        const newRules: ContactBlockRule[] = [];
        for (const c of picked) {
          const rawTel = c.tel?.[0];
          if (!rawTel) continue;
          const norm = normalizePhoneNumber(rawTel);
          if (!norm) continue;
          newRules.push({
            id: crypto.randomUUID(),
            contactName: c.name?.[0] || 'مخاطب گوشی',
            phoneNumber: rawTel,
            normalizedNumber: norm,
            startTime,
            endTime,
            daysOfWeek: [...daysOfWeek],
            action: 'REJECT_BUSY',
            enabled: true,
            note: 'افزوده‌شده مستقیم از مخاطبین گوشی',
            createdAt: new Date().toISOString(),
          });
        }

        if (newRules.length > 0) {
          onSaveRules([...newRules, ...rules]);
          setFormMsg(`${newRules.length} مخاطب با بازه ${startTime} تا ${endTime} اضافه شد.`);
        }
        return;
      } catch {
        setFormError('دسترسی به لیست مخاطبین لغو شد یا در این مرورگر مجاز نبود.');
        return;
      }
    }

    // Fallback: open vCard (.vcf) phonebook file picker supported everywhere
    vcfInputRef.current?.click();
  }

  function handleVcfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseVcfContacts(content);
      if (parsed.length === 0) {
        setFormError('شماره‌ای داخل فایل vCard (.vcf) پیدا نشد.');
        return;
      }
      if (parsed.length === 1) {
        setContactName(parsed[0].name);
        setPhoneNumber(parsed[0].phone);
        setFormMsg(`مخاطب «${parsed[0].name}» وارد فرم شد؛ ساعت را تنظیم و ذخیره کنید.`);
      } else {
        const importedRules: ContactBlockRule[] = parsed.map((p) => ({
          id: crypto.randomUUID(),
          contactName: p.name,
          phoneNumber: p.phone,
          normalizedNumber: normalizePhoneNumber(p.phone),
          startTime,
          endTime,
          daysOfWeek: [...daysOfWeek],
          action: 'REJECT_BUSY',
          enabled: true,
          note: 'واردشده از فایل مخاطبین (.vcf)',
          createdAt: new Date().toISOString(),
        }));
        onSaveRules([...importedRules, ...rules]);
        setFormMsg(`${importedRules.length} مخاطب از فایل دفترچه تلفن اضافه شد.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleSubmitRule(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormMsg(null);

    const norm = normalizePhoneNumber(phoneNumber);
    if (norm.length < 5) {
      setFormError('لطفاً یک شماره تماس معتبر وارد کنید (مثلاً 09123456789).');
      return;
    }

    const cleanName = contactName.trim() || 'مخاطب زمان‌بندی‌شده';

    if (editingId) {
      const updated = rules.map((r) =>
        r.id === editingId
          ? {
              ...r,
              contactName: cleanName,
              phoneNumber: phoneNumber.trim(),
              normalizedNumber: norm,
              startTime,
              endTime,
              daysOfWeek: [...daysOfWeek],
              note: note.trim() || undefined,
            }
          : r
      );
      onSaveRules(updated);
      setFormMsg(`قانون «${cleanName}» به‌روزرسانی شد.`);
      resetForm();
      return;
    }

    const created: ContactBlockRule = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rule_${Date.now()}`,
      contactName: cleanName,
      phoneNumber: phoneNumber.trim(),
      normalizedNumber: norm,
      startTime,
      endTime,
      daysOfWeek: [...daysOfWeek],
      action: 'REJECT_BUSY',
      enabled: true,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveRules([created, ...rules]);
    setFormMsg(`شماره «${cleanName}» برای بوق اشغال بین ${startTime} تا ${endTime} ثبت شد.`);
    resetForm();
  }

  function startEdit(rule: ContactBlockRule) {
    setEditingId(rule.id);
    setContactName(rule.contactName);
    setPhoneNumber(rule.phoneNumber);
    setStartTime(rule.startTime);
    setEndTime(rule.endTime);
    setDaysOfWeek([...rule.daysOfWeek]);
    setNote(rule.note ?? '');
    setFormMsg(null);
    setFormError(null);
  }

  function toggleEnabled(id: string) {
    onSaveRules(
      rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }

  function deleteRule(id: string) {
    onSaveRules(rules.filter((r) => r.id !== id));
    if (editingId === id) resetForm();
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
      {/* Add / Edit Contact & Time Schedule Form */}
      <div
        className={`lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 ${
          focusAddForm ? 'ring-2 ring-sky-500/30' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {editingId ? 'ویرایش بازه تماس' : 'افزودن شماره و بازه ساعت'}
            </h2>
            <p className="text-xs text-slate-500">
              در ساعت مشخص‌شده تماس رد و بوق اشغال پخش می‌شود
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              انصراف
            </button>
          )}
        </div>

        {/* Native Phone Contact Picker + vCard Fallback */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handlePickDeviceContacts}
            className="min-h-[44px] px-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Contact className="w-4 h-4 text-sky-700 shrink-0" />
            <span>انتخاب از مخاطبین گوشی</span>
          </button>

          <button
            type="button"
            onClick={() => vcfInputRef.current?.click()}
            className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4 text-slate-600 shrink-0" />
            <span>ایمپورت فایل دفترچه (.vcf)</span>
          </button>

          <input
            ref={vcfInputRef}
            type="file"
            accept=".vcf,text/vcard"
            onChange={handleVcfUpload}
            className="hidden"
          />
        </div>

        <form onSubmit={handleSubmitRule} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="rule-name"
              className="text-xs font-semibold text-slate-700 block"
            >
              نام مخاطب
            </label>
            <input
              id="rule-name"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="مثلاً: مدیر فروش یا همکار"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="rule-phone"
                className="text-xs font-semibold text-slate-700"
              >
                شماره تلفن
              </label>
              {normalizedPreview && (
                <span dir="ltr" className="font-mono text-[11px] text-sky-700 tabular-nums">
                  {formatPhoneDisplay(normalizedPreview)}
                </span>
              )}
            </div>
            <input
              id="rule-phone"
              type="tel"
              required
              dir="ltr"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="09123456789"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 text-left focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="rule-start"
                className="text-xs font-semibold text-slate-700 block"
              >
                از ساعت
              </label>
              <input
                id="rule-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="rule-end"
                className="text-xs font-semibold text-slate-700 block"
              >
                تا ساعت
              </label>
              <input
                id="rule-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              روزهای فعال در هفته
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {PERSIAN_DAYS.map((d) => {
                const active = daysOfWeek.includes(d.day);
                return (
                  <button
                    key={d.day}
                    type="button"
                    aria-label={d.label}
                    aria-pressed={active}
                    onClick={() => toggleDay(d.day)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="rule-note"
              className="text-xs font-semibold text-slate-700 block"
            >
              توضیح (اختیاری)
            </label>
            <input
              id="rule-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: تایم استراحت یا کلاس"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}
          {formMsg && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              {formMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>
              {editingId ? 'ذخیره تغییرات قانون' : 'ثبت زمان‌بندی بوق اشغال'}
            </span>
          </button>
        </form>
      </div>

      {/* Rules List & Filtering */}
      <div className="lg:col-span-7 min-w-0 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو بر اساس نام یا شماره..."
              className="w-full min-h-[42px] pr-10 pl-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
            {(
              [
                ['all', 'همه'],
                ['enabled', 'فعال'],
                ['paused', 'متوقف'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`px-3 min-h-[34px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  statusFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredRules.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <PhoneOff className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {rules.length === 0
                ? 'هنوز شماره‌ای زمان‌بندی نشده است'
                : 'موردی با این فیلتر پیدا نشد'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {rules.length === 0
                ? 'از فرم کنار صفحه شماره مورد نظر را از مخاطبین گوشی انتخاب کنید یا دستی وارد نمایید تا در ساعات مشخص‌شده بوق اشغال بخورد.'
                : 'عبارت جستجو یا فیلتر وضعیت را تغییر دهید.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRules.map((rule) => {
              const activeDayNames = PERSIAN_DAYS.filter((d) =>
                rule.daysOfWeek.includes(d.day)
              ).map((d) => d.shortLabel);

              return (
                <article
                  key={rule.id}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 space-y-3.5 transition-opacity min-w-0 ${
                    rule.enabled
                      ? 'border-slate-200'
                      : 'border-slate-200 opacity-65'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            rule.enabled ? 'text-rose-700' : 'text-slate-500'
                          }`}
                        >
                          {rule.enabled ? (
                            <>
                              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
                              <span>فعال · بوق اشغال</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>موقتاً متوقف</span>
                            </>
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-mono text-slate-700 tabular-nums">
                          {formatPhoneDisplay(rule.normalizedNumber)}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 truncate">
                        {rule.contactName}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleEnabled(rule.id)}
                        className={`px-3 min-h-[38px] text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                          rule.enabled
                            ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {rule.enabled ? 'توقف موقت' : 'فعال‌سازی'}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(rule)}
                        aria-label="ویرایش قانون"
                        className="w-9 h-9 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteRule(rule.id)}
                        aria-label="حذف قانون"
                        className="w-9 h-9 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                      <span>
                        بازه مسدودسازی: {rule.startTime} تا {rule.endTime}
                      </span>
                    </div>

                    <span className="text-slate-500">
                      روزها:{' '}
                      <strong className="text-slate-800">
                        {activeDayNames.length === 7
                          ? 'همه روزهای هفته'
                          : activeDayNames.join(' · ')}
                      </strong>
                    </span>
                  </div>

                  {rule.note && (
                    <p className="text-xs text-slate-500">{rule.note}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
