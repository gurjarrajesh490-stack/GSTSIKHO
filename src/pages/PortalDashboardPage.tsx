import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Layers,
  Lock,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { AppPage, GSTNotice, ReturnFilingRecord, ScenarioPresetId } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { SCENARIO_PRESETS } from '../data/seedData';
import { FINANCIAL_YEARS, formatINR, RETURN_PERIODS } from '../utils/gstEngine';

interface PortalDashboardPageProps {
  onNavigate: (page: AppPage) => void;
}

function generateCaptchaCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export const PortalDashboardPage: React.FC<PortalDashboardPageProps> = ({ onNavigate }) => {
  const {
    state,
    eligibleITC,
    isGstr1FiledForPeriod,
    isGstr3bFiledForPeriod,
    authenticatePortal,
    setPeriodAndFY,
    loadScenarioPreset,
    loadSampleData,
    respondToNotice,
    resetAllPracticeData,
  } = useGST();

  // Simulated Portal Login Screen state
  const [username, setUsername] = useState('apex_gst_demo');
  const [password, setPassword] = useState('Practice@2026');
  const [captchaCode, setCaptchaCode] = useState(generateCaptchaCode);
  const [captchaInput, setCaptchaInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Dashboard interactive states
  const [copied, setCopied] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [returnSearch, setReturnSearch] = useState('');
  const [returnFilter, setReturnFilter] = useState<'ALL' | 'GSTR-1' | 'GSTR-1A' | 'GSTR-3B'>('ALL');
  const [printReturnRec, setPrintReturnRec] = useState<ReturnFilingRecord | null>(null);
  const [activeNotice, setActiveNotice] = useState<GSTNotice | null>(null);
  const [noticeReply, setNoticeReply] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handlePortalLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setLoginError('Enter simulated GST Portal username and password.');
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setLoginError('Mock Captcha does not match. Please enter the 6 characters shown.');
      return;
    }
    setLoginError('');
    authenticatePortal();
  };

  const handleCopyGstin = () => {
    navigator.clipboard?.writeText(state.user.gstin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const filteredFiledReturns = useMemo(() => {
    return state.filedReturns.filter((r) => {
      const typeOk = returnFilter === 'ALL' || r.returnType === returnFilter;
      const q = returnSearch.trim().toLowerCase();
      const searchOk =
        !q || r.arn.toLowerCase().includes(q) || r.period.toLowerCase().includes(q);
      return typeOk && searchOk;
    });
  }, [state.filedReturns, returnFilter, returnSearch]);

  if (!state.user.portalAuthenticated) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="card-elevated rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-[#071A34] to-[#0F2D56] px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-blue-300">Simulated Taxpayer Portal</p>
                <h1 className="mt-1 font-display text-xl font-bold">
                  GST Portal Login (Practice Mode)
                </h1>
              </div>
              <Lock className="h-5 w-5 text-blue-300" />
            </div>
          </div>

          <form onSubmit={handlePortalLogin} className="p-6 space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
              Practice safely: Use the pre-filled demo credentials or any username/password, enter
              the mock captcha below, and click <strong>Login</strong>.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Username *</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Type the characters you see in the image below *
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <div className="flex h-11 min-w-[148px] select-none items-center justify-center rounded-lg border border-slate-300 bg-slate-100 px-4 font-mono text-lg font-bold tracking-[0.28em] text-[#071A34] line-through decoration-slate-400">
                  {captchaCode}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCaptchaCode(generateCaptchaCode());
                    setCaptchaInput('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setCaptchaInput(captchaCode)}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Auto-fill Captcha
                </button>
              </div>
              <input
                type="text"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                placeholder="Enter 6-character Captcha"
                maxLength={6}
                className="mt-2.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase tracking-widest focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {loginError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
            >
              Login to Simulated GST Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  const periodFiledReturns = state.filedReturns.filter((r) => r.period === state.user.returnPeriod);
  const pendingCount = (isGstr1FiledForPeriod ? 0 : 1) + (isGstr3bFiledForPeriod ? 0 : 1);
  const totalCashBalance =
    state.cashLedger.igst + state.cashLedger.cgst + state.cashLedger.sgst + state.cashLedger.cess;
  const totalCreditBalance =
    eligibleITC.total +
    state.creditLedgerCarryForward.igst +
    state.creditLedgerCarryForward.cgst +
    state.creditLedgerCarryForward.sgst;

  const handleSubmitNoticeReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNotice || !noticeReply.trim()) return;
    respondToNotice(activeNotice.id, noticeReply.trim());
    setActiveNotice(null);
    setNoticeReply('');
    showToast('Simulated reply logged against notice.');
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-[#071A34] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Taxpayer Identity Header */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Taxpayer Dashboard · Simulated GSTN Session
            </p>
            <h1 className="mt-1 font-display text-xl font-bold text-[#071A34] sm:text-2xl">
              {state.user.legalName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#071A34] tabular-nums">
                GSTIN: {state.user.gstin}
                <button
                  type="button"
                  onClick={handleCopyGstin}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  title="Copy GSTIN"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </span>
              <span aria-hidden="true">·</span>
              <span>State: {state.user.stateCode} - {state.user.stateName}</span>
              <span aria-hidden="true">·</span>
              <span>Trade Name: {state.user.tradeName}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500">Financial Year</label>
              <select
                value={state.user.financialYear}
                onChange={(e) => setPeriodAndFY(e.target.value, state.user.returnPeriod)}
                className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {FINANCIAL_YEARS.map((fy) => (
                  <option key={fy} value={fy}>
                    {fy}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">Return Period</label>
              <select
                value={state.user.returnPeriod}
                onChange={(e) => setPeriodAndFY(state.user.financialYear, e.target.value)}
                className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {RETURN_PERIODS.map((rp) => (
                  <option key={rp} value={rp}>
                    {rp}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                loadSampleData();
                showToast('Sample GST dataset loaded for April 2026!');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100 whitespace-nowrap shrink-0"
            >
              <Database className="h-3.5 w-3.5" />
              Load Sample Data
            </button>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Practice Data
            </button>
          </div>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-elevated rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending Returns ({state.user.returnPeriod})</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#071A34] tabular-nums">
            {pendingCount}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {!isGstr1FiledForPeriod && !isGstr3bFiledForPeriod
              ? 'GSTR-1 & GSTR-3B pending'
              : !isGstr1FiledForPeriod
              ? 'GSTR-1 pending'
              : !isGstr3bFiledForPeriod
              ? 'GSTR-3B pending'
              : 'All monthly returns filed'}
          </p>
        </div>

        <div className="card-elevated rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Filed Returns & ARNs</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {periodFiledReturns.length}
          </p>
          <p className="mt-2 truncate font-mono text-xs text-slate-600 tabular-nums">
            {periodFiledReturns.length > 0
              ? `Latest ARN: ${periodFiledReturns[0].arn}`
              : 'No ARN generated yet for period'}
          </p>
        </div>

        <div className="card-elevated rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Electronic Cash Ledger</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#071A34] tabular-nums">
            {formatINR(totalCashBalance)}
          </p>
          <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
            I: {formatINR(state.cashLedger.igst, false)} · C: {formatINR(state.cashLedger.cgst, false)} · S: {formatINR(state.cashLedger.sgst, false)}
          </p>
        </div>

        <div className="card-elevated rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Electronic Credit Ledger (ITC)</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
            {formatINR(totalCreditBalance)}
          </p>
          <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
            I: {formatINR(eligibleITC.igst + state.creditLedgerCarryForward.igst, false)} · C: {formatINR(eligibleITC.cgst + state.creditLedgerCarryForward.cgst, false)} · S: {formatINR(eligibleITC.sgst + state.creditLedgerCarryForward.sgst, false)}
          </p>
        </div>
      </div>

      {/* Scenario Presets Switcher */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#1D4ED8]" />
            <h2 className="font-display text-base font-bold text-[#071A34]">
              Practice Scenario Presets (1-Click Load)
            </h2>
          </div>
          <span className="text-xs text-slate-500">Loads realistic invoices, 2B bills & notices</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {(Object.keys(SCENARIO_PRESETS) as ScenarioPresetId[]).map((presetKey) => {
            const preset = SCENARIO_PRESETS[presetKey];
            const isActive = state.activePreset === presetKey;
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => {
                  loadScenarioPreset(presetKey);
                  showToast(`Loaded scenario: ${preset.title}`);
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  isActive
                    ? 'border-[#1D4ED8] bg-blue-50/70 shadow-xs'
                    : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-[#071A34]">{preset.title}</p>
                  {isActive && (
                    <span className="text-[11px] font-bold text-[#1D4ED8]">Active</span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{preset.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Actions + GST Notices Split */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 card-elevated rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-[#071A34]">
            Monthly Return & Compliance Workflow
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate('gstr1')}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-white transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#071A34]">
                  <FileText className="h-4 w-4 text-[#1D4ED8]" />
                  <span>1. GSTR-1 & 1A</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  B2B, B2C & Notes · {isGstr1FiledForPeriod ? 'Filed' : 'Pending'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gstr2b')}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-white transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#071A34]">
                  <FileSpreadsheet className="h-4 w-4 text-[#1D4ED8]" />
                  <span>2. GSTR-2B ITC</span>
                </div>
                <p className="mt-1 font-mono text-xs font-medium text-emerald-700 tabular-nums">
                  Eligible: {formatINR(eligibleITC.total)}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gstr3b')}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-white transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#071A34]">
                  <Receipt className="h-4 w-4 text-[#1D4ED8]" />
                  <span>3. GSTR-3B Offset</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Rule 88A & EVC · {isGstr3bFiledForPeriod ? 'Filed' : 'Pending'}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('challan')}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-white transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#071A34]">
                  <IndianRupee className="h-4 w-4 text-[#1D4ED8]" />
                  <span>4. Challan PMT-06</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">14-Digit CPIN & Ledgers</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ewaybill')}
              className="sm:col-span-2 flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-white transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#071A34]">
                  <Truck className="h-4 w-4 text-[#1D4ED8]" />
                  <span>5. E-Way Bill Generation & Part-B Vehicle Update</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Generate 12-digit EWB, update vehicle breakdown, or cancel with reason
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Simulated GST Notices & Alerts */}
        <div className="lg:col-span-5 card-elevated rounded-xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#071A34]">
              Simulated GST Notices & Orders
            </h2>
            <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
              {state.notices.filter((n) => n.status === 'Open').length} Open
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {state.notices.map((notice) => (
              <div
                key={notice.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#071A34]">
                    {notice.formType} · {notice.noticeNo}
                  </span>
                  <span
                    className={`font-semibold ${
                      notice.status === 'Open' ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {notice.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-800">{notice.subject}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{notice.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <span className="font-mono text-slate-600 tabular-nums">
                    Amount: {formatINR(notice.demandAmount, false)} · Due: {notice.dueDate}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(notice.relatedModule)}
                      className="font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Fix in Module
                    </button>
                    {notice.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNotice(notice);
                          setNoticeReply(
                            'Reconciled GSTR-2B ITC / Cash Ledger deposit completed in practice portal.'
                          );
                        }}
                        className="rounded-md bg-[#071A34] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F2D56]"
                      >
                        Submit Reply
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Searchable & Printable Filed Returns Table */}
      <div className="no-print card-elevated rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#071A34]">
              Filed Returns & Printable ARN Summaries
            </h2>
            <p className="text-xs text-slate-500">
              Filter by return form or search by Mock ARN / period
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={returnSearch}
                onChange={(e) => setReturnSearch(e.target.value)}
                placeholder="Search ARN or period..."
                className="w-44 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs"
              />
            </div>
            <select
              value={returnFilter}
              onChange={(e) => setReturnFilter(e.target.value as typeof returnFilter)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Forms</option>
              <option value="GSTR-1">GSTR-1</option>
              <option value="GSTR-1A">GSTR-1A</option>
              <option value="GSTR-3B">GSTR-3B</option>
            </select>
          </div>
        </div>

        {filteredFiledReturns.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No matching filed returns found.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Prepare outward invoices in GSTR-1 and file to generate a printable Mock ARN slip.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('gstr1')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              Go to GSTR-1
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">Return Form</th>
                  <th className="px-5 py-3">Mock ARN</th>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-5 py-3 text-right">Taxable Value</th>
                  <th className="px-5 py-3 text-right">Total Tax</th>
                  <th className="px-5 py-3">Filed Timestamp</th>
                  <th className="px-5 py-3 text-right">Summary Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredFiledReturns.map((rec) => (
                  <tr key={rec.arn} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-[#071A34]">{rec.returnType}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[#1D4ED8] tabular-nums">{rec.arn}</td>
                    <td className="px-5 py-3 text-slate-600">{rec.period}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(rec.taxableTotal)}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(rec.taxTotal)}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{rec.filedAt}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPrintReturnRec(rec)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Summary
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Filed Return Summary Modal */}
      {printReturnRec && (
        <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="print-sheet w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500">Printable Filing Acknowledgment</span>
              <button
                type="button"
                onClick={() => setPrintReturnRec(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  GST Seekhlo · Simulated Return Acknowledgment
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#071A34]">
                  Form {printReturnRec.returnType} Summary
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Educational Simulation Only — Not a Real GSTN Filing
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">GSTIN</span>
                  <p className="font-mono font-semibold text-[#071A34]">{state.user.gstin}</p>
                </div>
                <div>
                  <span className="text-slate-500">Legal Name</span>
                  <p className="font-semibold text-slate-800">{state.user.legalName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Mock ARN</span>
                  <p className="font-mono font-bold text-[#1D4ED8]">{printReturnRec.arn}</p>
                </div>
                <div>
                  <span className="text-slate-500">Return Period / Filed At</span>
                  <p className="font-semibold">
                    {printReturnRec.period} · {printReturnRec.filedAt}
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-600">Net Taxable Value</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatINR(printReturnRec.taxableTotal)}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-600">Total Tax Liability</span>
                  <span className="font-mono font-bold text-[#071A34] tabular-nums">
                    {formatINR(printReturnRec.taxTotal)}
                  </span>
                </div>
                {printReturnRec.itcUtilized !== undefined && (
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-600">ITC Offset Utilized</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatINR(printReturnRec.itcUtilized)}
                    </span>
                  </div>
                )}
                {printReturnRec.cashPaid !== undefined && (
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-600">Cash Ledger Paid</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(printReturnRec.cashPaid)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setPrintReturnRec(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notice Reply Modal */}
      {activeNotice && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <h3 className="font-display text-base font-bold text-[#071A34]">
                  Reply to {activeNotice.formType} ({activeNotice.noticeNo})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitNoticeReply} className="mt-4 space-y-3">
              <p className="text-xs text-slate-600">{activeNotice.description}</p>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Taxpayer Reply Explanation *
                </label>
                <textarea
                  rows={3}
                  required
                  value={noticeReply}
                  onChange={(e) => setNoticeReply(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveNotice(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Simulated Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Modal */}
      {showResetModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Reset All Practice Data?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              This restores original sample invoices, clears all mock ARNs, resets Cash & Credit Ledgers
              to ₹0.00, and resets your Practice Tracker.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllPracticeData();
                  setShowResetModal(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
