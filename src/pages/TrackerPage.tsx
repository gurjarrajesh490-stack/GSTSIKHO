import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Download,
  Printer,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { AppPage } from '../types/gst';
import { useGST } from '../context/GSTContext';

interface TrackerPageProps {
  onNavigate: (page: AppPage) => void;
}

export const TrackerPage: React.FC<TrackerPageProps> = ({ onNavigate }) => {
  const {
    state,
    completionPercent,
    selectPlan,
    exportPracticeBackup,
    importPracticeBackup,
  } = useGST();
  const [showCertModal, setShowCertModal] = useState(false);
  const [planModal, setPlanModal] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const checklist: {
    key: keyof typeof state.progress;
    label: string;
    desc: string;
    page: AppPage;
  }[] = [
    {
      key: 'trialRegistered',
      label: '1. Activate Trial & Dummy GSTIN',
      desc: 'Assign a state-specific 15-character dummy GSTIN for safe practice.',
      page: 'auth',
    },
    {
      key: 'portalLoggedIn',
      label: '2. GST Portal Captcha Login',
      desc: 'Authenticate into the simulated taxpayer dashboard.',
      page: 'portal',
    },
    {
      key: 'gstr1Filed',
      label: '3. File GSTR-1 Outward Return',
      desc: 'Compute CGST+SGST / IGST outward supplies and generate mock ARN.',
      page: 'gstr1',
    },
    {
      key: 'gstr2bReconciled',
      label: '4. Reconcile GSTR-2B ITC',
      desc: 'Accept eligible matched invoices and exclude Sec 17(5) blocked credits.',
      page: 'gstr2b',
    },
    {
      key: 'challanPaid',
      label: '5. Generate & Pay Challan PMT-06',
      desc: 'Generate a 14-digit CPIN and simulate deposit into Electronic Cash Ledger.',
      page: 'challan',
    },
    {
      key: 'gstr3bFiled',
      label: '6. Offset & File GSTR-3B with EVC',
      desc: 'Execute Rule 88A ITC set-off and file monthly return via mock OTP.',
      page: 'gstr3b',
    },
    {
      key: 'ewayBillGenerated',
      label: '7. Generate 12-Digit E-Way Bill',
      desc: 'Create an inter/intra-state goods movement E-Way Bill with vehicle Part-B.',
      page: 'ewaybill',
    },
  ];

  const pricingTiers = [
    {
      name: 'Free Trial',
      audience: 'For beginners exploring GST workflows',
      price: '₹0',
      cadence: '7-day sandbox access',
      limits: [
        '1 state-mapped Dummy GSTIN',
        'Full GSTR-1, GSTR-2B & GSTR-3B simulator',
        'Challan PMT-06 & E-Way Bill generator',
        'Unlimited browser practice resets',
      ],
    },
    {
      name: 'Monthly Pro',
      audience: 'For CA aspirants & job seekers',
      price: '₹299',
      cadence: 'per month',
      featured: true,
      limits: [
        'Multiple state GSTIN scenarios',
        'GSTR-1A amendment & Sec 17(5) drills',
        'Printable Practice Proficiency Certificate',
        'Priority GST news & case study updates',
      ],
    },
    {
      name: 'Annual / Institute Plan',
      audience: 'For coaching institutes & tax firms',
      price: '₹1,999',
      cadence: 'per year',
      limits: [
        'Up to 50 student practice workspaces',
        'Batch progress & attempt history tracking',
        'Custom B2B/B2C reconciliation case packs',
        'Dedicated faculty onboarding support',
      ],
    },
  ];

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return state.attemptHistory;
    return state.attemptHistory.filter(
      (row) =>
        row.module.toLowerCase().includes(q) ||
        row.referenceNo.toLowerCase().includes(q) ||
        row.details.toLowerCase().includes(q)
    );
  }, [state.attemptHistory, historySearch]);

  const handleExportJson = () => {
    const json = exportPracticeBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gst-seekhlo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ ok: true, text: 'JSON backup exported successfully.' });
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importPracticeBackup(String(reader.result || ''));
      if (res.ok) {
        setBackupMessage({ ok: true, text: 'Practice backup restored successfully!' });
      } else {
        setBackupMessage({ ok: false, text: res.error || 'Import failed.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const certId = `GS-${state.user.stateCode}-${state.user.gstin.slice(2, 7)}-2026`;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Progress & Checklist Section */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 card-elevated rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#071A34]">
                GST Practice Proficiency Tracker
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Complete all 7 core GST workflows to unlock your verified proficiency certificate.
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
                {completionPercent}%
              </span>
              <p className="text-xs text-slate-500">Completed</p>
            </div>
          </div>

          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          <div className="mt-6 divide-y divide-slate-200">
            {checklist.map((item) => {
              const done = state.progress[item.key];
              return (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-start gap-3">
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-slate-300 mt-0.5" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          done ? 'text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.page)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 whitespace-nowrap shrink-0"
                  >
                    {done ? 'Revisit' : 'Practice'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Certificate Preview + Backup Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card-elevated rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
                <Award className="h-4 w-4" />
                <span>Certificate of GST Practice Proficiency</span>
              </div>

              <div className="mt-4 rounded-xl border-2 border-[#071A34] bg-slate-50 p-6 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  GST Seekhlo Simulation Lab
                </p>
                <h2 className="mt-2 font-display text-xl font-bold text-[#071A34]">
                  Certificate of Completion
                </h2>
                <p className="mt-3 text-xs text-slate-600">This certifies that</p>
                <p className="mt-1 font-display text-lg font-bold text-[#1D4ED8]">
                  {state.user.fullName}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  has practiced GSTR-1, GSTR-2B ITC Reconciliation, Rule 88A GSTR-3B Offset, PMT-06
                  Challan, and E-Way Bill compliance using simulated GSTIN{' '}
                  <span className="font-mono font-semibold text-slate-800">{state.user.gstin}</span>.
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600">
                  <span>Score: {completionPercent}%</span>
                  <span className="font-mono">ID: {certId}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCertModal(true)}
                className="w-full rounded-lg bg-[#071A34] py-2.5 text-sm font-semibold text-white hover:bg-[#0F2D56]"
              >
                Preview & Print Full Certificate
              </button>
              <p className="text-center text-xs text-slate-500">
                {completionPercent === 100
                  ? 'All 7 milestones completed — full verified seal unlocked!'
                  : `Complete ${7 - Object.values(state.progress).filter(Boolean).length} more milestone(s) for 100% completion status.`}
              </p>
            </div>
          </div>

          {/* JSON Export / Import Backup Card */}
          <div className="card-elevated rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#071A34]">
              Backup & Restore Practice Progress (JSON)
            </h3>
            <p className="text-xs text-slate-600">
              Export your invoices, ledgers, ARNs, and certificate progress to JSON or restore on another device.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#071A34] hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>
            {backupMessage && (
              <p
                className={`text-xs font-medium ${
                  backupMessage.ok ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {backupMessage.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Attempt History Table */}
      <div className="no-print card-elevated rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#071A34]">
              Practice Attempt History
            </h2>
            <p className="text-xs text-slate-500">
              {filteredHistory.length} logged actions
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search module, ARN, CPIN..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Date & Time</th>
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Mock ARN / CPIN / EWB</th>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No matching practice filings or challans recorded yet.
                  </td>
                </tr>
              ) : (
                filteredHistory.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs text-slate-600">{row.date}</td>
                    <td className="px-5 py-3 font-semibold text-[#071A34]">{row.module}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[#1D4ED8] tabular-nums">
                      {row.referenceNo}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{row.period}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-emerald-700">{row.status}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{row.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Tier Pricing Section */}
      <div className="no-print">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#071A34]">
            Practice Plans for Individuals & Institutes
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Start with our 7-day free trial sandbox or upgrade for multi-GSTIN coaching batch tools.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {pricingTiers.map((tier) => {
            const isSelected = state.user.selectedPlan === tier.name;
            return (
              <div
                key={tier.name}
                className={`card-elevated rounded-xl p-6 flex flex-col justify-between ${
                  tier.featured ? 'ring-2 ring-[#1D4ED8]' : ''
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#1D4ED8]">{tier.audience}</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#071A34]">{tier.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-[#071A34] tabular-nums">
                      {tier.price}
                    </span>
                    <span className="text-xs text-slate-500">/ {tier.cadence}</span>
                  </div>
                  <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700">
                    {tier.limits.map((lim) => (
                      <li key={lim} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    selectPlan(tier.name);
                    setPlanModal(tier.name);
                  }}
                  className={`mt-6 w-full rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                    isSelected
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                      : tier.featured
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                      : 'border border-slate-300 bg-white text-[#071A34] hover:bg-slate-50'
                  }`}
                >
                  {isSelected ? 'Current Active Plan' : `Select ${tier.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Printable Certificate Modal */}
      {showCertModal && (
        <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="print-sheet w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-8 shadow-2xl">
            <div className="no-print flex items-center justify-between pb-4">
              <span className="text-xs font-medium text-slate-500">Printable Certificate Preview</span>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border-4 border-double border-[#071A34] bg-slate-50 p-8 text-center">
              <p className="font-display text-xs font-bold uppercase tracking-[0.22em] text-[#1D4ED8]">
                GST Seekhlo · Indian GST Practice Academy
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold text-[#071A34]">
                Certificate of GST Practice Proficiency
              </h2>
              <p className="mt-5 text-sm text-slate-600">Proudly presented to</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#071A34]">
                {state.user.fullName}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Role: {state.user.role} · Practice GSTIN: <span className="font-mono">{state.user.gstin}</span>
              </p>
              <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-slate-700">
                for completing hands-on GST workflow simulation covering GSTR-1 Outward Supplies,
                GSTR-2B ITC Reconciliation, Rule 88A GSTR-3B Set-Off, PMT-06 Challan Payment, and
                E-Way Bill compliance with{' '}
                <strong className="font-mono">{completionPercent}%</strong> module proficiency.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-300 pt-5 text-xs text-slate-600">
                <div className="text-left">
                  <p className="font-semibold text-slate-800">Issued Date</p>
                  <p>{new Date().toLocaleDateString('en-IN')}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#071A34]">
                    {completionPercent === 100 ? 'VERIFIED COMPLETION' : 'IN-PROGRESS RECORD'}
                  </p>
                  <p className="font-mono">{certId}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-800">GST Seekhlo Lab</p>
                  <p>Educational Simulation</p>
                </div>
              </div>
            </div>

            <div className="no-print mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                <Printer className="h-4 w-4" />
                Print / Save as PDF
              </button>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan Confirmation Modal */}
      {planModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#071A34]">
              {planModal} Activated (Simulation)
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Your practice workspace is now tagged with the <strong>{planModal}</strong> tier. All
              simulator modules remain ready for unlimited practice.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPlanModal(null)}
                className="rounded-lg bg-[#071A34] px-4 py-2 text-sm font-semibold text-white"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
