import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AppPage } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { canCashLedgerCover, formatINR } from '../utils/gstEngine';

interface GSTR3BPageProps {
  onNavigate: (page: AppPage) => void;
}

export const GSTR3BPage: React.FC<GSTR3BPageProps> = ({ onNavigate }) => {
  const {
    state,
    outwardSummary,
    eligibleITC,
    gstr3bOffset,
    isGstr3bFiledForPeriod,
    setIgstCrossOrder,
    prefillChallanFromGstr3b,
    fileGstr3bReturn,
  } = useGST();

  const [showEvcModal, setShowEvcModal] = useState(false);
  const [demoOtp] = useState('482910');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [filedArn, setFiledArn] = useState<string | null>(null);
  const [crossRuleWarning, setCrossRuleWarning] = useState<string | null>(null);
  const [showPrintSlip, setShowPrintSlip] = useState(false);

  const cashSufficient = canCashLedgerCover(state.cashLedger, gstr3bOffset.netCashPayable);

  const shortfall = {
    igst: Math.max(0, gstr3bOffset.netCashPayable.igst - state.cashLedger.igst),
    cgst: Math.max(0, gstr3bOffset.netCashPayable.cgst - state.cashLedger.cgst),
    sgst: Math.max(0, gstr3bOffset.netCashPayable.sgst - state.cashLedger.sgst),
  };

  const handleProceedToChallan = () => {
    prefillChallanFromGstr3b({
      igst: shortfall.igst > 0 ? shortfall.igst : gstr3bOffset.netCashPayable.igst,
      cgst: shortfall.cgst > 0 ? shortfall.cgst : gstr3bOffset.netCashPayable.cgst,
      sgst: shortfall.sgst > 0 ? shortfall.sgst : gstr3bOffset.netCashPayable.sgst,
    });
    onNavigate('challan');
  };

  const handleVerifyOtpAndFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== demoOtp) {
      setOtpError(`Incorrect OTP. Enter the simulated EVC code ${demoOtp} shown above.`);
      return;
    }
    setOtpError('');
    const rec = fileGstr3bReturn();
    setFiledArn(rec.arn);
    setShowEvcModal(false);
    setOtpInput('');
  };

  const latest3BFiling = state.filedReturns.find(
    (r) => r.period === state.user.returnPeriod && r.returnType === 'GSTR-3B'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Monthly Summary & Tax Offset Return</span>
              <span aria-hidden="true">·</span>
              <span>Period: {state.user.returnPeriod}</span>
              <span aria-hidden="true">·</span>
              <span>Section 49 / Rule 88A Engine</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#071A34]">
              GSTR-3B Return & ITC Set-Off Matrix
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!cashSufficient && (
              <button
                type="button"
                onClick={handleProceedToChallan}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
              >
                <CreditCard className="h-4 w-4" />
                Proceed to Payment / Create Challan
              </button>
            )}
            <button
              type="button"
              disabled={!cashSufficient || isGstr3bFiledForPeriod}
              onClick={() => {
                setOtpInput('');
                setOtpError('');
                setShowEvcModal(true);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                !cashSufficient || isGstr3bFiledForPeriod
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {isGstr3bFiledForPeriod ? 'GSTR-3B Filed' : 'File GSTR-3B with Mock EVC/OTP'}
            </button>
          </div>
        </div>

        {!cashSufficient && gstr3bOffset.totalCashPayable > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Cash Payable Required Before Filing:</strong> Net cash liability of{' '}
                <span className="font-mono font-bold tabular-nums">
                  {formatINR(gstr3bOffset.totalCashPayable)}
                </span>{' '}
                exists after ITC offset. Deposit shortfall via PMT-06 Challan to enable EVC filing.
              </span>
            </div>
          </div>
        )}

        {(filedArn || latest3BFiling) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                <strong>GSTR-3B Successfully Filed</strong> for {state.user.returnPeriod} · Mock ARN:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {filedArn ?? latest3BFiling?.arn}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPrintSlip(true)}
                className="inline-flex items-center gap-1 font-semibold text-[#071A34] hover:underline"
              >
                <Printer className="h-3.5 w-3.5" />
                Print GSTR-3B Summary
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
              >
                View Certificate & Tracker
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Auto-populated 3.1 & 4 Summary Cards */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-elevated rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#071A34]">
              3.1 Outward Supplies Tax Liability (From GSTR-1)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('gstr1')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Edit in GSTR-1
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Taxable</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {formatINR(outwardSummary.taxable, false)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">IGST</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {formatINR(gstr3bOffset.outwardLiability.igst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">CGST</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {formatINR(gstr3bOffset.outwardLiability.cgst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">SGST</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {formatINR(gstr3bOffset.outwardLiability.sgst)}
              </p>
            </div>
          </div>
        </div>

        <div className="card-elevated rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#071A34]">
              4. Eligible ITC Available (GSTR-2B + Credit Ledger)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('gstr2b')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Review GSTR-2B
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Accepted Inv.</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {eligibleITC.acceptedCount}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">IGST ITC</p>
              <p className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {formatINR(gstr3bOffset.availableITC.igst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">CGST ITC</p>
              <p className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {formatINR(gstr3bOffset.availableITC.cgst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">SGST ITC</p>
              <p className="mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {formatINR(gstr3bOffset.availableITC.sgst)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 6.1 Exact Statutory ITC Offset Matrix */}
      <div className="no-print card-elevated rounded-xl overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#071A34]">
              6.1 Payment of Tax & Statutory ITC Offset Matrix
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              IGST ITC is exhausted first across IGST → CGST/SGST. CGST & SGST credits never cross-settle each other.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-600 font-medium">Excess IGST Order:</span>
            <select
              value={state.igstCrossOrder}
              onChange={(e) => setIgstCrossOrder(e.target.value as 'CGST_FIRST' | 'SGST_FIRST')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="CGST_FIRST">IGST → CGST first, then SGST</option>
              <option value="SGST_FIRST">IGST → SGST first, then CGST</option>
            </select>
          </div>
        </div>

        {crossRuleWarning && (
          <div className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-6 py-3 text-xs text-red-800">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 shrink-0 text-red-600" />
              <span>{crossRuleWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setCrossRuleWarning(null)}
              className="font-semibold text-red-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Tax Head</th>
                <th className="px-5 py-3 text-right">Outward Liability</th>
                <th className="px-5 py-3 text-right">Paid via IGST ITC</th>
                <th className="px-5 py-3 text-right">Paid via CGST ITC</th>
                <th className="px-5 py-3 text-right">Paid via SGST ITC</th>
                <th className="px-5 py-3 text-right">Net Cash Payable</th>
                <th className="px-5 py-3 text-right">Cash Ledger Bal.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-5 py-3.5 font-semibold text-[#071A34]">IGST</td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                  {formatINR(gstr3bOffset.outwardLiability.igst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.igstFromIgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.igstFromCgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.igstFromSgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-bold text-[#071A34] tabular-nums">
                  {formatINR(gstr3bOffset.netCashPayable.igst)}
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-mono font-semibold tabular-nums ${
                    state.cashLedger.igst >= gstr3bOffset.netCashPayable.igst
                      ? 'text-emerald-700'
                      : 'text-red-600'
                  }`}
                >
                  {formatINR(state.cashLedger.igst)}
                </td>
              </tr>

              <tr>
                <td className="px-5 py-3.5 font-semibold text-[#071A34]">CGST</td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                  {formatINR(gstr3bOffset.outwardLiability.cgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.cgstFromIgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.cgstFromCgst)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setCrossRuleWarning(
                        'Rule 88A / Section 49(5) Violation Blocked: SGST Input Tax Credit can NEVER be utilized to pay CGST liability.'
                      )
                    }
                    className="font-mono text-xs text-red-600 underline decoration-dotted hover:text-red-800"
                    title="Click to view GST law explanation"
                  >
                    Blocked (Rule)
                  </button>
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-bold text-[#071A34] tabular-nums">
                  {formatINR(gstr3bOffset.netCashPayable.cgst)}
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-mono font-semibold tabular-nums ${
                    state.cashLedger.cgst >= gstr3bOffset.netCashPayable.cgst
                      ? 'text-emerald-700'
                      : 'text-red-600'
                  }`}
                >
                  {formatINR(state.cashLedger.cgst)}
                </td>
              </tr>

              <tr>
                <td className="px-5 py-3.5 font-semibold text-[#071A34]">SGST</td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                  {formatINR(gstr3bOffset.outwardLiability.sgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.sgstFromIgst)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setCrossRuleWarning(
                        'Rule 88A / Section 49(5) Violation Blocked: CGST Input Tax Credit can NEVER be utilized to pay SGST liability.'
                      )
                    }
                    className="font-mono text-xs text-red-600 underline decoration-dotted hover:text-red-800"
                    title="Click to view GST law explanation"
                  >
                    Blocked (Rule)
                  </button>
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {formatINR(gstr3bOffset.paidByITC.sgstFromSgst)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono font-bold text-[#071A34] tabular-nums">
                  {formatINR(gstr3bOffset.netCashPayable.sgst)}
                </td>
                <td
                  className={`px-5 py-3.5 text-right font-mono font-semibold tabular-nums ${
                    state.cashLedger.sgst >= gstr3bOffset.netCashPayable.sgst
                      ? 'text-emerald-700'
                      : 'text-red-600'
                  }`}
                >
                  {formatINR(state.cashLedger.sgst)}
                </td>
              </tr>

              <tr className="bg-slate-50 font-semibold">
                <td className="px-5 py-3.5 text-[#071A34]">Totals</td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                  {formatINR(gstr3bOffset.totalTaxLiability)}
                </td>
                <td colSpan={3} className="px-5 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  Total ITC Offset: {formatINR(gstr3bOffset.totalITCUtilized)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-[#1D4ED8] tabular-nums">
                  {formatINR(gstr3bOffset.totalCashPayable)}
                </td>
                <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                  {formatINR(state.cashLedger.igst + state.cashLedger.cgst + state.cashLedger.sgst)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Carry-Forward & Cash Action Callout */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-elevated rounded-xl p-5">
          <h3 className="font-display text-sm font-bold text-[#071A34]">
            Unused ITC Carry-Forward (Electronic Credit Ledger)
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">IGST Carry-Fwd</p>
              <p className="mt-1 font-mono font-bold tabular-nums">
                {formatINR(gstr3bOffset.carryForwardITC.igst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">CGST Carry-Fwd</p>
              <p className="mt-1 font-mono font-bold tabular-nums">
                {formatINR(gstr3bOffset.carryForwardITC.cgst)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">SGST Carry-Fwd</p>
              <p className="mt-1 font-mono font-bold tabular-nums">
                {formatINR(gstr3bOffset.carryForwardITC.sgst)}
              </p>
            </div>
          </div>
        </div>

        <div className="card-elevated rounded-xl p-5 flex flex-col justify-between">
          {cashSufficient ? (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
              <div>
                <p className="font-display text-sm font-bold text-emerald-900">
                  Electronic Cash Ledger Covers Net Payable
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  You can proceed directly to file GSTR-3B using the simulated EVC/OTP verification.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-display text-sm font-bold text-[#071A34]">
                  Insufficient Cash Ledger Balance to Offset Tax
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Shortfall — IGST: <span className="font-mono font-semibold">{formatINR(shortfall.igst)}</span> · CGST:{' '}
                  <span className="font-mono font-semibold">{formatINR(shortfall.cgst)}</span> · SGST:{' '}
                  <span className="font-mono font-semibold">{formatINR(shortfall.sgst)}</span>. Generate PMT-06 challan to credit Cash Ledger.
                </p>
              </div>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            {!cashSufficient ? (
              <button
                type="button"
                onClick={handleProceedToChallan}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                <IndianRupee className="h-3.5 w-3.5" />
                Auto-Fill Challan PMT-06
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : !isGstr3bFiledForPeriod ? (
              <button
                type="button"
                onClick={() => setShowEvcModal(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2D56]"
              >
                File GSTR-3B with Mock EVC/OTP
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mock EVC / OTP Verification Modal */}
      {showEvcModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-[#071A34]">
                Verify & File GSTR-3B (Mock EVC)
              </h3>
              <button
                type="button"
                onClick={() => setShowEvcModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleVerifyOtpAndFile} className="mt-4 space-y-4">
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
                Simulated OTP sent to {state.user.mobile} / {state.user.email}:{' '}
                <span className="font-mono text-sm font-bold tracking-widest">{demoOtp}</span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">ITC Utilized:</span>
                  <span className="font-mono font-semibold">{formatINR(gstr3bOffset.totalITCUtilized)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Cash Ledger Deducted:</span>
                  <span className="font-mono font-semibold">{formatINR(gstr3bOffset.totalCashPayable)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Enter 6-Digit Simulated EVC OTP *
                </label>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 482910"
                  maxLength={6}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-widest"
                />
              </div>

              {otpError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {otpError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEvcModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Verify OTP & File Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable GSTR-3B Summary Slip */}
      {showPrintSlip && latest3BFiling && (
        <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="print-sheet w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500">Printable GSTR-3B Summary</span>
              <button
                type="button"
                onClick={() => setShowPrintSlip(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3">
                <p className="font-bold uppercase tracking-wider text-[#1D4ED8]">
                  GST Seekhlo · Simulated GSTR-3B Acknowledgment
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#071A34]">
                  Form GSTR-3B — {latest3BFiling.period}
                </h3>
                <p className="mt-0.5 font-mono text-slate-600">
                  Mock ARN: {latest3BFiling.arn} · GSTIN: {state.user.gstin}
                </p>
              </div>
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50">
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-600">Total Outward Tax Liability</span>
                  <span className="font-mono font-bold tabular-nums">{formatINR(gstr3bOffset.totalTaxLiability)}</span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-600">Total ITC Set-Off (Rule 88A)</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {formatINR(gstr3bOffset.totalITCUtilized)}
                  </span>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-slate-600">Net Cash Paid via Cash Ledger</span>
                  <span className="font-mono font-bold tabular-nums">{formatINR(gstr3bOffset.totalCashPayable)}</span>
                </div>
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
                onClick={() => setShowPrintSlip(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
