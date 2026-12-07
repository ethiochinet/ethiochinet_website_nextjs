// Ethiopian payroll calculations: employment income tax (Schedule "ሀ")
// and private-organization employee pension contributions.

export interface Employee {
  id?: string;
  fullName: string;
  tin: string;
  position: string;
  startDate: string;
  basicSalary: number;
  transportAllowance: number;
  active: boolean;
  terminationDate?: string;
}

export interface CompanyInfo {
  name: string;
  nameAmharic: string;
  tin: string;
  taxAccountNumber: string;
  pensionAccountNumber: string;
  region: string;
  zone: string;
  woreda: string;
  kebele: string;
  houseNumber: string;
  phone: string;
  fax: string;
  taxCenter: string;
}

export interface PayrollRow {
  employeeId: string;
  fullName: string;
  tin: string;
  position: string;
  startDate: string;
  basicSalary: number;
  transportAllowance: number;
  overtime: number;
  otherTaxableBenefits: number;
  costSharing: number;
  otherDeductions: number;
  // Derived
  grossPay: number;
  taxableIncome: number;
  incomeTax: number;
  pensionEmployee: number;
  pensionEmployer: number;
  totalDeductions: number;
  netPay: number;
}

export interface PayrollTotals {
  employeeCount: number;
  basicSalary: number;
  transportAllowance: number;
  overtime: number;
  otherTaxableBenefits: number;
  grossPay: number;
  taxableIncome: number;
  incomeTax: number;
  costSharing: number;
  otherDeductions: number;
  pensionEmployee: number;
  pensionEmployer: number;
  pensionTotal: number;
  totalDeductions: number;
  netPay: number;
}

export interface LeftEmployee {
  tin: string;
  fullName: string;
}

export interface PayrollRun {
  id?: string;
  month: number; // Ethiopian month, 1-13
  year: number; // Ethiopian calendar year
  period?: string;
  company: CompanyInfo;
  rows: PayrollRow[];
  totals: PayrollTotals;
  leftEmployees: LeftEmployee[];
  preparedBy: string;
  approvedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export const EMPTY_COMPANY: CompanyInfo = {
  name: 'Ethiochinet Logistics Technology PLC',
  nameAmharic: 'ኢትዮቺነት ሎጂስቲክስ ቴክኖሎጂ ኃ/የተ/የግ/ማህበር',
  tin: '',
  taxAccountNumber: '',
  pensionAccountNumber: '',
  region: 'አ.አ',
  zone: 'ቂርቆስ',
  woreda: '10',
  kebele: '',
  houseNumber: 'አዲስ',
  phone: '',
  fax: '',
  taxCenter: '',
};

export const PENSION_EMPLOYEE_RATE = 0.07;
export const PENSION_EMPLOYER_RATE = 0.11;

// Monthly employment income tax brackets (Income Tax Proclamation No. 979/2008).
// tax = taxable × rate − deduction
export const TAX_BRACKETS = [
  { upTo: 600, rate: 0, deduction: 0 },
  { upTo: 1650, rate: 0.1, deduction: 60 },
  { upTo: 3200, rate: 0.15, deduction: 142.5 },
  { upTo: 5250, rate: 0.2, deduction: 302.5 },
  { upTo: 7800, rate: 0.25, deduction: 565 },
  { upTo: 10900, rate: 0.3, deduction: 955 },
  { upTo: Infinity, rate: 0.35, deduction: 1500 },
];

export const ETHIOPIAN_MONTHS = [
  { am: 'መስከረም', en: 'Meskerem' },
  { am: 'ጥቅምት', en: 'Tikimt' },
  { am: 'ኅዳር', en: 'Hidar' },
  { am: 'ታኅሣሥ', en: 'Tahsas' },
  { am: 'ጥር', en: 'Tir' },
  { am: 'የካቲት', en: 'Yekatit' },
  { am: 'መጋቢት', en: 'Megabit' },
  { am: 'ሚያዝያ', en: 'Miyazya' },
  { am: 'ግንቦት', en: 'Ginbot' },
  { am: 'ሰኔ', en: 'Sene' },
  { am: 'ሐምሌ', en: 'Hamle' },
  { am: 'ነሐሴ', en: 'Nehase' },
  { am: 'ጳጉሜ', en: 'Pagume' },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateIncomeTax(taxableIncome: number): number {
  const bracket = TAX_BRACKETS.find((b) => taxableIncome <= b.upTo)!;
  return Math.max(0, round2(taxableIncome * bracket.rate - bracket.deduction));
}

type PayrollInput = Pick<
  PayrollRow,
  | 'employeeId'
  | 'fullName'
  | 'tin'
  | 'position'
  | 'startDate'
  | 'basicSalary'
  | 'transportAllowance'
  | 'overtime'
  | 'otherTaxableBenefits'
  | 'costSharing'
  | 'otherDeductions'
>;

// Transport allowance is treated as non-taxable, matching the sample declaration.
export function calculateRow(input: PayrollInput): PayrollRow {
  const basicSalary = Number(input.basicSalary) || 0;
  const transportAllowance = Number(input.transportAllowance) || 0;
  const overtime = Number(input.overtime) || 0;
  const otherTaxableBenefits = Number(input.otherTaxableBenefits) || 0;
  const costSharing = Number(input.costSharing) || 0;
  const otherDeductions = Number(input.otherDeductions) || 0;

  const grossPay = round2(basicSalary + transportAllowance + overtime + otherTaxableBenefits);
  const taxableIncome = round2(basicSalary + overtime + otherTaxableBenefits);
  const incomeTax = calculateIncomeTax(taxableIncome);
  const pensionEmployee = round2(basicSalary * PENSION_EMPLOYEE_RATE);
  const pensionEmployer = round2(basicSalary * PENSION_EMPLOYER_RATE);
  const totalDeductions = round2(incomeTax + pensionEmployee + costSharing + otherDeductions);

  return {
    ...input,
    basicSalary,
    transportAllowance,
    overtime,
    otherTaxableBenefits,
    costSharing,
    otherDeductions,
    grossPay,
    taxableIncome,
    incomeTax,
    pensionEmployee,
    pensionEmployer,
    totalDeductions,
    netPay: round2(grossPay - totalDeductions),
  };
}

export function calculateTotals(rows: PayrollRow[]): PayrollTotals {
  const sum = (key: keyof PayrollRow) => round2(rows.reduce((acc, r) => acc + (Number(r[key]) || 0), 0));
  const pensionEmployee = sum('pensionEmployee');
  const pensionEmployer = sum('pensionEmployer');
  return {
    employeeCount: rows.length,
    basicSalary: sum('basicSalary'),
    transportAllowance: sum('transportAllowance'),
    overtime: sum('overtime'),
    otherTaxableBenefits: sum('otherTaxableBenefits'),
    grossPay: sum('grossPay'),
    taxableIncome: sum('taxableIncome'),
    incomeTax: sum('incomeTax'),
    costSharing: sum('costSharing'),
    otherDeductions: sum('otherDeductions'),
    pensionEmployee,
    pensionEmployer,
    pensionTotal: round2(pensionEmployee + pensionEmployer),
    totalDeductions: sum('totalDeductions'),
    netPay: sum('netPay'),
  };
}

export function formatBirr(n: number | undefined): string {
  return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function periodLabel(month: number, year: number): string {
  const m = ETHIOPIAN_MONTHS[month - 1];
  return `${m?.am ?? ''} ${year} ዓ.ም (${m?.en ?? ''} ${year} E.C.)`;
}

// Gregorian → Ethiopian calendar via Julian Day Number.
export function toEthiopian(date: Date): { year: number; month: number; day: number } {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jdn =
    d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;

  const ETHIOPIC_EPOCH = 1724221;
  const r = (jdn - ETHIOPIC_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * Math.floor((jdn - ETHIOPIC_EPOCH) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460) + 1;
  return { year, month: Math.floor(n / 30) + 1, day: (n % 30) + 1 };
}

export function payrollToCsv(run: PayrollRun): string {
  const header = [
    'No', 'Employee Name', 'TIN', 'Position', 'Start Date', 'Basic Salary', 'Transport Allowance',
    'Overtime', 'Other Taxable Benefits', 'Gross Pay', 'Taxable Income', 'Income Tax',
    'Pension 7%', 'Cost Sharing', 'Other Deductions', 'Total Deductions', 'Net Pay', 'Employer Pension 11%',
  ];
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = run.rows.map((r, i) =>
    [
      i + 1, r.fullName, r.tin, r.position, r.startDate, r.basicSalary, r.transportAllowance, r.overtime,
      r.otherTaxableBenefits, r.grossPay, r.taxableIncome, r.incomeTax, r.pensionEmployee, r.costSharing,
      r.otherDeductions, r.totalDeductions, r.netPay, r.pensionEmployer,
    ].map(esc).join(','),
  );
  const t = run.totals;
  lines.push(
    [
      '', 'TOTAL', '', '', '', t.basicSalary, t.transportAllowance, t.overtime, t.otherTaxableBenefits,
      t.grossPay, t.taxableIncome, t.incomeTax, t.pensionEmployee, t.costSharing, t.otherDeductions,
      t.totalDeductions, t.netPay, t.pensionEmployer,
    ].map(esc).join(','),
  );
  // BOM so Excel opens Amharic text as UTF-8
  return '﻿' + [header.join(','), ...lines].join('\n');
}
