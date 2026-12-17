import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AppPage, ChallanRecord } from '../types/gst';
import { useGST } from '../context/GSTContext';
import { formatINR, round2 } from '../utils/gstEngine';

interface ChallanPageProps {
  onNavigate: (page: AppPage) => void;
}

type ChallanTab = 'create' | 'history' | 'ledgers';

const emptyRow = () => ({ tax: 0, interest: 0, penalty: 0, fees: 0 });

export const ChallanPage: React.FC<ChallanPageProps> = ({ onNavigate }) => {
  const {
    state,
    gstr3bOffset,
    createChallan,
    simulateChallanPayment,
  } = useGST();

  const [tab, setTab] = useState<ChallanTab>('create');
  const [paymentMode, setPaymentMode] = useState<'E-Payment' | 'Over the Counter' | 'NEFT/RTGS'>(
    'E-Payment'
  );
  const [breakdown, setBreakdown] = useState<ChallanRecord['breakdown']>(() => ({
    igst: {
      tax: state.prefilledChallanTax?.igst ?? gstr3bOffset.netCashPayable.igst,
      interest: 0,
      penalty: 0,
      fees: 0,
    },
    cgst: {
      tax: state.prefilledChallanTax?.cgst ?? gstr3bOffset.netCashPayable.cgst,
      interest: 0,
      penalty: 0,
      fees: 0,
    },
    sgst: {
      tax: state.prefilledChallanTax?.sgst ?? gstr3bOffset.netCashPayable.sgst,
      interest: 0,
      penalty: 0,
      fees: 0,
    },
    cess: emptyRow(),
  }));

  const [activeChallan, setActiveChallan] = useState<ChallanRecord | null>(
    state.challans[0] ?? null
  );
  const [formError, setFormError] = useState('');

  // Ledger filters
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'ALL' | 'Cash Ledger' | 'Credit Ledger'>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');

  useEffect(() => {
    if (state.prefilledChallanTax) {
      setBreakdown({
        igst: { tax: state.prefilledChallanTax.igst, interest: 0, penalty: 0, fees: 0 },
        cgst: { tax: state.prefilledChallanTax.cgst, interest: 0, penalty: 0, fees: 0 },
        sgst: { tax: state.prefilledChallanTax.sgst, interest: 0, penalty: 0, fees: 0 },
        cess: emptyRow(),
      });
    }
  }, [state.prefilledChallanTax]);

  const updateCell = (
    head: keyof ChallanRecord['breakdown'],
    minor: 'tax' | 'interest' | 'penalty' | 'fees',
    val: string
  ) => {
    const num = Math.max(0, Number(val) || 0);
    setBreakdown((prev) => ({
      ...prev,
      [head]: {
        ...prev[head],
        [minor]: num,
      },
    }));
  };

  const sumHead = (h: { tax: number; interest: number; penalty: number; fees: number }) =>
    round2(h.tax + h.interest + h.penalty + h.fees);

  const grandTotal = round2(
    sumHead(breakdown.igst) +
      sumHead(breakdown.cgst) +
      sumHead(breakdown.sgst) +
      sumHead(breakdown.cess)
  );

  const handlePullFrom3B = () => {
    const shortfallIgst = Math.max(0, round2(gstr3bOffset.netCashPayable.igst - state.cashLedger.igst));
    const shortfallCgst = Math.max(0, round2(gstr3bOffset.netCashPayable.cgst - state.cashLedger.cgst));
    const shortfallSgst = Math.max(0, round2(gstr3bOffset.netCashPayable.sgst - state.cashLedger.sgst));
    setBreakdown({
      igst: { tax: shortfallIgst, interest: 0, penalty: 0, fees: 0 },
      cgst: { tax: shortfallCgst, interest: 0, penalty: 0, fees: 0 },
      sgst: { tax: shortfallSgst, interest: 0, penalty: 0, fees: 0 },
      cess: emptyRow(),
    });
  };

  const handleGenerateChallan = (e: React.FormEvent) => {
    e.preventDefault();
    if (grandTotal <= 0) {
      setFormError('Enter at least ₹1 in any Tax, Interest, Penalty, or Fees head to generate CPIN.');
      return;
    }
    if (paymentMode === 'Over the Counter' && grandTotal > 10000) {
      setFormError('Over the Counter GST challan limit is ₹10,000. Select E-Payment or NEFT/RTGS.');
      return;
    }
    setFormError('');
    const created = createChallan({ paymentMode, breakdown });
    setActiveChallan(created);
  };

  const currentChallanFromStore = activeChallan
    ? state.challans.find((c) => c.id === activeChallan.id) ?? activeChallan
    : null;

  const filteredLedgers = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return state.ledgerEntries.filter((entry) => {
      const typeOk = ledgerTypeFilter === 'ALL' || entry.ledgerType === ledgerTypeFilter;
      const searchOk =
        !q ||
        entry.description.toLowerCase().includes(q) ||
        entry.referenceNo.toLowerCase().includes(q);
      return typeOk && searchOk;
    });
  }, [state.ledgerEntries, ledgerTypeFilter, ledgerSearch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Form GST PMT-06</span>
              <span aria-hidden="true">·</span>
              <span>Cash & Credit Ledgers</span>
              <span aria-hidden="true">·</span>
              <span>GSTIN: {state.user.gstin}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#071A34]">
              Challan Creation (CPIN) & Electronic Ledgers
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'create', label: 'Create Challan (PMT-06)' },
                { id: 'history', label: `Challan History (${state.challans.length})` },
                { id: 'ledgers', label: 'Electronic Ledgers' },
              ] as { id: ChallanTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-[#071A34] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cash Ledger Balance Strip */}
      <div className="no-print grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Cash Ledger · IGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(state.cashLedger.igst)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Cash Ledger · CGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(state.cashLedger.cgst)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Cash Ledger · SGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(state.cashLedger.sgst)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Cash Ledger · Cess</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(state.cashLedger.cess)}
          </p>
        </div>
      </div>

      {tab === 'create' && (
        <div className="space-y-6">
          <form onSubmit={handleGenerateChallan} className="no-print card-elevated rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#071A34]">
                  Tax Liability & Minor Head Deposit Grid
                </h2>
                <p className="text-xs text-slate-500">
                  Values auto-fill from GSTR-3B Net Cash Payable or can be edited manually.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePullFrom3B}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Pull Net Cash Payable from GSTR-3B
              </button>
            </div>

            <div className="table-scroll overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Major Head</th>
                    <th className="px-4 py-3">Tax (₹)</th>
                    <th className="px-4 py-3">Interest (₹)</th>
                    <th className="px-4 py-3">Penalty (₹)</th>
                    <th className="px-4 py-3">Fees (₹)</th>
                    <th className="px-4 py-3 text-right">Head Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(['igst', 'cgst', 'sgst', 'cess'] as const).map((head) => (
                    <tr key={head}>
                      <td className="px-4 py-3 font-semibold uppercase text-[#071A34]">{head}</td>
                      {(['tax', 'interest', 'penalty', 'fees'] as const).map((minor) => (
                        <td key={minor} className="px-3 py-2.5">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={breakdown[head][minor]}
                            onChange={(e) => updateCell(head, minor, e.target.value)}
                            className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#071A34] tabular-nums">
                        {formatINR(sumHead(breakdown[head]))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-700">Payment Mode:</span>
                {(['E-Payment', 'Over the Counter', 'NEFT/RTGS'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      paymentMode === mode
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Total Challan Amount</p>
                  <p className="font-mono text-xl font-bold text-[#071A34] tabular-nums">
                    {formatINR(grandTotal)}
                  </p>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                >
                  Generate Challan (CPIN)
                </button>
              </div>
            </div>

            {formError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {formError}
              </p>
            )}
          </form>

          {/* Printable Challan Preview */}
          {currentChallanFromStore && (
            <div className="print-sheet card-elevated rounded-xl p-6">
              <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#1D4ED8]">
                    Printable Challan Receipt · Form GST PMT-06 (Simulated)
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-lg font-bold text-[#071A34] tabular-nums">
                      CPIN: {currentChallanFromStore.cpin}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        currentChallanFromStore.status === 'Paid'
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      Status: {currentChallanFromStore.status}
                    </span>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Challan
                  </button>
                  {currentChallanFromStore.status !== 'Paid' ? (
                    <button
                      type="button"
                      onClick={() => simulateChallanPayment(currentChallanFromStore.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Simulate Payment Success
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('gstr3b')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2D56]"
                    >
                      Return to GSTR-3B & File
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-500">Taxpayer GSTIN</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#071A34]">{state.user.gstin}</p>
                </div>
                <div>
                  <span className="text-slate-500">Legal Name</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{state.user.legalName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Payment Mode</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{currentChallanFromStore.paymentMode}</p>
                </div>
                <div>
                  <span className="text-slate-500">Bank CIN</span>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">
                    {currentChallanFromStore.cin ?? 'Pending Payment'}
                  </p>
                </div>
              </div>

              <div className="table-scroll mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs border border-slate-200">
                  <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Head</th>
                      <th className="px-4 py-2.5 text-right">Tax</th>
                      <th className="px-4 py-2.5 text-right">Interest</th>
                      <th className="px-4 py-2.5 text-right">Penalty</th>
                      <th className="px-4 py-2.5 text-right">Fees</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(['igst', 'cgst', 'sgst', 'cess'] as const).map((h) => {
                      const row = currentChallanFromStore.breakdown[h];
                      return (
                        <tr key={h}>
                          <td className="px-4 py-2 font-semibold uppercase">{h}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{formatINR(row.tax)}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{formatINR(row.interest)}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{formatINR(row.penalty)}</td>
                          <td className="px-4 py-2 text-right font-mono tabular-nums">{formatINR(row.fees)}</td>
                          <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums">
                            {formatINR(sumHead(row))}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={5} className="px-4 py-2.5 text-right">
                        Total Challan Amount
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[#071A34] tabular-nums">
                        {formatINR(currentChallanFromStore.totalAmount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {currentChallanFromStore.status === 'Paid' && (
                <div className="no-print mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Payment simulated! Head-wise tax amounts have been credited to your Electronic Cash
                    Ledger. You can now offset and file GSTR-3B.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="card-elevated rounded-xl overflow-hidden">
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">14-Digit CPIN</th>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {state.challans.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      No challans generated yet. Create a PMT-06 challan to generate a 14-digit CPIN.
                    </td>
                  </tr>
                ) : (
                  state.challans.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#071A34] tabular-nums">
                        {c.cpin}
                      </td>
                      <td className="px-5 py-3 text-slate-700">{c.period}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{c.paymentMode}</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatINR(c.totalAmount)}
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold">
                        <span className={c.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {c.status !== 'Paid' ? (
                          <button
                            type="button"
                            onClick={() => simulateChallanPayment(c.id)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Simulate Payment
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChallan(c);
                              setTab('create');
                            }}
                            className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                          >
                            View Receipt
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ledgers' && (
        <div className="print-sheet card-elevated rounded-xl overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#071A34]">
                Electronic Cash & Credit Ledger Statement
              </h2>
              <p className="text-xs text-slate-500">
                GSTIN: {state.user.gstin} · {state.user.legalName}
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Search CPIN / ARN..."
                  className="w-40 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
              <select
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value as typeof ledgerTypeFilter)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Ledgers</option>
                <option value="Cash Ledger">Cash Ledger</option>
                <option value="Credit Ledger">Credit Ledger</option>
              </select>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Statement
              </button>
            </div>
          </div>

          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Ledger</th>
                  <th className="px-4 py-3">Description & Reference</th>
                  <th className="px-4 py-3">Dr / Cr</th>
                  <th className="px-4 py-3 text-right">IGST</th>
                  <th className="px-4 py-3 text-right">CGST</th>
                  <th className="px-4 py-3 text-right">SGST</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredLedgers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                      No ledger entries match your search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredLedgers.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs text-slate-600">{entry.date}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#071A34]">
                        {entry.ledgerType}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-slate-900">{entry.description}</p>
                        <p className="font-mono text-xs text-slate-500">{entry.referenceNo}</p>
                      </td>
                      <td
                        className={`px-4 py-3 font-mono text-xs font-bold ${
                          entry.drCr === 'CR' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {entry.drCr}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(entry.igst)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(entry.cgst)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(entry.sgst)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
