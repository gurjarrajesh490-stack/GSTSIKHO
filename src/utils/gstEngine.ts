import {
  GSTR1Invoice,
  GSTR2BInvoice,
  ITCOffsetResult,
  IndianState,
  TaxHeads,
} from '../types/gst';

export const INDIAN_STATES: IndianState[] = [
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '19', name: 'West Bengal' },
  { code: '24', name: 'Gujarat' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '36', name: 'Telangana' },
];

export const RETURN_PERIODS = [
  'April 2026',
  'May 2026',
  'June 2026',
  'March 2026',
];

export const FINANCIAL_YEARS = ['2026-27', '2025-26'];

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number, showDecimals = true): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount || 0);
  return `₹${formatted}`;
}

export function generateDummyGSTIN(stateCode: string, seedName: string): string {
  const clean = seedName.replace(/[^A-Za-z]/g, '').toUpperCase() || 'SEEKHLO';
  const panPrefix = clean.slice(0, 3).padEnd(3, 'A') + 'P' + (clean[0] || 'S');
  const digits = String(
    Math.abs(seedName.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 4219)) % 9000 + 1000
  );
  const checkChar = 'Z';
  const checksum = String(((Number(stateCode) + clean.length) % 9) + 1);
  return `${stateCode}${panPrefix}${digits}R${checksum}${checkChar}`.slice(0, 15);
}

export function calculateInvoiceTaxes(params: {
  supplierStateCode: string;
  placeOfSupplyCode: string;
  taxableValue: number;
  gstRate: 5 | 12 | 18 | 28;
}): {
  igst: number;
  cgst: number;
  sgst: number;
  totalValue: number;
  supplyType: 'Intra-State' | 'Inter-State';
} {
  const taxable = Math.max(0, round2(params.taxableValue));
  const isIntra = params.supplierStateCode === params.placeOfSupplyCode;

  if (isIntra) {
    const halfRate = params.gstRate / 2 / 100;
    const cgst = round2(taxable * halfRate);
    const sgst = round2(taxable * halfRate);
    const totalValue = Math.round(taxable + cgst + sgst);
    return { igst: 0, cgst, sgst, totalValue, supplyType: 'Intra-State' };
  } else {
    const igst = round2(taxable * (params.gstRate / 100));
    const totalValue = Math.round(taxable + igst);
    return { igst, cgst: 0, sgst: 0, totalValue, supplyType: 'Inter-State' };
  }
}

export function computeGSTR1OutwardLiability(
  invoices: GSTR1Invoice[],
  period: string
): { taxable: number; igst: number; cgst: number; sgst: number; totalValue: number } {
  const periodInvoices = invoices.filter((inv) => inv.period === period);
  return periodInvoices.reduce(
    (acc, inv) => {
      const sign = inv.noteType === 'Credit Note' ? -1 : 1;
      acc.taxable = round2(acc.taxable + sign * inv.taxableValue);
      acc.igst = round2(acc.igst + sign * inv.igst);
      acc.cgst = round2(acc.cgst + sign * inv.cgst);
      acc.sgst = round2(acc.sgst + sign * inv.sgst);
      acc.totalValue = Math.round(acc.totalValue + sign * inv.totalValue);
      return acc;
    },
    { taxable: 0, igst: 0, cgst: 0, sgst: 0, totalValue: 0 }
  );
}

export function computeGSTR2BEligibleITC(
  purchases: GSTR2BInvoice[],
  period: string
): { igst: number; cgst: number; sgst: number; total: number; acceptedCount: number } {
  const accepted = purchases.filter(
    (p) => p.period === period && p.actionStatus === 'Accepted'
  );
  const sums = accepted.reduce(
    (acc, item) => {
      acc.igst = round2(acc.igst + item.igst);
      acc.cgst = round2(acc.cgst + item.cgst);
      acc.sgst = round2(acc.sgst + item.sgst);
      return acc;
    },
    { igst: 0, cgst: 0, sgst: 0 }
  );
  return {
    ...sums,
    total: round2(sums.igst + sums.cgst + sums.sgst),
    acceptedCount: accepted.length,
  };
}

export function computeGSTR3BObligation(params: {
  outward: { igst: number; cgst: number; sgst: number };
  itc: { igst: number; cgst: number; sgst: number };
  igstCrossOrder?: 'CGST_FIRST' | 'SGST_FIRST';
}): ITCOffsetResult {
  const outIgst = Math.max(0, round2(params.outward.igst));
  const outCgst = Math.max(0, round2(params.outward.cgst));
  const outSgst = Math.max(0, round2(params.outward.sgst));

  let remLibIgst = outIgst;
  let remLibCgst = outCgst;
  let remLibSgst = outSgst;

  let remItcIgst = Math.max(0, round2(params.itc.igst));
  let remItcCgst = Math.max(0, round2(params.itc.cgst));
  let remItcSgst = Math.max(0, round2(params.itc.sgst));

  const igstFromIgst = round2(Math.min(remLibIgst, remItcIgst));
  remLibIgst = round2(remLibIgst - igstFromIgst);
  remItcIgst = round2(remItcIgst - igstFromIgst);

  let cgstFromIgst = 0;
  let sgstFromIgst = 0;

  if (params.igstCrossOrder === 'SGST_FIRST') {
    sgstFromIgst = round2(Math.min(remLibSgst, remItcIgst));
    remLibSgst = round2(remLibSgst - sgstFromIgst);
    remItcIgst = round2(remItcIgst - sgstFromIgst);

    cgstFromIgst = round2(Math.min(remLibCgst, remItcIgst));
    remLibCgst = round2(remLibCgst - cgstFromIgst);
    remItcIgst = round2(remItcIgst - cgstFromIgst);
  } else {
    cgstFromIgst = round2(Math.min(remLibCgst, remItcIgst));
    remLibCgst = round2(remLibCgst - cgstFromIgst);
    remItcIgst = round2(remItcIgst - cgstFromIgst);

    sgstFromIgst = round2(Math.min(remLibSgst, remItcIgst));
    remLibSgst = round2(remLibSgst - sgstFromIgst);
    remItcIgst = round2(remItcIgst - sgstFromIgst);
  }

  let cgstFromCgst = 0;
  let igstFromCgst = 0;
  let sgstFromSgst = 0;
  let igstFromSgst = 0;

  if (remItcIgst === 0) {
    cgstFromCgst = round2(Math.min(remLibCgst, remItcCgst));
    remLibCgst = round2(remLibCgst - cgstFromCgst);
    remItcCgst = round2(remItcCgst - cgstFromCgst);

    igstFromCgst = round2(Math.min(remLibIgst, remItcCgst));
    remLibIgst = round2(remLibIgst - igstFromCgst);
    remItcCgst = round2(remItcCgst - igstFromCgst);

    sgstFromSgst = round2(Math.min(remLibSgst, remItcSgst));
    remLibSgst = round2(remLibSgst - sgstFromSgst);
    remItcSgst = round2(remItcSgst - sgstFromSgst);

    igstFromSgst = round2(Math.min(remLibIgst, remItcSgst));
    remLibIgst = round2(remLibIgst - igstFromSgst);
    remItcSgst = round2(remItcSgst - igstFromSgst);
  }

  const totalTaxLiability = round2(outIgst + outCgst + outSgst);
  const totalITCUtilized = round2(
    igstFromIgst +
      cgstFromIgst +
      sgstFromIgst +
      cgstFromCgst +
      igstFromCgst +
      sgstFromSgst +
      igstFromSgst
  );
  const totalCashPayable = round2(remLibIgst + remLibCgst + remLibSgst);

  return {
    outwardLiability: { igst: outIgst, cgst: outCgst, sgst: outSgst },
    availableITC: {
      igst: round2(params.itc.igst),
      cgst: round2(params.itc.cgst),
      sgst: round2(params.itc.sgst),
    },
    paidByITC: {
      igstFromIgst,
      cgstFromIgst,
      sgstFromIgst,
      cgstFromCgst,
      igstFromCgst,
      sgstFromSgst,
      igstFromSgst,
    },
    netCashPayable: {
      igst: remLibIgst,
      cgst: remLibCgst,
      sgst: remLibSgst,
    },
    carryForwardITC: {
      igst: remItcIgst,
      cgst: remItcCgst,
      sgst: remItcSgst,
    },
    totalTaxLiability,
    totalITCUtilized,
    totalCashPayable,
  };
}

export function canCashLedgerCover(
  cashLedger: TaxHeads,
  netCashPayable: { igst: number; cgst: number; sgst: number }
): boolean {
  return (
    round2(cashLedger.igst) >= round2(netCashPayable.igst) &&
    round2(cashLedger.cgst) >= round2(netCashPayable.cgst) &&
    round2(cashLedger.sgst) >= round2(netCashPayable.sgst)
  );
}

export function generateMockCPIN(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const rand = String(Math.floor(1000000000 + Math.random() * 9000000000));
  return `${yy}${mm}${rand}`.slice(0, 14);
}

export function generateMockARN(stateCode: string): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const rand = String(Math.floor(100000000 + Math.random() * 900000000));
  return `AA${stateCode}${mm}${yy}${rand}`.slice(0, 15);
}

export function generateMockEWB(): string {
  return String(Math.floor(100000000000 + Math.random() * 899999999999));
}

export function validateGSTINFormat(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
    gstin.trim().toUpperCase()
  );
}

export function validateGSTINWithReason(gstin: string): string | null {
  const clean = gstin.trim().toUpperCase();
  if (!clean) return 'GSTIN is required (15 characters, e.g., 27AABCS1429B1Z5).';
  if (clean.length !== 15) {
    return `GSTIN must be exactly 15 characters (currently ${clean.length}). Format: 2-digit State + 10-char PAN + 1 Entity + Z + Checksum.`;
  }
  const stateNum = Number(clean.slice(0, 2));
  if (Number.isNaN(stateNum) || stateNum < 1 || stateNum > 38) {
    return 'First 2 digits of GSTIN must be a valid Indian State Code (01 to 38).';
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(clean.slice(2, 12))) {
    return 'Characters 3–12 must follow valid PAN structure (5 letters, 4 digits, 1 letter, e.g., AABCS1429B).';
  }
  if (clean[13] !== 'Z') {
    return 'The 14th character of a standard GSTIN must always be "Z".';
  }
  if (!validateGSTINFormat(clean)) {
    return 'Invalid GSTIN format. Example valid dummy GSTIN: 08AAACT2727Q1ZW.';
  }
  return null;
}

export function validateHSNWithReason(hsn: string): string | null {
  const clean = hsn.trim();
  if (!clean) return 'HSN/SAC Code is required (4, 6, or 8 digits).';
  if (!/^\d{4}(\d{2})?(\d{2})?$/.test(clean)) {
    return 'HSN/SAC must be 4, 6, or 8 numeric digits (e.g., 8471 for laptops, 9983 for IT services).';
  }
  return null;
}

export function validateInvoiceNoWithReason(invNo: string): string | null {
  const clean = invNo.trim();
  if (!clean) return 'Invoice/Document Number is required.';
  if (clean.length > 16) {
    return 'GST Rule 46 limits Invoice Numbers to a maximum of 16 characters (alphanumeric, / or -).';
  }
  if (!/^[A-Za-z0-9/-]+$/.test(clean)) {
    return 'Invoice Number may only contain letters, numbers, "/" and "-" (Rule 46).';
  }
  return null;
}

export function validateVehicleNoWithReason(vehicleNo: string): string | null {
  const clean = vehicleNo.trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return 'Vehicle Number is required for Road transport.';
  if (!/^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/.test(clean)) {
    return 'Enter a valid Indian Vehicle Registration format without spaces (e.g., RJ14CB8821 or MH12PQ7712).';
  }
  return null;
}
