import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Edit2,
  FileCheck2,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppPage, GSTR1Category, GSTR1Invoice } from '../types/gst';
import { useGST } from '../context/GSTContext';
import {
  calculateInvoiceTaxes,
  formatINR,
  INDIAN_STATES,
  round2,
  validateGSTINWithReason,
  validateHSNWithReason,
  validateInvoiceNoWithReason,
} from '../utils/gstEngine';

interface GSTR1PageProps {
  onNavigate: (page: AppPage) => void;
}

type GSTR1Tab = 'B2B' | 'B2CL' | 'B2CS' | 'CDNR' | 'HSN';

export const GSTR1Page: React.FC<GSTR1PageProps> = ({ onNavigate }) => {
  const {
    state,
    outwardSummary,
    isGstr1FiledForPeriod,
    addOrUpdateGstr1Invoice,
    deleteGstr1Invoice,
    fileGstr1Return,
  } = useGST();

  const [activeTab, setActiveTab] = useState<GSTR1Tab>('B2B');
  const [amendmentMode, setAmendmentMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [supplyFilter, setSupplyFilter] = useState<'ALL' | 'INTRA' | 'INTER'>('ALL');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showFileModal, setShowFileModal] = useState(false);
  const [filedArnBanner, setFiledArnBanner] = useState<string | null>(null);
  const [showPrintSummary, setShowPrintSummary] = useState(false);

  // Invoice form state
  const [category, setCategory] = useState<GSTR1Category>('B2B');
  const [noteType, setNoteType] = useState<'Invoice' | 'Credit Note' | 'Debit Note'>('Invoice');
  const [recipientGstin, setRecipientGstin] = useState('27AABCS1429B1Z5');
  const [recipientName, setRecipientName] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('2026-04-18');
  const [posCode, setPosCode] = useState(state.user.stateCode);
  const [hsnCode, setHsnCode] = useState('8471');
  const [inputMode, setInputMode] = useState<'qty' | 'direct'>('qty');
  const [quantity, setQuantity] = useState('1');
  const [unitRate, setUnitRate] = useState('50000');
  const [discount, setDiscount] = useState('0');
  const [directTaxable, setDirectTaxable] = useState('50000');
  const [gstRate, setGstRate] = useState<5 | 12 | 18 | 28>(18);
  const [formError, setFormError] = useState('');

  const periodInvoices = useMemo(
    () => state.gstr1Invoices.filter((inv) => inv.period === state.user.returnPeriod),
    [state.gstr1Invoices, state.user.returnPeriod]
  );

  const tabInvoices = useMemo(() => {
    if (activeTab === 'HSN') return periodInvoices;
    const q = searchQuery.trim().toLowerCase();
    return periodInvoices.filter((inv) => {
      if (inv.category !== activeTab) return false;
      const isIntra = inv.placeOfSupplyCode === state.user.stateCode;
      if (supplyFilter === 'INTRA' && !isIntra) return false;
      if (supplyFilter === 'INTER' && isIntra) return false;
      if (!q) return true;
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.recipientName.toLowerCase().includes(q) ||
        inv.recipientGstin.toLowerCase().includes(q) ||
        inv.hsnCode.toLowerCase().includes(q)
      );
    });
  }, [periodInvoices, activeTab, searchQuery, supplyFilter, state.user.stateCode]);

  const hsnSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        hsnCode: string;
        qty: number;
        taxable: number;
        igst: number;
        cgst: number;
        sgst: number;
        totalValue: number;
      }
    >();
    periodInvoices.forEach((inv) => {
      const sign = inv.noteType === 'Credit Note' ? -1 : 1;
      const prev = map.get(inv.hsnCode) ?? {
        hsnCode: inv.hsnCode,
        qty: 0,
        taxable: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
        totalValue: 0,
      };
      map.set(inv.hsnCode, {
        hsnCode: inv.hsnCode,
        qty: prev.qty + sign * inv.quantity,
        taxable: round2(prev.taxable + sign * inv.taxableValue),
        igst: round2(prev.igst + sign * inv.igst),
        cgst: round2(prev.cgst + sign * inv.cgst),
        sgst: round2(prev.sgst + sign * inv.sgst),
        totalValue: Math.round(prev.totalValue + sign * inv.totalValue),
      });
    });
    return Array.from(map.values());
  }, [periodInvoices]);

  const computedTaxable = useMemo(() => {
    if (inputMode === 'direct') {
      return Math.max(0, round2(Number(directTaxable) || 0));
    }
    const q = Math.max(0, Number(quantity) || 0);
    const r = Math.max(0, Number(unitRate) || 0);
    const d = Math.max(0, Number(discount) || 0);
    return Math.max(0, round2(q * r - d));
  }, [inputMode, directTaxable, quantity, unitRate, discount]);

  const liveTaxPreview = useMemo(
    () =>
      calculateInvoiceTaxes({
        supplierStateCode: state.user.stateCode,
        placeOfSupplyCode: posCode,
        taxableValue: computedTaxable,
        gstRate,
      }),
    [state.user.stateCode, posCode, computedTaxable, gstRate]
  );

  // Live field hints
  const gstinHint =
    category === 'B2B' || category === 'CDNR' ? validateGSTINWithReason(recipientGstin) : null;
  const hsnHint = validateHSNWithReason(hsnCode);
  const invNoHint = validateInvoiceNoWithReason(invoiceNo);

  const openAddModal = (presetCat?: GSTR1Category) => {
    const targetCat = presetCat ?? (activeTab === 'HSN' ? 'B2B' : activeTab);
    setEditingId(null);
    setCategory(targetCat);
    setNoteType(targetCat === 'CDNR' ? 'Credit Note' : 'Invoice');
    setRecipientGstin(targetCat === 'B2B' || targetCat === 'CDNR' ? '08AAACT2727Q1ZW' : '');
    setRecipientName(targetCat === 'B2CS' ? 'Walk-in Retail Customers' : '');
    setInvoiceNo(
      `${targetCat === 'CDNR' ? 'CN' : 'INV'}/26-27/${String(periodInvoices.length + 1).padStart(3, '0')}`
    );
    setInvoiceDate('2026-04-18');
    setPosCode(targetCat === 'B2CL' ? '27' : state.user.stateCode);
    setHsnCode('8471');
    setInputMode('qty');
    setQuantity('1');
    setUnitRate(targetCat === 'B2CL' ? '280000' : '50000');
    setDiscount('0');
    setDirectTaxable(targetCat === 'B2CL' ? '280000' : '50000');
    setGstRate(18);
    setFormError('');
    setShowFormModal(true);
  };

  const openEditModal = (inv: GSTR1Invoice) => {
    setEditingId(inv.id);
    setCategory(inv.category);
    setNoteType(inv.noteType ?? 'Invoice');
    setRecipientGstin(inv.recipientGstin);
    setRecipientName(inv.recipientName);
    setInvoiceNo(inv.invoiceNo);
    setInvoiceDate(inv.invoiceDate);
    setPosCode(inv.placeOfSupplyCode);
    setHsnCode(inv.hsnCode);
    setInputMode('qty');
    setQuantity(String(inv.quantity));
    setUnitRate(String(inv.unitRate));
    setDiscount(String(inv.discount));
    setDirectTaxable(String(inv.taxableValue));
    setGstRate(inv.gstRate);
    setFormError('');
    setShowFormModal(true);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) {
      setFormError('Recipient / Customer Name is required.');
      return;
    }
    const invCheck = validateInvoiceNoWithReason(invoiceNo);
    if (invCheck) {
      setFormError(invCheck);
      return;
    }
    if (!invoiceDate) {
      setFormError('Please select a valid Invoice Date within the tax period.');
      return;
    }
    if (category === 'B2B' || category === 'CDNR') {
      const gstCheck = validateGSTINWithReason(recipientGstin);
      if (gstCheck) {
        setFormError(gstCheck);
        return;
      }
      if (recipientGstin.trim().toUpperCase() === state.user.gstin) {
        setFormError('Recipient GSTIN cannot be identical to your own Supplier GSTIN.');
        return;
      }
    }
    const hsnCheck = validateHSNWithReason(hsnCode);
    if (hsnCheck) {
      setFormError(hsnCheck);
      return;
    }
    if (category === 'B2CL' && posCode === state.user.stateCode) {
      setFormError('B2C Large applies only to Inter-State supplies (Place of Supply ≠ Supplier State).');
      return;
    }
    if (category === 'B2CL' && computedTaxable <= 250000) {
      setFormError('B2C Large applies when Inter-State Taxable/Invoice Value exceeds ₹2,50,000. Use B2C Small otherwise.');
      return;
    }
    if (computedTaxable <= 0) {
      setFormError('Taxable Value must be positive (greater than ₹0).');
      return;
    }

    const posObj = INDIAN_STATES.find((s) => s.code === posCode) ?? INDIAN_STATES[0];
    const invoice: GSTR1Invoice = {
      id: editingId ?? `inv-${Date.now()}`,
      period: state.user.returnPeriod,
      category,
      noteType: category === 'CDNR' ? noteType : 'Invoice',
      recipientGstin: category === 'B2B' || category === 'CDNR' ? recipientGstin.trim().toUpperCase() : '',
      recipientName: recipientName.trim(),
      invoiceNo: invoiceNo.trim().toUpperCase(),
      invoiceDate,
      placeOfSupplyCode: posObj.code,
      placeOfSupplyName: posObj.name,
      hsnCode: hsnCode.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      unitRate: Math.max(0, Number(unitRate) || computedTaxable),
      discount: Math.max(0, Number(discount) || 0),
      taxableValue: computedTaxable,
      gstRate,
      igst: liveTaxPreview.igst,
      cgst: liveTaxPreview.cgst,
      sgst: liveTaxPreview.sgst,
      totalValue: liveTaxPreview.totalValue,
      isAmendment: amendmentMode,
    };

    addOrUpdateGstr1Invoice(invoice);
    setShowFormModal(false);
  };

  const handleConfirmFile = () => {
    const rec = fileGstr1Return(amendmentMode);
    setFiledArnBanner(rec.arn);
    setShowFileModal(false);
  };

  const latestGstr1Filing = state.filedReturns.find(
    (r) => r.period === state.user.returnPeriod && (r.returnType === 'GSTR-1' || r.returnType === 'GSTR-1A')
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Outward Supplies Return</span>
              <span aria-hidden="true">·</span>
              <span>Supplier State: {state.user.stateCode} - {state.user.stateName}</span>
              <span aria-hidden="true">·</span>
              <span>Period: {state.user.returnPeriod}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#071A34]">
              {amendmentMode ? 'GSTR-1A (Same-Period Amendment)' : 'GSTR-1 (Details of Outward Supplies)'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isGstr1FiledForPeriod && (
              <button
                type="button"
                onClick={() => setAmendmentMode(!amendmentMode)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  amendmentMode
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {amendmentMode ? 'Exit GSTR-1A Mode' : 'Open GSTR-1A Amendments'}
              </button>
            )}
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#071A34] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Record
            </button>
            <button
              type="button"
              onClick={() => setShowFileModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <FileCheck2 className="h-4 w-4" />
              {amendmentMode ? 'File GSTR-1A Amendment' : 'Generate Summary & File GSTR-1'}
            </button>
          </div>
        </div>

        {(filedArnBanner || latestGstr1Filing) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>{latestGstr1Filing?.returnType ?? 'GSTR-1'} Filed</strong> for {state.user.returnPeriod} · Mock ARN:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {filedArnBanner ?? latestGstr1Filing?.arn}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPrintSummary(true)}
                className="inline-flex items-center gap-1 font-semibold text-[#071A34] hover:underline"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Return Summary
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gstr2b')}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
              >
                Proceed to GSTR-2B
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Outward Tax Summary Strip */}
      <div className="no-print grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Net Taxable Value</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(outwardSummary.taxable)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Total IGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(outwardSummary.igst)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Total CGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(outwardSummary.cgst)}
          </p>
        </div>
        <div className="card-elevated rounded-xl p-4">
          <p className="text-xs text-slate-500">Total SGST</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#071A34] tabular-nums">
            {formatINR(outwardSummary.sgst)}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-xl bg-gradient-to-br from-[#071A34] to-[#0F2D56] p-4 text-white">
          <p className="text-xs text-blue-200">Total Outward Value</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums">
            {formatINR(outwardSummary.totalValue, false)}
          </p>
        </div>
      </div>

      {/* Section Tabs + Search/Filter */}
      <div className="no-print card-elevated rounded-xl overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {(
              [
                { id: 'B2B', label: 'B2B Invoices' },
                { id: 'B2CL', label: 'B2C Large' },
                { id: 'B2CS', label: 'B2C Small' },
                { id: 'CDNR', label: 'Credit/Debit Notes' },
                { id: 'HSN', label: 'HSN Summary' },
              ] as { id: GSTR1Tab; label: string }[]
            ).map((t) => {
              const count =
                t.id === 'HSN'
                  ? hsnSummary.length
                  : periodInvoices.filter((i) => i.category === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === t.id
                      ? 'bg-[#071A34] text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-mono opacity-80 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {activeTab !== 'HSN' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search invoice, GSTIN, HSN..."
                  className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs"
                />
              </div>
              <select
                value={supplyFilter}
                onChange={(e) => setSupplyFilter(e.target.value as typeof supplyFilter)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Supplies</option>
                <option value="INTRA">Intra-State (CGST+SGST)</option>
                <option value="INTER">Inter-State (IGST)</option>
              </select>
            </div>
          )}
        </div>

        {/* Table Content */}
        {activeTab === 'HSN' ? (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">HSN Code</th>
                  <th className="px-5 py-3 text-right">Net Qty</th>
                  <th className="px-5 py-3 text-right">Taxable Value</th>
                  <th className="px-5 py-3 text-right">IGST</th>
                  <th className="px-5 py-3 text-right">CGST</th>
                  <th className="px-5 py-3 text-right">SGST</th>
                  <th className="px-5 py-3 text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {hsnSummary.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                      No HSN records yet for {state.user.returnPeriod}. Add invoices in B2B or B2C tabs.
                    </td>
                  </tr>
                ) : (
                  hsnSummary.map((row) => (
                    <tr key={row.hsnCode} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono font-semibold text-[#071A34]">{row.hsnCode}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{row.qty}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(row.taxable)}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(row.igst)}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(row.cgst)}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{formatINR(row.sgst)}</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatINR(row.totalValue, false)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Invoice / Note No.</th>
                  <th className="px-4 py-3">Recipient / GSTIN</th>
                  <th className="px-4 py-3">Place of Supply</th>
                  <th className="px-4 py-3">HSN · Rate</th>
                  <th className="px-4 py-3 text-right">Taxable</th>
                  <th className="px-4 py-3 text-right">IGST</th>
                  <th className="px-4 py-3 text-right">CGST</th>
                  <th className="px-4 py-3 text-right">SGST</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tabInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        No matching {activeTab} entries found for {state.user.returnPeriod}.
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddModal(activeTab)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add {activeTab} Entry
                      </button>
                    </td>
                  </tr>
                ) : (
                  tabInvoices.map((inv) => {
                    const isCredit = inv.noteType === 'Credit Note';
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-semibold text-[#071A34]">{inv.invoiceNo}</p>
                          <p className="text-xs text-slate-500">
                            {inv.invoiceDate}
                            {inv.noteType && inv.noteType !== 'Invoice' ? ` · ${inv.noteType}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{inv.recipientName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {inv.recipientGstin || 'Unregistered B2C'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {inv.placeOfSupplyCode} - {inv.placeOfSupplyName}
                          <p className="text-slate-500">
                            {inv.placeOfSupplyCode === state.user.stateCode ? 'Intra-State' : 'Inter-State'}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                          {inv.hsnCode} · {inv.gstRate}%
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {isCredit ? '-' : ''}
                          {formatINR(inv.taxableValue)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.igst)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.cgst)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(inv.sgst)}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#071A34] tabular-nums">
                          {isCredit ? '-' : ''}
                          {formatINR(inv.totalValue, false)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(inv)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              title="Edit invoice"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteGstr1Invoice(inv.id)}
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              title="Delete invoice"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Invoice Modal with Live Format Hints */}
      {showFormModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="font-display text-lg font-bold text-[#071A34]">
                {editingId ? 'Edit GSTR-1 Supply Record' : 'Add Outward Supply Record'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Supply Table</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GSTR1Category)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="B2B">B2B (Registered)</option>
                    <option value="B2CL">B2C Large (Inter &gt; ₹2.5L)</option>
                    <option value="B2CS">B2C Small</option>
                    <option value="CDNR">Credit / Debit Note</option>
                  </select>
                </div>

                {category === 'CDNR' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Note Type</label>
                    <select
                      value={noteType}
                      onChange={(e) => setNoteType(e.target.value as 'Credit Note' | 'Debit Note')}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Credit Note">Credit Note (Reduces Tax)</option>
                      <option value="Debit Note">Debit Note (Adds Tax)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Place of Supply State
                  </label>
                  <select
                    value={posCode}
                    onChange={(e) => setPosCode(e.target.value)}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(category === 'B2B' || category === 'CDNR') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Recipient GSTIN *
                    </label>
                    <input
                      type="text"
                      value={recipientGstin}
                      onChange={(e) => setRecipientGstin(e.target.value.toUpperCase())}
                      placeholder="e.g. 27AABCS1429B1Z5"
                      maxLength={15}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                    />
                    {gstinHint ? (
                      <p className="mt-1 text-[11px] text-amber-700">{gstinHint}</p>
                    ) : (
                      <p className="mt-1 text-[11px] text-emerald-700">Valid 15-character GSTIN format</p>
                    )}
                  </div>
                )}
                <div className={category === 'B2B' || category === 'CDNR' ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-semibold text-slate-700">
                    Recipient / Party Name *
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Jaipur Electronics Pvt Ltd"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Invoice / Note No. *
                  </label>
                  <input
                    type="text"
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    maxLength={16}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {invNoHint && <p className="mt-1 text-[11px] text-amber-700">{invNoHint}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Date *</label>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">HSN / SAC Code *</label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    placeholder="e.g. 8471"
                    maxLength={8}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {hsnHint && <p className="mt-1 text-[11px] text-amber-700">{hsnHint}</p>}
                </div>
              </div>

              {/* Taxable Value Calculation Mode */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Taxable Value Computation
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setInputMode('qty')}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        inputMode === 'qty' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Qty × Rate - Discount
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode('direct')}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        inputMode === 'direct' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Direct Taxable Value
                    </button>
                  </div>
                </div>

                {inputMode === 'qty' ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs text-slate-600">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600">Unit Rate (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={unitRate}
                        onChange={(e) => setUnitRate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600">Discount (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600">GST Rate</label>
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
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-slate-600">Taxable Value (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={directTaxable}
                        onChange={(e) => setDirectTaxable(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600">GST Rate</label>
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
                )}

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-xs sm:grid-cols-5">
                  <div>
                    <span className="text-slate-500">Supply Type</span>
                    <p className="font-semibold text-[#071A34]">{liveTaxPreview.supplyType}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Taxable</span>
                    <p className="font-mono font-semibold tabular-nums">{formatINR(computedTaxable)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">IGST</span>
                    <p className="font-mono font-semibold tabular-nums">{formatINR(liveTaxPreview.igst)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">CGST + SGST</span>
                    <p className="font-mono font-semibold tabular-nums">
                      {formatINR(liveTaxPreview.cgst)} + {formatINR(liveTaxPreview.sgst)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Invoice Total (Rounded)</span>
                    <p className="font-mono font-bold text-[#1D4ED8] tabular-nums">
                      {formatINR(liveTaxPreview.totalValue, false)}
                    </p>
                  </div>
                </div>
              </div>

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  {editingId ? 'Save Changes' : 'Add Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Summary & File Modal */}
      {showFileModal && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#071A34]">
              Confirm {amendmentMode ? 'GSTR-1A' : 'GSTR-1'} Summary & File
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Return Period: {state.user.returnPeriod} · GSTIN: {state.user.gstin}
            </p>

            <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-sm">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-slate-600">Records Included</span>
                <span className="font-mono font-semibold tabular-nums">{periodInvoices.length}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-slate-600">Net Taxable Value</span>
                <span className="font-mono font-semibold tabular-nums">{formatINR(outwardSummary.taxable)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-slate-600">IGST Liability</span>
                <span className="font-mono font-semibold tabular-nums">{formatINR(outwardSummary.igst)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-slate-600">CGST + SGST Liability</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatINR(outwardSummary.cgst)} + {formatINR(outwardSummary.sgst)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowFileModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmFile}
                className="rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                Submit & Generate Mock ARN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable GSTR-1 Return Summary */}
      {showPrintSummary && latestGstr1Filing && (
        <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="print-sheet w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500">Printable Return Summary</span>
              <button
                type="button"
                onClick={() => setShowPrintSummary(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  GST Seekhlo · Simulated Return Summary
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#071A34]">
                  Form {latestGstr1Filing.returnType} — {latestGstr1Filing.period}
                </h3>
                <p className="mt-1 font-mono text-xs text-slate-600">
                  Mock ARN: {latestGstr1Filing.arn} · GSTIN: {state.user.gstin}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div className="rounded border border-slate-200 p-2.5">
                  <span className="text-slate-500">Taxable</span>
                  <p className="font-mono font-bold tabular-nums">{formatINR(outwardSummary.taxable)}</p>
                </div>
                <div className="rounded border border-slate-200 p-2.5">
                  <span className="text-slate-500">IGST</span>
                  <p className="font-mono font-bold tabular-nums">{formatINR(outwardSummary.igst)}</p>
                </div>
                <div className="rounded border border-slate-200 p-2.5">
                  <span className="text-slate-500">CGST</span>
                  <p className="font-mono font-bold tabular-nums">{formatINR(outwardSummary.cgst)}</p>
                </div>
                <div className="rounded border border-slate-200 p-2.5">
                  <span className="text-slate-500">SGST</span>
                  <p className="font-mono font-bold tabular-nums">{formatINR(outwardSummary.sgst)}</p>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Records Filed: {periodInvoices.length} · Filed Timestamp: {latestGstr1Filing.filedAt}
              </p>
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
                onClick={() => setShowPrintSummary(false)}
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
