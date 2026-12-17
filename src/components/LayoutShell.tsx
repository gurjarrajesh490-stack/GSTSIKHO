import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Database,
  FileSpreadsheet,
  FileText,
  Home,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  RotateCcw,
  Truck,
  X,
} from 'lucide-react';
import { AppPage } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { SCENARIO_PRESETS } from '../data/seedData';
import { PWAInstallButton } from './PWAInstallButton';

interface LayoutShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage, authTab?: 'login' | 'trial') => void;
  children: React.ReactNode;
}

const SIMULATOR_PAGES: AppPage[] = ['portal', 'gstr1', 'gstr2b', 'gstr3b', 'challan', 'ewaybill'];

export const LayoutShell: React.FC<LayoutShellProps> = ({ currentPage, onNavigate, children }) => {
  const {
    state,
    completionPercent,
    loadSampleData,
    resetAllPracticeData,
    logoutPortal,
  } = useGST();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedGstin, setCopiedGstin] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [sampleFeedback, setSampleFeedback] = useState(false);

  const isSimulatorWorkspace = SIMULATOR_PAGES.includes(currentPage);

  const handleCopyGstin = () => {
    navigator.clipboard?.writeText(state.user.gstin);
    setCopiedGstin(true);
    setTimeout(() => setCopiedGstin(false), 1800);
  };

  const handleNav = (page: AppPage, authTab?: 'login' | 'trial') => {
    setMobileMenuOpen(false);
    onNavigate(page, authTab);
  };

  const handleLoadSample = () => {
    loadSampleData();
    setSampleFeedback(true);
    setTimeout(() => setSampleFeedback(false), 2000);
  };

  const simulatorLinks: { page: AppPage; label: string; icon: React.ReactNode }[] = [
    { page: 'portal', label: 'Taxpayer Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { page: 'gstr1', label: 'GSTR-1 & 1A', icon: <FileText className="h-4 w-4" /> },
    { page: 'gstr2b', label: 'GSTR-2A / 2B ITC', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { page: 'gstr3b', label: 'GSTR-3B Offset', icon: <Receipt className="h-4 w-4" /> },
    { page: 'challan', label: 'Challan PMT-06', icon: <IndianRupee className="h-4 w-4" /> },
    { page: 'ewaybill', label: 'E-Way Bill', icon: <Truck className="h-4 w-4" /> },
  ];

  const activePresetTitle = SCENARIO_PRESETS[state.activePreset]?.title ?? 'Custom Dataset';

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#071A34] to-[#1D4ED8] text-white font-display font-bold text-sm shadow-xs">
              GS
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#071A34]">
              GST Seekhlo
            </span>
          </button>

          {/* Zone 2: Concise Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors hover:text-[#071A34] ${
                currentPage === 'home'
                  ? 'border-[#1D4ED8] text-[#071A34] font-semibold'
                  : 'border-transparent'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('portal')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors hover:text-[#071A34] ${
                isSimulatorWorkspace
                  ? 'border-[#1D4ED8] text-[#071A34] font-semibold'
                  : 'border-transparent'
              }`}
            >
              GST Simulator
            </button>
            <button
              type="button"
              onClick={() => handleNav('tracker')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors hover:text-[#071A34] ${
                currentPage === 'tracker'
                  ? 'border-[#1D4ED8] text-[#071A34] font-semibold'
                  : 'border-transparent'
              }`}
            >
              Tracker & Certificate
            </button>
            <button
              type="button"
              onClick={() => handleNav('resources')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors hover:text-[#071A34] ${
                currentPage === 'resources'
                  ? 'border-[#1D4ED8] text-[#071A34] font-semibold'
                  : 'border-transparent'
              }`}
            >
              News & Tutorials
            </button>
          </nav>

          {/* Zone 3: Action Cluster */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => handleNav('auth', 'login')}
              className="whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => handleNav('auth', 'trial')}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF] transition-colors"
            >
              Start Free Trial
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 shadow-lg">
            {(
              [
                { page: 'home', label: 'Home' },
                { page: 'portal', label: 'GST Portal Login & Dashboard' },
                { page: 'gstr1', label: 'GSTR-1 & GSTR-1A' },
                { page: 'gstr2b', label: 'GSTR-2A / 2B ITC Reconciliation' },
                { page: 'gstr3b', label: 'GSTR-3B & ITC Offset' },
                { page: 'challan', label: 'Challan PMT-06 & Ledgers' },
                { page: 'ewaybill', label: 'E-Way Bill Generator' },
                { page: 'tracker', label: 'Practice Tracker & Certificate' },
                { page: 'resources', label: 'News, Tutorials & Support' },
              ] as { page: AppPage; label: string }[]
            ).map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  currentPage === item.page
                    ? 'bg-blue-50 text-[#1D4ED8] font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 flex flex-wrap items-center gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => handleNav('auth', 'login')}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleNav('auth', 'trial')}
                className="flex-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-semibold text-white"
              >
                Start Free Trial
              </button>
              <PWAInstallButton />
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      {isSimulatorWorkspace ? (
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
          {/* Desktop Simulator Sidebar */}
          <aside className="no-print hidden lg:flex w-68 shrink-0 flex-col justify-between border-r border-slate-200/90 bg-white p-4">
            <div className="space-y-5">
              <div className="rounded-xl bg-gradient-to-br from-[#071A34] to-[#0F2D56] p-4 text-white">
                <p className="text-xs font-medium text-blue-200">Active Dummy GSTIN</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold tracking-wide text-white tabular-nums">
                    {state.user.gstin}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyGstin}
                    className="rounded p-1 text-blue-200 hover:bg-white/10 hover:text-white"
                    title="Copy dummy GSTIN"
                  >
                    {copiedGstin ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-300 truncate">
                  {state.user.stateCode} · {state.user.stateName} · {state.user.returnPeriod}
                </p>
                <p className="mt-2 border-t border-white/10 pt-2 text-[11px] text-blue-200 truncate">
                  Preset: {activePresetTitle}
                </p>
              </div>

              <nav className="space-y-1">
                {simulatorLinks.map((item) => {
                  const active = currentPage === item.page;
                  return (
                    <button
                      key={item.page}
                      type="button"
                      onClick={() => handleNav(item.page)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#071A34]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-slate-200 pt-4 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNav('tracker')}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span className="flex items-center gap-2.5">
                    <Award className="h-4 w-4 text-[#1D4ED8]" />
                    Progress
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                    {completionPercent}%
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('resources')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <BookOpen className="h-4 w-4 text-slate-500" />
                  Step-by-Step Guides
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('home')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Home className="h-4 w-4 text-slate-500" />
                  Back to Home
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={handleLoadSample}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100"
              >
                <Database className="h-3.5 w-3.5" />
                {sampleFeedback ? 'Sample Data Loaded!' : 'Load Sample Data'}
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Practice Data
              </button>
              {state.user.portalAuthenticated && (
                <button
                  type="button"
                  onClick={logoutPortal}
                  className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Lock Portal Session
                </button>
              )}
            </div>
          </aside>

          {/* Mobile Simulator Horizontal Switcher */}
          <div className="no-print lg:hidden sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 py-2.5 overflow-x-auto">
            <div className="flex items-center gap-2">
              {simulatorLinks.map((item) => {
                const active = currentPage === item.page;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => handleNav(item.page)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      ) : (
        <main className="flex-1">{children}</main>
      )}

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-[#071A34] text-slate-300">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white font-display font-bold text-sm">
                  GS
                </span>
                <span className="font-display text-lg font-bold text-white">GST Seekhlo</span>
              </div>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
                Hands-on Indian GST Simulation & Practice Lab for commerce students, CA aspirants,
                accountants, and business owners. Practice end-to-end returns using dummy GSTINs.
              </p>
              <div className="mt-4">
                <PWAInstallButton variant="dark" />
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold text-white">Practice Modules</h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => handleNav('gstr1')} className="hover:text-white">
                    GSTR-1 & GSTR-1A
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('gstr2b')} className="hover:text-white">
                    GSTR-2B ITC Reconciliation
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('gstr3b')} className="hover:text-white">
                    GSTR-3B ITC Offset
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('challan')} className="hover:text-white">
                    Challan PMT-06 & Ledgers
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('ewaybill')} className="hover:text-white">
                    E-Way Bill Generator
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold text-white">Support & Resources</h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => handleNav('tracker')} className="hover:text-white">
                    Practice Tracker & Certificate
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('resources')} className="hover:text-white">
                    GST News & Tutorials
                  </button>
                </li>
                <li className="text-slate-400">support@gstseekhlo.in</li>
                <li className="text-slate-400">Mon–Sat · 9:30 AM – 6:30 PM IST</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-800 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
            <p>
              Educational Simulation Disclaimer: GST Seekhlo is an independent educational sandbox and is not
              affiliated with GSTN or gst.gov.in. All GSTINs, ARNs, CPINs, and EWBs are simulated dummy records
              with zero real tax liability.
            </p>
            <p className="whitespace-nowrap shrink-0">© {new Date().getFullYear()} GST Seekhlo</p>
          </div>
        </div>
      </footer>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Reset All Practice Data?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              This restores the default dummy invoices, clears filed ARNs, resets Electronic Cash &
              Credit Ledgers to ₹0.00, and resets your Practice Tracker.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllPracticeData();
                  setShowResetConfirm(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
