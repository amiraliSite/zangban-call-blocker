'use client';

import { useEffect, useState } from 'react';
import {
  LogOut,
  PhoneCall,
  PhoneOff,
  PlusCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  getCurrentSession,
  loadCallLogs,
  loadUserRules,
  logoutAccount,
  saveCallLogs,
  saveUserRules,
  type AuthSession,
} from '@/lib/auth-store';
import type { CallSimulationLog, ContactBlockRule } from '@/lib/call-rules';
import AuthScreen from '@/components/AuthScreen';
import RuleManager from '@/components/RuleManager';
import CallSimulator from '@/components/CallSimulator';
import AndroidSyncTab from '@/components/AndroidSyncTab';
import PWAInstallButton from '@/components/PWAInstallButton';
import OfflineIndicator from '@/components/OfflineIndicator';

type WorkspaceTab = 'rules' | 'add' | 'simulator' | 'android';

export default function ZangBanApp() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [rules, setRules] = useState<ContactBlockRule[]>([]);
  const [logs, setLogs] = useState<CallSimulationLog[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('rules');

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const current = getCurrentSession();
      if (current) {
        setSession(current);
        setRules(loadUserRules(current.userId));
        setLogs(loadCallLogs(current.userId));
      }
      setHydrated(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  function handleAuthenticated(nextSession: AuthSession) {
    setSession(nextSession);
    setRules(loadUserRules(nextSession.userId));
    setLogs(loadCallLogs(nextSession.userId));
    setActiveTab('rules');
  }

  function handleLogout() {
    logoutAccount();
    setSession(null);
    setRules([]);
    setLogs([]);
  }

  function handleUpdateRules(nextRules: ContactBlockRule[]) {
    setRules(nextRules);
    if (session) {
      saveUserRules(session.userId, nextRules);
    }
  }

  function handleAddLog(entry: CallSimulationLog) {
    const nextLogs = [entry, ...logs].slice(0, 25);
    setLogs(nextLogs);
    if (session) {
      saveCallLogs(session.userId, nextLogs);
    }
  }

  function handleClearLogs() {
    setLogs([]);
    if (session) {
      saveCallLogs(session.userId, []);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0B1324] flex items-center justify-center text-white text-sm font-medium">
        در حال بارگذاری زنگ‌بان...
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} />
        <OfflineIndicator />
      </>
    );
  }

  const activeRuleCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Compact 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0B1324]/95 backdrop-blur-md border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2 shrink-0">
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0" />
            <span className="text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap">
              زنگ‌بان
            </span>
          </div>

          <nav
            aria-label="ناوبری دسکتاپ"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'rules' || activeTab === 'add'
                  ? 'text-white underline underline-offset-8 decoration-sky-400 font-bold'
                  : 'hover:text-white'
              }`}
            >
              قوانین و مخاطبین
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'simulator'
                  ? 'text-white underline underline-offset-8 decoration-sky-400 font-bold'
                  : 'hover:text-white'
              }`}
            >
              شبیه‌ساز تست ساعت
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'android'
                  ? 'text-white underline underline-offset-8 decoration-sky-400 font-bold'
                  : 'hover:text-white'
              }`}
            >
              اتصال و نصب اندروید
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact darkSurface />
            <button
              type="button"
              onClick={handleLogout}
              aria-label="خروج از حساب"
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Account Summary Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs text-slate-500">
              خوش آمدید، <strong className="text-slate-900">{session.fullName}</strong>{' '}
              <span aria-hidden="true">·</span>{' '}
              <span dir="ltr" className="font-mono">
                {session.identifier}
              </span>
            </p>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
              کنترل زمان‌بندی تماس و بوق اشغال
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm tabular-nums shrink-0">
            <div>
              <span className="text-slate-500">قوانین فعال: </span>
              <strong className="text-rose-700">{activeRuleCount} مورد</strong>
            </div>
            <span aria-hidden="true" className="text-slate-300">
              |
            </span>
            <div>
              <span className="text-slate-500">کل شماره‌ها: </span>
              <strong className="text-slate-900">{rules.length} مخاطب</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 min-w-0">
        {(activeTab === 'rules' || activeTab === 'add') && (
          <RuleManager
            rules={rules}
            onSaveRules={handleUpdateRules}
            focusAddForm={activeTab === 'add'}
          />
        )}

        {activeTab === 'simulator' && (
          <CallSimulator
            rules={rules}
            logs={logs}
            onAddLog={handleAddLog}
            onClearLogs={handleClearLogs}
          />
        )}

        {activeTab === 'android' && (
          <AndroidSyncTab
            ownerName={session.fullName}
            rules={rules}
            onImportRules={(imported) => {
              handleUpdateRules(imported);
              setActiveTab('rules');
            }}
          />
        )}
      </main>

      {/* Fixed Bottom Navigation on Mobile */}
      <nav
        aria-label="منوی پایین موبایل"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
      >
        <div className="grid grid-cols-4 h-full max-w-md mx-auto">
          {(
            [
              { id: 'rules', label: 'قوانین', Icon: PhoneOff },
              { id: 'add', label: 'افزودن', Icon: PlusCircle },
              { id: 'simulator', label: 'تست ساعت', Icon: PhoneCall },
              { id: 'android', label: 'اندروید', Icon: Smartphone },
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
                  isActive
                    ? 'text-sky-700 font-bold'
                    : 'text-slate-500 hover:text-slate-900 font-medium'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 bg-sky-600 rounded-b-full"
                  />
                )}
                <Icon className="w-[19px] h-[19px] shrink-0" strokeWidth={isActive ? 2.3 : 1.8} />
                <span className="text-[10.5px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
