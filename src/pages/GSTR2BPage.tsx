import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCheck,
  Clock,
  Plus,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { AppPage, GSTR2BInvoice } from '../types/gst';
import { useGST } from '../context/GSTContext';
import {
  calculateInvoiceTaxes,
  formatINR,
  INDIAN_STATES,
  validateGSTINWithReason,
  validateHSNWithReason,
  validateInvoiceNoWithReason,
} from '../utils/gstEngine';

interface GSTR2BPageProps {
  onNavigate: (page: AppPage) => void;
}

type FilterMode = 'All' | 'Matched' | 'Pending Action' | 'Rejected';

export const GSTR2BPage: React.FC<GSTR2BPageProps> = ({ onNavigate }) => {
  const {
    state,
    eligibleITC,
    updateGstr2bStatus,
    acceptAllMatchedGstr2b,
    addDummyGstr2bInvoice,
  } = useGST();

  const [statementView, setStatementView] = useState<'2B' | '2A'>('2B');
  const [filter, setFilter] = useState<FilterMode>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPurchase, setShowAddPurchase] = useState(false);

  // Custom purchase modal state
  const [supplierGstin, setSupplierGstin] = useState('27AAACT2727Q1ZW');
  const [supplierName, setSupplierName] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [supplierStateCode, setSupplierStateCode] = useState('27');
  const [hsnCode, setHsnCode] = useState('8471');
  const [taxableVal, setTaxableVal] = useState('50000');
  const [gstRate, setGstRate] = useState<5 | 12 | 18 | 28>(18);
  const [addError, setAddError] = useState('');

  const periodPurchases = useMemo(
    () => state.gstr2bInvoices.filter((p) => p.period === state.user.returnPeriod),
    [state.gstr2bInvoices, state.user.returnPeriod]
  );

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodPurchases.filter((p) => {
      if (filter === 'Matched' && p.matchStatus !== 'Matched') return false;
      if (filter === 'Pending Action' && p.actionStatus !== 'Pending') return false;
      if (filter === 'Rejected' && p.actionStatus !== 'Rejected') return false;
      if (!q) return true;
      return (
        p.supplierName.toLowerCase().includes(q) ||
        p.supplierGstin.toLowerCase().includes(q) ||
        p.invoiceNo.toLowerCase().includes(q)
      );
    });
  }, [periodPurchases, filter, searchQuery]);

  const gstinHint = validateGSTINWithReason(supplierGstin);
  const invHint = invoiceNo ? validateInvoiceNoWithReason(invoiceNo) : null;
  const hsnHint = validateHSNWithReason(hsnCode);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      setAddError('Supplier Name is required.');
      return;
    }
    const invErr = validateInvoiceNoWithReason(invoiceNo);
    if (invErr) {
      setAddError(invErr);
      return;
    }
    const gstErr = validateGSTINWithReason(supplierGstin);
    if (gstErr) {
      setAddError(gstErr);
      return;
    }
    const hsnErr = validateHSNWithReason(hsnCode);
    if (hsnErr) {
      setAddError(hsnErr);
      return;
    }
    const taxable = Math.max(0, Number(taxableVal) || 0);
    if (taxable <= 0) {
      setAddError('Taxable Value must be positive (greater than ₹0).');
      return;
    }
    const calc = calculateInvoiceTaxes({
      supplierStateCode,
      placeOfSupplyCode: state.user.stateCode,
      taxableValue: taxable,
      gstRate,
    });
    const newItem: GSTR2BInvoice = {
      id: `pur-${Date.now()}`,
      period: state.user.returnPeriod,
      supplierGstin: supplierGstin.trim().toUpperCase(),
      supplierName: supplierName.trim(),
      invoiceNo: invoiceNo.trim().toUpperCase(),
      invoiceDate: '2026-04-17',
      supplyType: calc.supplyType,
      hsnCode: hsnCode.trim(),
      taxableValue: taxable,
      gstRate,
      igst: calc.igst,
      cgst: calc.cgst,
      sgst: calc.sgst,
      itcEligibility: 'Eligible',
      matchStatus: 'Matched',
      actionStatus: 'Pending',
    };
    addDummyGstr2bInvoice(newItem);
    setShowAddPurchase(false);
    setSupplierName('');
    setInvoiceNo('');
    setAddError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Inward Supplies & ITC Reconciliation</span>
              <span aria-hidden="true">·</span>
              <span>Period: {state.user.returnPeriod}</span>
              <span aria-hidden="true">·</span>
              <span>Synced Live with GSTR-3B</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#071A34]">
              GSTR-{statementView} Statement & IMS Action Desk
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStatementView('2B')}
                className={`rounded-md px-3 py-1.5 ${
                  statementView === '2B' ? 'bg-white text-[#071A34] shadow-xs' : 'text-slate-600'
                }`}
              >
                GSTR-2B (Static)
              </button>
              <button
                type="button"
                onClick={() => setStatementView('2A')}
                className={`rounded-md px-3 py-1.5 ${
                  statementView === '2A' ? 'bg-white text-[#071A34] shadow-xs' : 'text-slate-600'
                }`}
              >
                GSTR-2A (Dynamic)
              </button>
            </div>

            <button
              type="button"
              onClick={acceptAllMatchedGstr2b}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              <CheckCheck className="h-4 w-4" />
              Accept All Matched
            </button>

            <button
              type="button"
              onClick={() => setShowAddPurchase(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#071A34] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Sample Purchase
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Eligible ITC Summary Card */}
      <div className="rounded-xl border border-slate-800 bg-gradient-to-br from-[#071A34] to-[#0F2D56] p-6 text-white shadow-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-300">
              Real-Time Eligible ITC (Strictly from Accepted Invoices)
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Pending and Rejected invoices—including blocked Sec 17(5) hospitality/motor bills—are
              automatically excluded from GSTR-3B Table 4.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gstr3b')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            Apply in GSTR-3B Offset
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-300">IGST ITC Available</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums">{formatINR(eligibleITC.igst)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-300">CGST ITC Available</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums">{formatINR(eligibleITC.cgst)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-4">
            <p className="text-xs text-slate-300">SGST ITC Available</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums">{formatINR(eligibleITC.sgst)}</p>
          </div>
          <div className="rounded-lg border border-blue-400/30 bg-blue-500/15 p-4">
            <p className="text-xs text-blue-200">Total Eligible ITC ({eligibleITC.acceptedCount} Inv)</p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-400 tabular-nums">
              {formatINR(eligibleITC.total)}
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Purchase Table */}
      <div className="card-elevated rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Matched', 'Pending Action', 'Rejected'] as FilterMode[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === f
                    ? 'bg-[#071A34] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search supplier or GSTIN..."
                className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs"
              />
            </div>
            <span className="text-xs text-slate-500 hidden sm:inline">
              {filteredPurchases.length} of {periodPurchases.length}
            </span>
          </div>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Supplier & GSTIN</th>
                <th className="px-4 py-3">Invoice No. & Date</th>
                <th className="px-4 py-3">Match & ITC Rule</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">IGST</th>
                <th className="px-4 py-3 text-right">CGST</th>
                <th className="px-4 py-3 text-right">SGST</th>
                <th className="px-4 py-3">Action Status</th>
                <th className="px-4 py-3 text-right">Decide</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    No purchase invoices match this filter for {state.user.returnPeriod}.
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{inv.supplierName}</p>
                      <p className="font-mono text-xs text-slate-500">{inv.supplierGstin}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[#071A34]">{inv.invoiceNo}</p>
                      <p className="text-xs text-slate-500">
                        {inv.invoiceDate} · {inv.supplyType}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p
                        className={`font-semibold ${
                          inv.matchStatus === 'Matched' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {inv.matchStatus}
                      </p>
                      <p
                        className={
                          inv.itcEligibility.includes('Ineligible')
                            ? 'text-red-600 font-medium'
                            : inv.isRcm
                            ? 'text-blue-700 font-medium'
                            : 'text-slate-500'
                        }
                      >
                        {inv.itcEligibility}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatINR(inv.taxableValue)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.igst)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.cgst)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.sgst)}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {inv.actionStatus === 'Accepted' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="h-3.5 w-3.5" /> Accepted
                        </span>
                      )}
                      {inv.actionStatus === 'Pending' && (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Clock className="h-3.5 w-3.5" /> Pending
                        </span>
                      )}
                      {inv.actionStatus === 'Rejected' && (
                        <span className="inline-flex items-center gap-1 text-red-700">
                          <XCircle className="h-3.5 w-3.5" /> Rejected
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateGstr2bStatus(inv.id, 'Accepted')}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            inv.actionStatus === 'Accepted'
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                          }`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGstr2bStatus(inv.id, 'Pending')}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            inv.actionStatus === 'Pending'
                              ? 'bg-amber-600 text-white'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-amber-50 hover:text-amber-700'
                          }`}
                        >
                          Pending
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGstr2bStatus(inv.id, 'Rejected')}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                            inv.actionStatus === 'Rejected'
                              ? 'bg-red-600 text-white'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:text-red-700'
                          }`}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Sample Purchase Modal */}
      {showAddPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-[#071A34]">
                Add Dummy Inward Purchase Invoice
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPurchase(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddPurchase} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Supplier GSTIN *</label>
                  <input
                    type="text"
                    value={supplierGstin}
                    onChange={(e) => setSupplierGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {gstinHint && <p className="mt-1 text-[11px] text-amber-700">{gstinHint}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Supplier State</label>
                  <select
                    value={supplierStateCode}
                    onChange={(e) => setSupplierStateCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Supplier Name *</label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Western Office Depot"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Invoice No. *</label>
                  <input
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    placeholder="e.g. WOD/26/912"
                    maxLength={16}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {invHint && <p className="mt-1 text-[11px] text-amber-700">{invHint}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">HSN / SAC Code</label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    maxLength={8}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {hsnHint && <p className="mt-1 text-[11px] text-amber-700">{hsnHint}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Taxable Value (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={taxableVal}
                    onChange={(e) => setTaxableVal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">GST Rate</label>
                  <select
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value) as 5 | 12 | 18 | 28)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  >
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18%</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
              </div>

              {addError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {addError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPurchase(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white"
                >
                  Add to GSTR-2B
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
