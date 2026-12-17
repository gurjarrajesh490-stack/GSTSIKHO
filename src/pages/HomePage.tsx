import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Play,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AppPage, ScenarioPresetId } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { SCENARIO_PRESETS } from '../data/seedData';
import { formatINR } from '../utils/gstEngine';

interface HomePageProps {
  onNavigate: (page: AppPage, authTab?: 'login' | 'trial') => void;
}

const FAQS = [
  {
    q: 'Do I need a real PAN or real GSTIN to practice on GST Seekhlo?',
    a: 'No. When you start a free trial, GST Seekhlo generates a valid-format dummy GSTIN (such as 08AABCU9603R1ZM) mapped to your chosen state. Zero real tax filings or government API calls occur.',
  },
  {
    q: 'How closely does the ITC offset logic match the actual GST portal?',
    a: 'Our GSTR-3B Section 6.1 engine strictly follows Section 49(5) and Rule 88A: IGST credit is exhausted first against IGST and then CGST/SGST before CGST or SGST credits are applied, and cross-utilization between CGST and SGST is blocked.',
  },
  {
    q: 'Can I load pre-built practice scenarios or export my work?',
    a: 'Yes. Choose from 3 realistic presets (Intra/Inter Mix, ITC Shortfall & PMT-06 Flow, or RCM & Sec 17(5) Blocked Credit), export/import JSON backups anytime, or reset in one click.',
  },
  {
    q: 'Can I install GST Seekhlo on my Android phone or iPhone?',
    a: 'Yes. GST Seekhlo is a Progressive Web App (PWA). Tap "Install App" in the header or use Safari Share -> Add to Home Screen on iOS.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const {
    state,
    outwardSummary,
    eligibleITC,
    gstr3bOffset,
    isGstr1FiledForPeriod,
    isGstr3bFiledForPeriod,
    completionPercent,
    loadScenarioPreset,
  } = useGST();

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const benefits = [
    {
      title: 'Zero Late Fees',
      desc: 'Practice GSTR-1 and GSTR-3B filings repeatedly without ₹50/day late fees or compliance stress.',
      icon: <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      title: 'Avoid 18% Interest Mistakes',
      desc: 'Master Rule 88A ITC set-off order and Place of Supply rules before touching live client portals.',
      icon: <IndianRupee className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      title: 'Unlimited Practice Resets',
      desc: 'Switch presets, test Credit Notes and Sec 17(5) rejections, then reset or export JSON anytime.',
      icon: <RefreshCw className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      title: 'Job-Ready Confidence',
      desc: 'Mirror real gst.gov.in return tables, HSN summaries, printable challans, and E-Way Bill updates.',
      icon: <CheckCircle2 className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      title: 'Proficiency Certificate',
      desc: 'Complete all 7 core GST workflow milestones to print your verified GST Practice Certificate.',
      icon: <Award className="h-5 w-5 text-[#1D4ED8]" />,
    },
  ];

  const workflowSteps: { step: string; title: string; detail: string; page: AppPage }[] = [
    { step: '01', title: 'GSTR-1 Outward', detail: 'B2B, B2C, CDNR & HSN', page: 'gstr1' },
    { step: '02', title: 'GSTR-2B ITC', detail: 'Accept or Reject 17(5)', page: 'gstr2b' },
    { step: '03', title: 'Challan PMT-06', detail: '14-Digit CPIN Deposit', page: 'challan' },
    { step: '04', title: 'GSTR-3B Offset', detail: 'Rule 88A & Mock EVC', page: 'gstr3b' },
    { step: '05', title: 'E-Way Bill', detail: '12-Digit EWB & Part-B', page: 'ewaybill' },
  ];

  const quickModules: {
    page: AppPage;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      page: 'portal',
      title: 'GST Portal Login & Dashboard',
      subtitle: 'Mock Captcha login, GST notices desk, period selector & Cash/Credit Ledgers',
      icon: <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      page: 'gstr1',
      title: 'GSTR-1 & GSTR-1A Outward',
      subtitle: 'B2B, B2C Large/Small, Credit/Debit Notes, HSN Summary & printable ARN',
      icon: <FileText className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      page: 'gstr2b',
      title: 'GSTR-2A / 2B Reconciliation',
      subtitle: 'Accept, Reject or Pend purchase invoices & block Sec 17(5) credits',
      icon: <FileSpreadsheet className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      page: 'gstr3b',
      title: 'GSTR-3B & ITC Offset',
      subtitle: 'Exact Rule 88A ITC set-off matrix, cross-head warnings & mock EVC filing',
      icon: <Receipt className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      page: 'challan',
      title: 'Challan PMT-06 & Ledgers',
      subtitle: '14-digit CPIN generation, printable receipt & Cash/Credit Ledger statements',
      icon: <IndianRupee className="h-5 w-5 text-[#1D4ED8]" />,
    },
    {
      page: 'ewaybill',
      title: 'E-Way Bill Portal',
      subtitle: 'Generate 12-digit EWB, update vehicle Part-B, print slip or cancel',
      icon: <Truck className="h-5 w-5 text-[#1D4ED8]" />,
    },
  ];

  const handleLaunchPreset = (presetId: ScenarioPresetId) => {
    loadScenarioPreset(presetId);
    onNavigate('portal');
  };

  return (
    <div className="bg-[#F4F7FB]">
      {/* Elevated Fintech Hero Section */}
      <section className="relative border-b border-slate-200/80 bg-gradient-to-b from-white via-white to-blue-50/40 bg-fintech-grid">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <span>Educational GST Sandbox</span>
              <span aria-hidden="true">·</span>
              <span>Dummy GSTINs Only</span>
              <span aria-hidden="true">·</span>
              <span>Zero Tax or PAN Risk</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#071A34] sm:text-4xl lg:text-[2.85rem] lg:leading-[1.12] [text-wrap:balance]">
              Practice Indian GST Filing With Real Portal Precision
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Build confidence across GSTR-1 outward returns, GSTR-2B ITC reconciliation, Rule 88A
              GSTR-3B tax offsets, PMT-06 challans, and E-Way Bills—without risking late fees or
              18% interest notices.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('auth', 'trial')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
              >
                Start Free Trial
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#071A34] shadow-xs hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5 fill-current text-[#1D4ED8]" />
                Try GST Simulator
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 border-t border-slate-200/90 pt-6 max-w-lg">
              <div>
                <p className="font-mono text-2xl font-bold text-[#071A34] tabular-nums">10</p>
                <p className="mt-0.5 text-xs text-slate-500">Integrated Modules</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#071A34] tabular-nums">₹0</p>
                <p className="mt-0.5 text-xs text-slate-500">Real Tax or Late Fee</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">3</p>
                <p className="mt-0.5 text-xs text-slate-500">Guided Case Presets</p>
              </div>
            </div>
          </div>

          {/* Live Synced Simulator Console Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#071A34] via-[#0B2347] to-[#0F2F5F] p-6 text-white shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium text-blue-300">Live Taxpayer Simulation</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    {state.user.tradeName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-300 tabular-nums">
                    GSTIN: {state.user.gstin} · {state.user.stateName}
                  </p>
                </div>
                <span className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs font-semibold text-white tabular-nums">
                  {state.user.returnPeriod}
                </span>
              </div>

              {/* Live 3-Step Tax Flow */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <p className="text-xs text-blue-200">1. Output Tax (GSTR-1)</p>
                  <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                    {formatINR(outwardSummary.igst + outwardSummary.cgst + outwardSummary.sgst)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {isGstr1FiledForPeriod ? 'Filed with Mock ARN' : 'Pending Filing'}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <p className="text-xs text-blue-200">2. Eligible ITC (2B)</p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {formatINR(eligibleITC.total)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {eligibleITC.acceptedCount} Accepted Bills
                  </p>
                </div>

                <div className="rounded-xl border border-blue-400/30 bg-blue-500/15 p-3.5">
                  <p className="text-xs text-blue-200">3. Net Cash Due (3B)</p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                    {formatINR(gstr3bOffset.totalCashPayable)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-200">
                    {isGstr3bFiledForPeriod ? 'GSTR-3B Filed' : 'Via PMT-06 Challan'}
                  </p>
                </div>
              </div>

              {/* 1-Click Scenario Presets */}
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-xs font-semibold text-blue-200">
                  Start Immediately with a 1-Click Case Preset:
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(Object.keys(SCENARIO_PRESETS) as ScenarioPresetId[]).map((presetKey) => {
                    const preset = SCENARIO_PRESETS[presetKey];
                    const isActive = state.activePreset === presetKey;
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => handleLaunchPreset(presetKey)}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          isActive
                            ? 'border-blue-400 bg-blue-600/30 text-white'
                            : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <p className="text-xs font-semibold leading-snug">{preset.title}</p>
                        <p className="mt-1 text-[11px] text-blue-200">Launch →</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="text-slate-300">
                  Proficiency Progress: <strong className="font-mono text-white">{completionPercent}%</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('gstr3b')}
                  className="font-semibold text-blue-300 hover:text-white transition-colors"
                >
                  Open Rule 88A Offset Matrix →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Step Connected Workflow Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {workflowSteps.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => onNavigate(s.page)}
                className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/30"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#071A34] font-mono text-xs font-bold text-white group-hover:bg-[#1D4ED8] transition-colors">
                  {s.step}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#071A34] truncate">{s.title}</p>
                  <p className="text-xs text-slate-500 truncate">{s.detail}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#071A34] sm:text-3xl">
            Why Learners Practice Here Before Touching Live Returns
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            A single wrong ITC offset or place-of-supply error on a live GSTIN triggers notices and
            18% p.a. interest. Build muscle memory in a realistic sandbox first.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {benefits.map((b) => (
            <div
              key={b.title}
              className="card-elevated rounded-xl p-5 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                {b.icon}
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-[#071A34]">
                {b.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Module Grid */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#071A34] sm:text-3xl">
                Interactive GST Simulator Modules
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Click any module below to jump straight into hands-on return preparation and filing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
            >
              View Practice Tracker & Certificate →
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {quickModules.map((mod) => (
              <button
                key={mod.page}
                type="button"
                onClick={() => onNavigate(mod.page)}
                className="group card-elevated flex items-start gap-4 rounded-xl p-5 text-left transition-all hover:border-blue-300"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 group-hover:bg-[#1D4ED8]/10">
                  {mod.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#071A34] group-hover:text-[#1D4ED8]">
                      {mod.title}
                    </h3>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#1D4ED8]" />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{mod.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Learner Highlights */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#071A34] sm:text-3xl">
            Trusted by CA Aspirants, Commerce Graduates & Accounting Teams
          </h2>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card-elevated rounded-xl p-6">
            <p className="text-sm leading-relaxed text-slate-700">
              “I struggled to explain Rule 88A ITC cross-utilization in articleship interviews. Practicing
              GSTR-2B rejections and GSTR-3B offset matrices here made the whole flow click in one evening.”
            </p>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="font-display text-sm font-bold text-[#071A34]">Rohan Kulkarni</p>
              <p className="text-xs text-slate-500">CA Intermediate Finalist · Pune</p>
            </div>
          </div>

          <div className="card-elevated rounded-xl p-6">
            <p className="text-sm leading-relaxed text-slate-700">
              “Our B.Com batch needed real GST portal practice without risking a client’s live GSTIN.
              Students generate dummy GSTINs, file GSTR-1, pay PMT-06 challans, and print their certificates.”
            </p>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="font-display text-sm font-bold text-[#071A34]">Meera Deshmukh</p>
              <p className="text-xs text-slate-500">Indirect Tax Faculty · Jaipur Commerce Academy</p>
            </div>
          </div>

          <div className="card-elevated rounded-xl p-6">
            <p className="text-sm leading-relaxed text-slate-700">
              “As a junior accounts executive, seeing how a Credit Note in GSTR-1 automatically reduces
              net cash payable in GSTR-3B gave me complete clarity before my first monthly return cycle.”
            </p>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="font-display text-sm font-bold text-[#071A34]">Vikram Nair</p>
              <p className="text-xs text-slate-500">Accounts Executive · Kochi</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-[#071A34] text-center">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display text-sm font-semibold text-[#071A34] sm:text-base">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
