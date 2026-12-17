export type UserRole = 'Student' | 'Accountant' | 'Business Owner';

export type AppPage =
  | 'home'
  | 'auth'
  | 'portal'
  | 'gstr1'
  | 'gstr2b'
  | 'gstr3b'
  | 'challan'
  | 'ewaybill'
  | 'tracker'
  | 'resources';

export type ScenarioPresetId =
  | 'intra-inter-mix'
  | 'itc-shortfall-challan'
  | 'rcm-blocked-17-5';

export interface IndianState {
  code: string;
  name: string;
}

export interface UserProfile {
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  legalName: string;
  tradeName: string;
  gstin: string;
  stateCode: string;
  stateName: string;
  financialYear: string;
  returnPeriod: string;
  isRegistered: boolean;
  portalAuthenticated: boolean;
  selectedPlan: string;
}

export type GSTR1Category = 'B2B' | 'B2CL' | 'B2CS' | 'CDNR';

export interface GSTR1Invoice {
  id: string;
  period: string;
  category: GSTR1Category;
  noteType?: 'Invoice' | 'Credit Note' | 'Debit Note';
  recipientGstin: string;
  recipientName: string;
  invoiceNo: string;
  invoiceDate: string;
  placeOfSupplyCode: string;
  placeOfSupplyName: string;
  hsnCode: string;
  quantity: number;
  unitRate: number;
  discount: number;
  taxableValue: number;
  gstRate: 5 | 12 | 18 | 28;
  igst: number;
  cgst: number;
  sgst: number;
  totalValue: number;
  isAmendment?: boolean;
}

export type GSTR2BStatus = 'Accepted' | 'Pending' | 'Rejected';

export interface GSTR2BInvoice {
  id: string;
  period: string;
  supplierGstin: string;
  supplierName: string;
  invoiceNo: string;
  invoiceDate: string;
  supplyType: 'Intra-State' | 'Inter-State';
  hsnCode: string;
  taxableValue: number;
  gstRate: 5 | 12 | 18 | 28;
  igst: number;
  cgst: number;
  sgst: number;
  itcEligibility: 'Eligible' | 'Ineligible (Sec 17(5))' | 'RCM Inward Supply';
  matchStatus: 'Matched' | 'Mismatch' | 'Supplier Not Filed';
  actionStatus: GSTR2BStatus;
  isRcm?: boolean;
}

export interface GSTNotice {
  id: string;
  noticeNo: string;
  formType: 'ASMT-10' | 'DRC-01A' | 'REG-03';
  issuedDate: string;
  dueDate: string;
  subject: string;
  description: string;
  demandAmount: number;
  relatedModule: AppPage;
  status: 'Open' | 'Reply Submitted';
  replyNote?: string;
}

export interface TaxHeads {
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
}

export interface ChallanRecord {
  id: string;
  cpin: string;
  cin?: string;
  createdAt: string;
  paidAt?: string;
  period: string;
  paymentMode: 'E-Payment' | 'Over the Counter' | 'NEFT/RTGS';
  status: 'Generated' | 'Paid';
  breakdown: {
    igst: { tax: number; interest: number; penalty: number; fees: number };
    cgst: { tax: number; interest: number; penalty: number; fees: number };
    sgst: { tax: number; interest: number; penalty: number; fees: number };
    cess: { tax: number; interest: number; penalty: number; fees: number };
  };
  totalAmount: number;
}

export interface LedgerEntry {
  id: string;
  date: string;
  ledgerType: 'Cash Ledger' | 'Credit Ledger' | 'Liability Register';
  description: string;
  referenceNo: string;
  drCr: 'CR' | 'DR';
  igst: number;
  cgst: number;
  sgst: number;
  cess: number;
}

export interface EWayBill {
  id: string;
  ewbNo: string;
  generatedAt: string;
  validUpto: string;
  supplyType: 'Outward' | 'Inward';
  subType: 'Supply' | 'Export' | 'Job Work' | 'SKD/CKD';
  docType: 'Tax Invoice' | 'Bill of Supply' | 'Delivery Challan';
  docNo: string;
  docDate: string;
  fromStateCode: string;
  toStateCode: string;
  hsnCode: string;
  taxableValue: number;
  gstRate: 5 | 12 | 18 | 28;
  totalInvoiceValue: number;
  transporterName: string;
  transporterId: string;
  vehicleNo: string;
  transportMode: 'Road' | 'Rail' | 'Air' | 'Ship';
  distanceKm: number;
  status: 'Active' | 'Updated' | 'Cancelled';
  cancelReason?: string;
  lastUpdatedNote?: string;
}

export interface ReturnFilingRecord {
  arn: string;
  filedAt: string;
  period: string;
  returnType: 'GSTR-1' | 'GSTR-1A' | 'GSTR-3B';
  taxableTotal: number;
  taxTotal: number;
  igstTotal?: number;
  cgstTotal?: number;
  sgstTotal?: number;
  itcUtilized?: number;
  cashPaid?: number;
}

export interface AttemptHistoryItem {
  id: string;
  date: string;
  module: string;
  referenceNo: string;
  period: string;
  status: 'Completed' | 'Filed' | 'Paid' | 'Generated' | 'Cancelled';
  details: string;
}

export interface PracticeProgress {
  trialRegistered: boolean;
  portalLoggedIn: boolean;
  gstr1Filed: boolean;
  gstr2bReconciled: boolean;
  challanPaid: boolean;
  gstr3bFiled: boolean;
  ewayBillGenerated: boolean;
}

export interface ITCOffsetResult {
  outwardLiability: { igst: number; cgst: number; sgst: number };
  availableITC: { igst: number; cgst: number; sgst: number };
  paidByITC: {
    igstFromIgst: number;
    cgstFromIgst: number;
    sgstFromIgst: number;
    cgstFromCgst: number;
    igstFromCgst: number;
    sgstFromSgst: number;
    igstFromSgst: number;
  };
  netCashPayable: { igst: number; cgst: number; sgst: number };
  carryForwardITC: { igst: number; cgst: number; sgst: number };
  totalTaxLiability: number;
  totalITCUtilized: number;
  totalCashPayable: number;
}

export interface GSTNewsItem {
  id: string;
  title: string;
  category: 'RETURNS' | 'APPEALS' | 'REGISTRATION' | 'E-WAY BILL' | 'OTHERS';
  date: string;
  summary: string;
  fullText: string;
  learnerTakeaway: string;
}

export interface GSTTutorial {
  id: string;
  title: string;
  moduleTarget: AppPage;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  steps: string[];
}
