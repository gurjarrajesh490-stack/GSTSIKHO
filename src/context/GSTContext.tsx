import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AttemptHistoryItem,
  ChallanRecord,
  EWayBill,
  GSTNotice,
  GSTR1Invoice,
  GSTR2BInvoice,
  GSTR2BStatus,
  ITCOffsetResult,
  LedgerEntry,
  PracticeProgress,
  ReturnFilingRecord,
  ScenarioPresetId,
  TaxHeads,
  UserProfile,
  UserRole,
} from '../types/gst';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_ATTEMPT_HISTORY,
  INITIAL_CASH_LEDGER,
  INITIAL_CREDIT_LEDGER,
  INITIAL_EWAY_BILLS,
  INITIAL_GSTR1_INVOICES,
  INITIAL_GSTR2B_INVOICES,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_NOTICES,
  INITIAL_PROGRESS,
  SCENARIO_PRESETS,
} from '../data/seedData';
import {
  computeGSTR1OutwardLiability,
  computeGSTR2BEligibleITC,
  computeGSTR3BObligation,
  generateDummyGSTIN,
  generateMockARN,
  generateMockCPIN,
  generateMockEWB,
  INDIAN_STATES,
  round2,
} from '../utils/gstEngine';

const STORAGE_KEY = 'gst_seekhlo_state_v1';

export interface PersistedState {
  user: UserProfile;
  gstr1Invoices: GSTR1Invoice[];
  gstr2bInvoices: GSTR2BInvoice[];
  notices: GSTNotice[];
  cashLedger: TaxHeads;
  creditLedgerCarryForward: TaxHeads;
  challans: ChallanRecord[];
  ledgerEntries: LedgerEntry[];
  ewayBills: EWayBill[];
  filedReturns: ReturnFilingRecord[];
  attemptHistory: AttemptHistoryItem[];
  progress: PracticeProgress;
  igstCrossOrder: 'CGST_FIRST' | 'SGST_FIRST';
  prefilledChallanTax: { igst: number; cgst: number; sgst: number } | null;
  activePreset: ScenarioPresetId;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        user: parsed.user ?? DEFAULT_USER_PROFILE,
        gstr1Invoices: parsed.gstr1Invoices ?? INITIAL_GSTR1_INVOICES,
        gstr2bInvoices: parsed.gstr2bInvoices ?? INITIAL_GSTR2B_INVOICES,
        notices: parsed.notices ?? INITIAL_NOTICES,
        cashLedger: parsed.cashLedger ?? INITIAL_CASH_LEDGER,
        creditLedgerCarryForward: parsed.creditLedgerCarryForward ?? INITIAL_CREDIT_LEDGER,
        challans: parsed.challans ?? [],
        ledgerEntries: parsed.ledgerEntries ?? INITIAL_LEDGER_ENTRIES,
        ewayBills: parsed.ewayBills ?? INITIAL_EWAY_BILLS,
        filedReturns: parsed.filedReturns ?? [],
        attemptHistory: parsed.attemptHistory ?? INITIAL_ATTEMPT_HISTORY,
        progress: parsed.progress ?? INITIAL_PROGRESS,
        igstCrossOrder: parsed.igstCrossOrder ?? 'CGST_FIRST',
        prefilledChallanTax: parsed.prefilledChallanTax ?? null,
        activePreset: parsed.activePreset ?? 'intra-inter-mix',
      };
    }
  } catch {
    // Fallback cleanly if localStorage is unavailable or corrupt
  }
  return {
    user: DEFAULT_USER_PROFILE,
    gstr1Invoices: INITIAL_GSTR1_INVOICES,
    gstr2bInvoices: INITIAL_GSTR2B_INVOICES,
    notices: INITIAL_NOTICES,
    cashLedger: INITIAL_CASH_LEDGER,
    creditLedgerCarryForward: INITIAL_CREDIT_LEDGER,
    challans: [],
    ledgerEntries: INITIAL_LEDGER_ENTRIES,
    ewayBills: INITIAL_EWAY_BILLS,
    filedReturns: [],
    attemptHistory: INITIAL_ATTEMPT_HISTORY,
    progress: INITIAL_PROGRESS,
    igstCrossOrder: 'CGST_FIRST',
    prefilledChallanTax: null,
    activePreset: 'intra-inter-mix',
  };
}

interface GSTContextValue {
  state: PersistedState;
  outwardSummary: { taxable: number; igst: number; cgst: number; sgst: number; totalValue: number };
  eligibleITC: { igst: number; cgst: number; sgst: number; total: number; acceptedCount: number };
  gstr3bOffset: ITCOffsetResult;
  completionPercent: number;
  isGstr1FiledForPeriod: boolean;
  isGstr3bFiledForPeriod: boolean;
  registerTrialUser: (data: {
    fullName: string;
    email: string;
    mobile: string;
    role: UserRole;
    stateCode: string;
    businessName?: string;
  }) => UserProfile;
  loginUser: (emailOrPhone: string) => void;
  authenticatePortal: () => void;
  logoutPortal: () => void;
  setPeriodAndFY: (fy: string, period: string) => void;
  setIgstCrossOrder: (order: 'CGST_FIRST' | 'SGST_FIRST') => void;
  addOrUpdateGstr1Invoice: (invoice: GSTR1Invoice) => void;
  deleteGstr1Invoice: (id: string) => void;
  fileGstr1Return: (isAmendment?: boolean) => ReturnFilingRecord;
  updateGstr2bStatus: (id: string, status: GSTR2BStatus) => void;
  acceptAllMatchedGstr2b: () => void;
  addDummyGstr2bInvoice: (invoice: GSTR2BInvoice) => void;
  respondToNotice: (id: string, replyNote: string) => void;
  prefillChallanFromGstr3b: (amounts: { igst: number; cgst: number; sgst: number }) => void;
  createChallan: (params: {
    paymentMode: 'E-Payment' | 'Over the Counter' | 'NEFT/RTGS';
    breakdown: ChallanRecord['breakdown'];
  }) => ChallanRecord;
  simulateChallanPayment: (challanId: string) => void;
  fileGstr3bReturn: () => ReturnFilingRecord;
  generateEWayBill: (data: Omit<EWayBill, 'id' | 'ewbNo' | 'generatedAt' | 'validUpto' | 'status'>) => EWayBill;
  updateEWayBillVehicle: (id: string, vehicleNo: string, transporterName: string, note: string) => void;
  cancelEWayBill: (id: string, reason: string) => void;
  selectPlan: (planName: string) => void;
  loadScenarioPreset: (presetId: ScenarioPresetId) => void;
  loadSampleData: () => void;
  exportPracticeBackup: () => string;
  importPracticeBackup: (rawJson: string) => { ok: boolean; error?: string };
  resetAllPracticeData: () => void;
}

const GSTContext = createContext<GSTContextValue | null>(null);

export const GSTProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const period = state.user.returnPeriod;

  const outwardSummary = useMemo(
    () => computeGSTR1OutwardLiability(state.gstr1Invoices, period),
    [state.gstr1Invoices, period]
  );

  const eligibleITC = useMemo(
    () => computeGSTR2BEligibleITC(state.gstr2bInvoices, period),
    [state.gstr2bInvoices, period]
  );

  const isGstr1FiledForPeriod = useMemo(
    () => state.filedReturns.some((r) => r.period === period && r.returnType === 'GSTR-1'),
    [state.filedReturns, period]
  );

  const isGstr3bFiledForPeriod = useMemo(
    () => state.filedReturns.some((r) => r.period === period && r.returnType === 'GSTR-3B'),
    [state.filedReturns, period]
  );

  const gstr3bOffset = useMemo(() => {
    const totalAvailableITC = {
      igst: round2(eligibleITC.igst + state.creditLedgerCarryForward.igst),
      cgst: round2(eligibleITC.cgst + state.creditLedgerCarryForward.cgst),
      sgst: round2(eligibleITC.sgst + state.creditLedgerCarryForward.sgst),
    };
    return computeGSTR3BObligation({
      outward: {
        igst: outwardSummary.igst,
        cgst: outwardSummary.cgst,
        sgst: outwardSummary.sgst,
      },
      itc: totalAvailableITC,
      igstCrossOrder: state.igstCrossOrder,
    });
  }, [eligibleITC, outwardSummary, state.creditLedgerCarryForward, state.igstCrossOrder]);

  const completionPercent = useMemo(() => {
    const steps = Object.values(state.progress);
    const done = steps.filter(Boolean).length;
    return Math.round((done / steps.length) * 100);
  }, [state.progress]);

  const nowTimestamp = () => {
    const d = new Date();
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const registerTrialUser: GSTContextValue['registerTrialUser'] = (data) => {
    const stateObj = INDIAN_STATES.find((s) => s.code === data.stateCode) ?? INDIAN_STATES[1];
    const legalBase = (data.businessName?.trim() || `${data.fullName.trim()} Enterprises`).toUpperCase();
    const gstin = generateDummyGSTIN(stateObj.code, legalBase);
    const nextUser: UserProfile = {
      ...state.user,
      fullName: data.fullName.trim(),
      email: data.email.trim(),
      mobile: data.mobile.trim(),
      role: data.role,
      legalName: `${legalBase} (SIMULATED)`,
      tradeName: data.businessName?.trim() || `${data.fullName.trim()} Associates`,
      gstin,
      stateCode: stateObj.code,
      stateName: stateObj.name,
      isRegistered: true,
    };

    setState((prev) => ({
      ...prev,
      user: nextUser,
      progress: { ...prev.progress, trialRegistered: true },
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: 'Trial Registration',
          referenceNo: gstin,
          period: prev.user.returnPeriod,
          status: 'Completed',
          details: `Assigned dummy GSTIN for ${stateObj.name}`,
        },
        ...prev.attemptHistory,
      ],
    }));
    return nextUser;
  };

  const loginUser = (emailOrPhone: string) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        email: emailOrPhone.includes('@') ? emailOrPhone : prev.user.email,
        mobile: !emailOrPhone.includes('@') ? emailOrPhone : prev.user.mobile,
        isRegistered: true,
      },
      progress: { ...prev.progress, trialRegistered: true },
    }));
  };

  const authenticatePortal = () => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, portalAuthenticated: true, isRegistered: true },
      progress: { ...prev.progress, portalLoggedIn: true },
      attemptHistory: prev.progress.portalLoggedIn
        ? prev.attemptHistory
        : [
            {
              id: `hist-${Date.now()}`,
              date: nowTimestamp(),
              module: 'GST Portal Login',
              referenceNo: prev.user.gstin,
              period: prev.user.returnPeriod,
              status: 'Completed',
              details: 'Authenticated simulated taxpayer session',
            },
            ...prev.attemptHistory,
          ],
    }));
  };

  const logoutPortal = () => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, portalAuthenticated: false },
    }));
  };

  const setPeriodAndFY = (fy: string, nextPeriod: string) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, financialYear: fy, returnPeriod: nextPeriod },
    }));
  };

  const setIgstCrossOrder = (order: 'CGST_FIRST' | 'SGST_FIRST') => {
    setState((prev) => ({ ...prev, igstCrossOrder: order }));
  };

  const addOrUpdateGstr1Invoice = (invoice: GSTR1Invoice) => {
    setState((prev) => {
      const exists = prev.gstr1Invoices.some((i) => i.id === invoice.id);
      const nextInvoices = exists
        ? prev.gstr1Invoices.map((i) => (i.id === invoice.id ? invoice : i))
        : [invoice, ...prev.gstr1Invoices];
      return { ...prev, gstr1Invoices: nextInvoices };
    });
  };

  const deleteGstr1Invoice = (id: string) => {
    setState((prev) => ({
      ...prev,
      gstr1Invoices: prev.gstr1Invoices.filter((i) => i.id !== id),
    }));
  };

  const fileGstr1Return = (isAmendment = false) => {
    const arn = generateMockARN(state.user.stateCode);
    const returnType = isAmendment ? 'GSTR-1A' : 'GSTR-1';
    const taxTotal = round2(outwardSummary.igst + outwardSummary.cgst + outwardSummary.sgst);
    const record: ReturnFilingRecord = {
      arn,
      filedAt: nowTimestamp(),
      period,
      returnType,
      taxableTotal: outwardSummary.taxable,
      taxTotal,
      igstTotal: outwardSummary.igst,
      cgstTotal: outwardSummary.cgst,
      sgstTotal: outwardSummary.sgst,
    };
    setState((prev) => ({
      ...prev,
      filedReturns: [record, ...prev.filedReturns],
      progress: { ...prev.progress, gstr1Filed: true },
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: `${returnType} Outward Return`,
          referenceNo: arn,
          period,
          status: 'Filed',
          details: `Taxable ₹${outwardSummary.taxable.toLocaleString('en-IN')} · Tax ₹${taxTotal.toLocaleString('en-IN')}`,
        },
        ...prev.attemptHistory,
      ],
    }));
    return record;
  };

  const updateGstr2bStatus = (id: string, status: GSTR2BStatus) => {
    setState((prev) => ({
      ...prev,
      gstr2bInvoices: prev.gstr2bInvoices.map((inv) =>
        inv.id === id ? { ...inv, actionStatus: status } : inv
      ),
      progress: { ...prev.progress, gstr2bReconciled: true },
    }));
  };

  const acceptAllMatchedGstr2b = () => {
    setState((prev) => ({
      ...prev,
      gstr2bInvoices: prev.gstr2bInvoices.map((inv) =>
        inv.period === period && inv.matchStatus === 'Matched' && inv.itcEligibility === 'Eligible'
          ? { ...inv, actionStatus: 'Accepted' }
          : inv
      ),
      progress: { ...prev.progress, gstr2bReconciled: true },
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: 'GSTR-2B Reconciliation',
          referenceNo: `IMS-${period.replace(/\s+/g, '').toUpperCase()}`,
          period,
          status: 'Completed',
          details: 'Accepted all matched eligible inward supply invoices',
        },
        ...prev.attemptHistory,
      ],
    }));
  };

  const addDummyGstr2bInvoice = (invoice: GSTR2BInvoice) => {
    setState((prev) => ({
      ...prev,
      gstr2bInvoices: [invoice, ...prev.gstr2bInvoices],
      progress: { ...prev.progress, gstr2bReconciled: true },
    }));
  };

  const respondToNotice = (id: string, replyNote: string) => {
    setState((prev) => {
      const target = prev.notices.find((n) => n.id === id);
      return {
        ...prev,
        notices: prev.notices.map((n) =>
          n.id === id ? { ...n, status: 'Reply Submitted', replyNote } : n
        ),
        attemptHistory: target
          ? [
              {
                id: `hist-${Date.now()}`,
                date: nowTimestamp(),
                module: `Notice Reply (${target.formType})`,
                referenceNo: target.noticeNo,
                period: prev.user.returnPeriod,
                status: 'Completed',
                details: replyNote.slice(0, 80),
              },
              ...prev.attemptHistory,
            ]
          : prev.attemptHistory,
      };
    });
  };

  const prefillChallanFromGstr3b = (amounts: { igst: number; cgst: number; sgst: number }) => {
    setState((prev) => ({
      ...prev,
      prefilledChallanTax: amounts,
    }));
  };

  const createChallan: GSTContextValue['createChallan'] = ({ paymentMode, breakdown }) => {
    const cpin = generateMockCPIN();
    const sumHead = (h: { tax: number; interest: number; penalty: number; fees: number }) =>
      round2((h.tax || 0) + (h.interest || 0) + (h.penalty || 0) + (h.fees || 0));
    const totalAmount = round2(
      sumHead(breakdown.igst) +
        sumHead(breakdown.cgst) +
        sumHead(breakdown.sgst) +
        sumHead(breakdown.cess)
    );
    const challan: ChallanRecord = {
      id: `chl-${Date.now()}`,
      cpin,
      createdAt: nowTimestamp(),
      period,
      paymentMode,
      status: 'Generated',
      breakdown,
      totalAmount,
    };
    setState((prev) => ({
      ...prev,
      challans: [challan, ...prev.challans],
      prefilledChallanTax: null,
    }));
    return challan;
  };

  const simulateChallanPayment = (challanId: string) => {
    setState((prev) => {
      const target = prev.challans.find((c) => c.id === challanId);
      if (!target || target.status === 'Paid') return prev;

      const sumHead = (h: { tax: number; interest: number; penalty: number; fees: number }) =>
        round2((h.tax || 0) + (h.interest || 0) + (h.penalty || 0) + (h.fees || 0));

      const addIgst = sumHead(target.breakdown.igst);
      const addCgst = sumHead(target.breakdown.cgst);
      const addSgst = sumHead(target.breakdown.sgst);
      const addCess = sumHead(target.breakdown.cess);
      const cin = `HDFC${target.cpin.slice(0, 10)}`;

      const nextCash: TaxHeads = {
        igst: round2(prev.cashLedger.igst + addIgst),
        cgst: round2(prev.cashLedger.cgst + addCgst),
        sgst: round2(prev.cashLedger.sgst + addSgst),
        cess: round2(prev.cashLedger.cess + addCess),
      };

      const ledgerEntry: LedgerEntry = {
        id: `led-${Date.now()}`,
        date: nowTimestamp(),
        ledgerType: 'Cash Ledger',
        description: `PMT-06 Deposit via ${target.paymentMode}`,
        referenceNo: target.cpin,
        drCr: 'CR',
        igst: addIgst,
        cgst: addCgst,
        sgst: addSgst,
        cess: addCess,
      };

      return {
        ...prev,
        cashLedger: nextCash,
        challans: prev.challans.map((c) =>
          c.id === challanId ? { ...c, status: 'Paid', paidAt: nowTimestamp(), cin } : c
        ),
        ledgerEntries: [ledgerEntry, ...prev.ledgerEntries],
        progress: { ...prev.progress, challanPaid: true },
        attemptHistory: [
          {
            id: `hist-${Date.now()}`,
            date: nowTimestamp(),
            module: 'Challan PMT-06 Payment',
            referenceNo: target.cpin,
            period: target.period,
            status: 'Paid',
            details: `Credited ₹${target.totalAmount.toLocaleString('en-IN')} to Electronic Cash Ledger`,
          },
          ...prev.attemptHistory,
        ],
      };
    });
  };

  const fileGstr3bReturn = () => {
    const arn = generateMockARN(state.user.stateCode);
    const totalTax = gstr3bOffset.totalTaxLiability;
    const record: ReturnFilingRecord = {
      arn,
      filedAt: nowTimestamp(),
      period,
      returnType: 'GSTR-3B',
      taxableTotal: outwardSummary.taxable,
      taxTotal: totalTax,
      igstTotal: gstr3bOffset.outwardLiability.igst,
      cgstTotal: gstr3bOffset.outwardLiability.cgst,
      sgstTotal: gstr3bOffset.outwardLiability.sgst,
      itcUtilized: gstr3bOffset.totalITCUtilized,
      cashPaid: gstr3bOffset.totalCashPayable,
    };

    const cashUsed = gstr3bOffset.netCashPayable;

    setState((prev) => {
      const nextCash: TaxHeads = {
        igst: Math.max(0, round2(prev.cashLedger.igst - cashUsed.igst)),
        cgst: Math.max(0, round2(prev.cashLedger.cgst - cashUsed.cgst)),
        sgst: Math.max(0, round2(prev.cashLedger.sgst - cashUsed.sgst)),
        cess: prev.cashLedger.cess,
      };

      const newLedgers: LedgerEntry[] = [
        {
          id: `led-itc-${Date.now()}`,
          date: nowTimestamp(),
          ledgerType: 'Credit Ledger',
          description: `GSTR-3B ITC Offset (${period})`,
          referenceNo: arn,
          drCr: 'DR',
          igst: round2(
            gstr3bOffset.paidByITC.igstFromIgst +
              gstr3bOffset.paidByITC.cgstFromIgst +
              gstr3bOffset.paidByITC.sgstFromIgst
          ),
          cgst: round2(
            gstr3bOffset.paidByITC.cgstFromCgst + gstr3bOffset.paidByITC.igstFromCgst
          ),
          sgst: round2(
            gstr3bOffset.paidByITC.sgstFromSgst + gstr3bOffset.paidByITC.igstFromSgst
          ),
          cess: 0,
        },
        ...prev.ledgerEntries,
      ];

      if (cashUsed.igst + cashUsed.cgst + cashUsed.sgst > 0) {
        newLedgers.unshift({
          id: `led-cash-${Date.now() + 1}`,
          date: nowTimestamp(),
          ledgerType: 'Cash Ledger',
          description: `GSTR-3B Tax Payment Debit (${period})`,
          referenceNo: arn,
          drCr: 'DR',
          igst: cashUsed.igst,
          cgst: cashUsed.cgst,
          sgst: cashUsed.sgst,
          cess: 0,
        });
      }

      return {
        ...prev,
        cashLedger: nextCash,
        creditLedgerCarryForward: {
          igst: gstr3bOffset.carryForwardITC.igst,
          cgst: gstr3bOffset.carryForwardITC.cgst,
          sgst: gstr3bOffset.carryForwardITC.sgst,
          cess: 0,
        },
        ledgerEntries: newLedgers,
        filedReturns: [record, ...prev.filedReturns],
        progress: { ...prev.progress, gstr3bFiled: true },
        attemptHistory: [
          {
            id: `hist-${Date.now()}`,
            date: nowTimestamp(),
            module: 'GSTR-3B Monthly Return',
            referenceNo: arn,
            period,
            status: 'Filed',
            details: `ITC ₹${gstr3bOffset.totalITCUtilized.toLocaleString('en-IN')} · Cash Paid ₹${gstr3bOffset.totalCashPayable.toLocaleString('en-IN')}`,
          },
          ...prev.attemptHistory,
        ],
      };
    });

    return record;
  };

  const generateEWayBill: GSTContextValue['generateEWayBill'] = (data) => {
    const ewbNo = generateMockEWB();
    const daysValid = Math.max(1, Math.ceil(data.distanceKm / 200));
    const validDate = new Date(Date.now() + daysValid * 24 * 60 * 60 * 1000);
    const validUpto =
      validDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) + ' 11:59 PM';

    const bill: EWayBill = {
      ...data,
      id: `ewb-${Date.now()}`,
      ewbNo,
      generatedAt: nowTimestamp(),
      validUpto,
      status: 'Active',
    };

    setState((prev) => ({
      ...prev,
      ewayBills: [bill, ...prev.ewayBills],
      progress: { ...prev.progress, ewayBillGenerated: true },
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: 'E-Way Bill Generation',
          referenceNo: ewbNo,
          period: prev.user.returnPeriod,
          status: 'Generated',
          details: `${data.docNo} · ${data.distanceKm} km · Vehicle ${data.vehicleNo}`,
        },
        ...prev.attemptHistory,
      ],
    }));
    return bill;
  };

  const updateEWayBillVehicle: GSTContextValue['updateEWayBillVehicle'] = (
    id,
    vehicleNo,
    transporterName,
    note
  ) => {
    setState((prev) => {
      const target = prev.ewayBills.find((e) => e.id === id);
      return {
        ...prev,
        ewayBills: prev.ewayBills.map((e) =>
          e.id === id
            ? {
                ...e,
                vehicleNo: vehicleNo.toUpperCase(),
                transporterName: transporterName || e.transporterName,
                status: 'Updated',
                lastUpdatedNote: `${note} (${nowTimestamp()})`,
              }
            : e
        ),
        attemptHistory: target
          ? [
              {
                id: `hist-${Date.now()}`,
                date: nowTimestamp(),
                module: 'E-Way Bill Part-B Update',
                referenceNo: target.ewbNo,
                period: prev.user.returnPeriod,
                status: 'Completed',
                details: `Vehicle updated to ${vehicleNo.toUpperCase()} (${note})`,
              },
              ...prev.attemptHistory,
            ]
          : prev.attemptHistory,
      };
    });
  };

  const cancelEWayBill: GSTContextValue['cancelEWayBill'] = (id, reason) => {
    setState((prev) => {
      const target = prev.ewayBills.find((e) => e.id === id);
      return {
        ...prev,
        ewayBills: prev.ewayBills.map((e) =>
          e.id === id ? { ...e, status: 'Cancelled', cancelReason: reason } : e
        ),
        attemptHistory: target
          ? [
              {
                id: `hist-${Date.now()}`,
                date: nowTimestamp(),
                module: 'E-Way Bill Cancellation',
                referenceNo: target.ewbNo,
                period: prev.user.returnPeriod,
                status: 'Cancelled',
                details: `Reason: ${reason}`,
              },
              ...prev.attemptHistory,
            ]
          : prev.attemptHistory,
      };
    });
  };

  const selectPlan = (planName: string) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, selectedPlan: planName },
    }));
  };

  const loadScenarioPreset = (presetId: ScenarioPresetId) => {
    const preset = SCENARIO_PRESETS[presetId];
    setState((prev) => ({
      ...prev,
      activePreset: presetId,
      user: { ...prev.user, returnPeriod: 'April 2026' },
      gstr1Invoices: preset.gstr1,
      gstr2bInvoices: preset.gstr2b,
      notices: preset.notices,
      ewayBills: preset.ewayBills,
      cashLedger: INITIAL_CASH_LEDGER,
      creditLedgerCarryForward: INITIAL_CREDIT_LEDGER,
      filedReturns: prev.filedReturns.filter((r) => r.period !== 'April 2026'),
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: 'Scenario Preset Loaded',
          referenceNo: presetId.toUpperCase(),
          period: 'April 2026',
          status: 'Completed',
          details: preset.title,
        },
        ...prev.attemptHistory,
      ],
    }));
  };

  const loadSampleData = () => {
    setState((prev) => ({
      ...prev,
      activePreset: 'intra-inter-mix',
      user: { ...prev.user, returnPeriod: 'April 2026' },
      gstr1Invoices: INITIAL_GSTR1_INVOICES,
      gstr2bInvoices: INITIAL_GSTR2B_INVOICES,
      notices: INITIAL_NOTICES,
      ewayBills: INITIAL_EWAY_BILLS,
      attemptHistory: [
        {
          id: `hist-${Date.now()}`,
          date: nowTimestamp(),
          module: 'Sample Data Loaded',
          referenceNo: 'SAMPLE-0426',
          period: 'April 2026',
          status: 'Completed',
          details: 'Restored sample B2B, B2CL, B2CS, CDNR, 2B, EWB & Notice datasets',
        },
        ...prev.attemptHistory,
      ],
    }));
  };

  const exportPracticeBackup = () => {
    return JSON.stringify(
      {
        app: 'GST Seekhlo Backup',
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  };

  const importPracticeBackup = (rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      const payload = (parsed?.data ?? parsed) as Partial<PersistedState>;
      if (!payload || !payload.user || !Array.isArray(payload.gstr1Invoices)) {
        return { ok: false, error: 'Invalid GST Seekhlo backup JSON structure.' };
      }
      setState({
        user: payload.user,
        gstr1Invoices: payload.gstr1Invoices,
        gstr2bInvoices: payload.gstr2bInvoices ?? INITIAL_GSTR2B_INVOICES,
        notices: payload.notices ?? INITIAL_NOTICES,
        cashLedger: payload.cashLedger ?? INITIAL_CASH_LEDGER,
        creditLedgerCarryForward: payload.creditLedgerCarryForward ?? INITIAL_CREDIT_LEDGER,
        challans: payload.challans ?? [],
        ledgerEntries: payload.ledgerEntries ?? INITIAL_LEDGER_ENTRIES,
        ewayBills: payload.ewayBills ?? INITIAL_EWAY_BILLS,
        filedReturns: payload.filedReturns ?? [],
        attemptHistory: payload.attemptHistory ?? INITIAL_ATTEMPT_HISTORY,
        progress: payload.progress ?? INITIAL_PROGRESS,
        igstCrossOrder: payload.igstCrossOrder ?? 'CGST_FIRST',
        prefilledChallanTax: payload.prefilledChallanTax ?? null,
        activePreset: payload.activePreset ?? 'intra-inter-mix',
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file. Ensure it is a valid backup.' };
    }
  };

  const resetAllPracticeData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      user: DEFAULT_USER_PROFILE,
      gstr1Invoices: INITIAL_GSTR1_INVOICES,
      gstr2bInvoices: INITIAL_GSTR2B_INVOICES,
      notices: INITIAL_NOTICES,
      cashLedger: INITIAL_CASH_LEDGER,
      creditLedgerCarryForward: INITIAL_CREDIT_LEDGER,
      challans: [],
      ledgerEntries: INITIAL_LEDGER_ENTRIES,
      ewayBills: INITIAL_EWAY_BILLS,
      filedReturns: [],
      attemptHistory: INITIAL_ATTEMPT_HISTORY,
      progress: INITIAL_PROGRESS,
      igstCrossOrder: 'CGST_FIRST',
      prefilledChallanTax: null,
      activePreset: 'intra-inter-mix',
    });
  };

  return (
    <GSTContext.Provider
      value={{
        state,
        outwardSummary,
        eligibleITC,
        gstr3bOffset,
        completionPercent,
        isGstr1FiledForPeriod,
        isGstr3bFiledForPeriod,
        registerTrialUser,
        loginUser,
        authenticatePortal,
        logoutPortal,
        setPeriodAndFY,
        setIgstCrossOrder,
        addOrUpdateGstr1Invoice,
        deleteGstr1Invoice,
        fileGstr1Return,
        updateGstr2bStatus,
        acceptAllMatchedGstr2b,
        addDummyGstr2bInvoice,
        respondToNotice,
        prefillChallanFromGstr3b,
        createChallan,
        simulateChallanPayment,
        fileGstr3bReturn,
        generateEWayBill,
        updateEWayBillVehicle,
        cancelEWayBill,
        selectPlan,
        loadScenarioPreset,
        loadSampleData,
        exportPracticeBackup,
        importPracticeBackup,
        resetAllPracticeData,
      }}
    >
      {children}
    </GSTContext.Provider>
  );
};

export function useGST() {
  const ctx = useContext(GSTContext);
  if (!ctx) throw new Error('useGST must be used inside GSTProvider');
  return ctx;
}
