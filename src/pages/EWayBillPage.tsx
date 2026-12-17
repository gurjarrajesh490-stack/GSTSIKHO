import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  Printer,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { EWayBill } from '../types/gst';
import { useGST } from '../context/GSTContext';
import {
  formatINR,
  INDIAN_STATES,
  validateGSTINWithReason,
  validateHSNWithReason,
  validateInvoiceNoWithReason,
  validateVehicleNoWithReason,
} from '../utils/gstEngine';

type EWBTab = 'generate' | 'update' | 'cancel' | 'list';

export const EWayBillPage: React.FC = () => {
  const { state, generateEWayBill, updateEWayBillVehicle, cancelEWayBill } = useGST();

  const [tab, setTab] = useState<EWBTab>('generate');
  const [supplyType, setSupplyType] = useState<'Outward' | 'Inward'>('Outward');
  const [subType, setSubType] = useState<'Supply' | 'Export' | 'Job Work' | 'SKD/CKD'>('Supply');
  const [docType, setDocType] = useState<'Tax Invoice' | 'Bill of Supply' | 'Delivery Challan'>(
    'Tax Invoice'
  );
  const [docNo, setDocNo] = useState('INV/26-27/019');
  const [docDate, setDocDate] = useState('2026-04-18');
  const [fromStateCode, setFromStateCode] = useState(state.user.stateCode);
  const [toStateCode, setToStateCode] = useState('27');
  const [hsnCode, setHsnCode] = useState('8471');
  const [taxableValue, setTaxableValue] = useState('125000');
  const [gstRate, setGstRate] = useState<5 | 12 | 18 | 28>(18);
  const [transporterName, setTransporterName] = useState('BlueDart Surface Logistics');
  const [transporterId, setTransporterId] = useState('27AAACB1234F1Z2');
  const [vehicleNo, setVehicleNo] = useState('RJ14CB8821');
  const [transportMode, setTransportMode] = useState<'Road' | 'Rail' | 'Air' | 'Ship'>('Road');
  const [distanceKm, setDistanceKm] = useState('680');
  const [genError, setGenError] = useState('');
  const [createdBanner, setCreatedBanner] = useState<EWayBill | null>(null);

  // Update Vehicle state
  const activeBills = useMemo(
    () => state.ewayBills.filter((b) => b.status !== 'Cancelled'),
    [state.ewayBills]
  );
  const [selectedUpdateId, setSelectedUpdateId] = useState(activeBills[0]?.id ?? '');
  const [newVehicleNo, setNewVehicleNo] = useState('');
  const [newTransporter, setNewTransporter] = useState('');
  const [updateReason, setUpdateReason] = useState('Due to Break Down');
  const [updateMsg, setUpdateMsg] = useState('');
  const [updateError, setUpdateError] = useState('');

  // Cancel state
  const [selectedCancelId, setSelectedCancelId] = useState(activeBills[0]?.id ?? '');
  const [cancelReason, setCancelReason] = useState('Data Entry Mistake');
  const [cancelMsg, setCancelMsg] = useState('');

  // List search & preview
  const [searchQuery, setSearchQuery] = useState('');
  const [previewBill, setPreviewBill] = useState<EWayBill | null>(null);

  const computedTotalValue = useMemo(() => {
    const t = Math.max(0, Number(taxableValue) || 0);
    return Math.round(t * (1 + gstRate / 100));
  }, [taxableValue, gstRate]);

  const docNoHint = validateInvoiceNoWithReason(docNo);
  const hsnHint = validateHSNWithReason(hsnCode);
  const vehicleHint = transportMode === 'Road' ? validateVehicleNoWithReason(vehicleNo) : null;
  const transporterHint = transporterId.trim() ? validateGSTINWithReason(transporterId) : null;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const tVal = Math.max(0, Number(taxableValue) || 0);
    const dist = Math.max(1, Number(distanceKm) || 0);

    const docErr = validateInvoiceNoWithReason(docNo);
    if (docErr) {
      setGenError(docErr);
      return;
    }
    const hsnErr = validateHSNWithReason(hsnCode);
    if (hsnErr) {
      setGenError(hsnErr);
      return;
    }
    if (tVal <= 0) {
      setGenError('Taxable Value must be positive.');
      return;
    }
    if (transportMode === 'Road') {
      const vehErr = validateVehicleNoWithReason(vehicleNo);
      if (vehErr) {
        setGenError(vehErr);
        return;
      }
    }
    if (transporterId.trim()) {
      const transErr = validateGSTINWithReason(transporterId);
      if (transErr) {
        setGenError(`Transporter ID: ${transErr}`);
        return;
      }
    }

    setGenError('');
    const bill = generateEWayBill({
      supplyType,
      subType,
      docType,
      docNo: docNo.trim().toUpperCase(),
      docDate,
      fromStateCode,
      toStateCode,
      hsnCode: hsnCode.trim(),
      taxableValue: tVal,
      gstRate,
      totalInvoiceValue: computedTotalValue,
      transporterName: transporterName.trim() || 'Self Transport',
      transporterId: transporterId.trim().toUpperCase(),
      vehicleNo: vehicleNo.trim().toUpperCase(),
      transportMode,
      distanceKm: dist,
    });
    setCreatedBanner(bill);
    setSelectedUpdateId(bill.id);
    setSelectedCancelId(bill.id);
  };

  const handleUpdateVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const vehErr = validateVehicleNoWithReason(newVehicleNo);
    if (vehErr) {
      setUpdateError(vehErr);
      return;
    }
    if (!selectedUpdateId) return;
    setUpdateError('');
    updateEWayBillVehicle(selectedUpdateId, newVehicleNo.trim(), newTransporter.trim(), updateReason);
    setUpdateMsg(`Part-B updated successfully with vehicle ${newVehicleNo.toUpperCase()}.`);
    setNewVehicleNo('');
  };

  const handleCancelBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCancelId) return;
    cancelEWayBill(selectedCancelId, cancelReason);
    setCancelMsg('E-Way Bill marked as Cancelled.');
  };

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.ewayBills;
    return state.ewayBills.filter(
      (b) =>
        b.ewbNo.toLowerCase().includes(q) ||
        b.docNo.toLowerCase().includes(q) ||
        b.vehicleNo.toLowerCase().includes(q)
    );
  }, [state.ewayBills, searchQuery]);

  const getStateLabel = (code: string) =>
    INDIAN_STATES.find((s) => s.code === code)?.name ?? code;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print card-elevated rounded-xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>E-Way Bill Simulation Portal</span>
              <span aria-hidden="true">·</span>
              <span>Rule 138 Goods Movement</span>
              <span aria-hidden="true">·</span>
              <span>200 km / Day Validity</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#071A34]">
              E-Way Bill Management
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'generate', label: 'Generate New', icon: <Truck className="h-3.5 w-3.5" /> },
                { id: 'update', label: 'Update Vehicle', icon: <RefreshCw className="h-3.5 w-3.5" /> },
                { id: 'cancel', label: 'Cancel EWB', icon: <Ban className="h-3.5 w-3.5" /> },
                {
                  id: 'list',
                  label: `Generated List (${state.ewayBills.length})`,
                  icon: <Eye className="h-3.5 w-3.5" />,
                },
              ] as { id: EWBTab; label: string; icon: React.ReactNode }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-[#071A34] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'generate' && (
        <div className="no-print card-elevated rounded-xl p-6 space-y-5">
          {createdBanner && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>
                  Generated 12-Digit E-Way Bill:{' '}
                  <strong className="font-mono text-sm tabular-nums">{createdBanner.ewbNo}</strong> ·
                  Valid Upto: <strong>{createdBanner.validUpto}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBill(createdBanner)}
                className="font-semibold text-emerald-800 underline"
              >
                Preview & Print Slip
              </button>
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Supply Type</label>
                <select
                  value={supplyType}
                  onChange={(e) => setSupplyType(e.target.value as 'Outward' | 'Inward')}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Outward">Outward</option>
                  <option value="Inward">Inward</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sub-Type</label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value as EWayBill['subType'])}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Supply">Supply</option>
                  <option value="Export">Export</option>
                  <option value="Job Work">Job Work</option>
                  <option value="SKD/CKD">SKD/CKD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as EWayBill['docType'])}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Tax Invoice">Tax Invoice</option>
                  <option value="Bill of Supply">Bill of Supply</option>
                  <option value="Delivery Challan">Delivery Challan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Document No. *</label>
                <input
                  type="text"
                  value={docNo}
                  onChange={(e) => setDocNo(e.target.value)}
                  maxLength={16}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {docNoHint && <p className="mt-1 text-[11px] text-amber-700">{docNoHint}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Document Date</label>
                <input
                  type="date"
                  value={docDate}
                  onChange={(e) => setDocDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">From State</label>
                <select
                  value={fromStateCode}
                  onChange={(e) => setFromStateCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">To State</label>
                <select
                  value={toStateCode}
                  onChange={(e) => setToStateCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">HSN Code *</label>
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  maxLength={8}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {hsnHint && <p className="mt-1 text-[11px] text-amber-700">{hsnHint}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Taxable Value (₹) *</label>
                <input
                  type="number"
                  min="1"
                  value={taxableValue}
                  onChange={(e) => setTaxableValue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
                {computedTotalValue <= 50000 && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Note: Rule 138 generally mandates EWB above ₹50,000 consignment value.
                  </p>
                )}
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
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2">
                <span className="text-xs text-slate-500">Total Consignment Value</span>
                <p className="font-mono text-base font-bold text-[#071A34] tabular-nums">
                  {formatINR(computedTotalValue, false)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Transport Mode</label>
                <select
                  value={transportMode}
                  onChange={(e) => setTransportMode(e.target.value as EWayBill['transportMode'])}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Road">Road</option>
                  <option value="Rail">Rail</option>
                  <option value="Air">Air</option>
                  <option value="Ship">Ship</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Distance (km) *</label>
                <input
                  type="number"
                  min="1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Vehicle Number *</label>
                <input
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value.toUpperCase())}
                  placeholder="RJ14CB8821"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                />
                {vehicleHint && <p className="mt-1 text-[11px] text-amber-700">{vehicleHint}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Transporter Name</label>
                <input
                  type="text"
                  value={transporterName}
                  onChange={(e) => setTransporterName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Transporter ID</label>
                <input
                  type="text"
                  value={transporterId}
                  onChange={(e) => setTransporterId(e.target.value.toUpperCase())}
                  maxLength={15}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                />
                {transporterHint && <p className="mt-1 text-[11px] text-amber-700">{transporterHint}</p>}
              </div>
            </div>

            {genError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {genError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Estimated Validity: {Math.max(1, Math.ceil((Number(distanceKm) || 1) / 200))} Day(s)
                from generation
              </p>
              <button
                type="submit"
                className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                Generate 12-Digit E-Way Bill
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'update' && (
        <div className="no-print card-elevated rounded-xl p-6 max-w-2xl">
          <h2 className="font-display text-lg font-bold text-[#071A34]">
            Update Vehicle / Transporter (Part-B)
          </h2>
          <form onSubmit={handleUpdateVehicle} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Select Active E-Way Bill</label>
              <select
                value={selectedUpdateId}
                onChange={(e) => setSelectedUpdateId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
              >
                {activeBills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.ewbNo} · {b.docNo} (Curr: {b.vehicleNo})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">New Vehicle Number *</label>
                <input
                  type="text"
                  value={newVehicleNo}
                  onChange={(e) => setNewVehicleNo(e.target.value.toUpperCase())}
                  placeholder="e.g. MH12PQ7712"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                />
                {newVehicleNo && validateVehicleNoWithReason(newVehicleNo) && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    {validateVehicleNoWithReason(newVehicleNo)}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Reason for Update</label>
                <select
                  value={updateReason}
                  onChange={(e) => setUpdateReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Due to Break Down">Due to Break Down</option>
                  <option value="Due to Transshipment">Due to Transshipment</option>
                  <option value="First Time">First Time</option>
                  <option value="Others">Others</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Updated Transporter Name (Optional)
              </label>
              <input
                type="text"
                value={newTransporter}
                onChange={(e) => setNewTransporter(e.target.value)}
                placeholder="Leave blank to retain current transporter"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {updateError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {updateError}
              </p>
            )}

            {updateMsg && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                {updateMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={activeBills.length === 0}
              className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:bg-slate-300"
            >
              Update Part-B Vehicle
            </button>
          </form>
        </div>
      )}

      {tab === 'cancel' && (
        <div className="no-print card-elevated rounded-xl p-6 max-w-2xl">
          <h2 className="font-display text-lg font-bold text-[#071A34]">Cancel E-Way Bill</h2>
          <form onSubmit={handleCancelBill} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Select Active E-Way Bill</label>
              <select
                value={selectedCancelId}
                onChange={(e) => setSelectedCancelId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
              >
                {activeBills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.ewbNo} · {b.docNo} · {formatINR(b.totalInvoiceValue, false)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Cancellation Reason</label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Data Entry Mistake">Data Entry Mistake</option>
                <option value="Duplicate">Duplicate</option>
                <option value="Order Cancelled">Order Cancelled</option>
                <option value="Others">Others</option>
              </select>
            </div>

            {cancelMsg && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
                {cancelMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={activeBills.length === 0}
              className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
            >
              Cancel E-Way Bill
            </button>
          </form>
        </div>
      )}

      {tab === 'list' && (
        <div className="no-print card-elevated rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search EWB, Doc No, or Vehicle..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs"
              />
            </div>
            <span className="text-xs text-slate-500">{filteredList.length} E-Way Bills</span>
          </div>

          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">12-Digit EWB No.</th>
                  <th className="px-4 py-3">Document & Route</th>
                  <th className="px-4 py-3">Vehicle & Distance</th>
                  <th className="px-4 py-3 text-right">Invoice Value</th>
                  <th className="px-4 py-3">Valid Upto</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredList.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#071A34] tabular-nums">
                      {b.ewbNo}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold">{b.docNo}</p>
                      <p className="text-xs text-slate-500">
                        {getStateLabel(b.fromStateCode)} → {getStateLabel(b.toStateCode)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono font-semibold">{b.vehicleNo}</p>
                      <p className="text-slate-500">{b.distanceKm} km · {b.transportMode}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatINR(b.totalInvoiceValue, false)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{b.validUpto}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={
                          b.status === 'Cancelled'
                            ? 'text-red-700'
                            : b.status === 'Updated'
                            ? 'text-blue-700'
                            : 'text-emerald-700'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewBill(b)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        View Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E-Way Bill Slip Preview Modal */}
      {previewBill && (
        <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="print-sheet w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-[#071A34]">E-Way Bill Slip</h3>
              <button
                type="button"
                onClick={() => setPreviewBill(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex justify-between items-center">
                <div>
                  <span className="text-slate-500">E-Way Bill Number (Simulated)</span>
                  <p className="font-mono text-lg font-bold text-[#071A34] tabular-nums">
                    {previewBill.ewbNo}
                  </p>
                </div>
                <span className="font-semibold text-slate-700">{previewBill.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500">Generated Date</span>
                  <p className="font-semibold">{previewBill.generatedAt}</p>
                </div>
                <div>
                  <span className="text-slate-500">Valid Upto</span>
                  <p className="font-semibold">{previewBill.validUpto}</p>
                </div>
                <div>
                  <span className="text-slate-500">Document No.</span>
                  <p className="font-mono font-semibold">{previewBill.docNo}</p>
                </div>
                <div>
                  <span className="text-slate-500">Consignment Value</span>
                  <p className="font-mono font-semibold">{formatINR(previewBill.totalInvoiceValue, false)}</p>
                </div>
                <div>
                  <span className="text-slate-500">From → To</span>
                  <p className="font-semibold">
                    {getStateLabel(previewBill.fromStateCode)} → {getStateLabel(previewBill.toStateCode)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Vehicle / Distance</span>
                  <p className="font-mono font-semibold">
                    {previewBill.vehicleNo} ({previewBill.distanceKm} km)
                  </p>
                </div>
              </div>
            </div>
            <div className="no-print mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Slip
              </button>
              <button
                type="button"
                onClick={() => setPreviewBill(null)}
                className="rounded-lg bg-[#071A34] px-4 py-2 text-xs font-semibold text-white"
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
