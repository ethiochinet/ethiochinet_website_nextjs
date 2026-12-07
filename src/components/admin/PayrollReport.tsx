'use client';

import { useState } from 'react';
import { PayrollRun, ETHIOPIAN_MONTHS, formatBirr } from '@/lib/payroll';

// Monthly and yearly payroll totals built from saved payroll runs.

interface Summary {
  employees: number;
  grossPay: number;
  incomeTax: number;
  pensionEmployee: number;
  pensionEmployer: number;
  netPay: number;
  employerCost: number;
}

const EMPTY_SUMMARY: Summary = {
  employees: 0,
  grossPay: 0,
  incomeTax: 0,
  pensionEmployee: 0,
  pensionEmployer: 0,
  netPay: 0,
  employerCost: 0,
};

function summarize(runs: PayrollRun[]): Summary {
  return runs.reduce(
    (acc, run) => {
      const t = run.totals;
      return {
        employees: Math.max(acc.employees, t?.employeeCount ?? 0),
        grossPay: acc.grossPay + (t?.grossPay ?? 0),
        incomeTax: acc.incomeTax + (t?.incomeTax ?? 0),
        pensionEmployee: acc.pensionEmployee + (t?.pensionEmployee ?? 0),
        pensionEmployer: acc.pensionEmployer + (t?.pensionEmployer ?? 0),
        netPay: acc.netPay + (t?.netPay ?? 0),
        employerCost: acc.employerCost + (t?.grossPay ?? 0) + (t?.pensionEmployer ?? 0),
      };
    },
    { ...EMPTY_SUMMARY },
  );
}

const COLUMNS: { key: keyof Summary; label: string }[] = [
  { key: 'grossPay', label: 'Gross Pay' },
  { key: 'incomeTax', label: 'Income Tax' },
  { key: 'pensionEmployee', label: 'Pension 7%' },
  { key: 'pensionEmployer', label: 'Pension 11%' },
  { key: 'netPay', label: 'Net Paid' },
  { key: 'employerCost', label: 'Total Cost' },
];

function SummaryCells({ s, bold }: { s: Summary; bold?: boolean }) {
  return (
    <>
      {COLUMNS.map((c) => (
        <td
          key={c.key}
          className={`px-4 py-3 text-right whitespace-nowrap ${bold || c.key === 'netPay' ? 'font-semibold' : ''}`}
        >
          {formatBirr(s[c.key])}
        </td>
      ))}
    </>
  );
}

function HeaderCells() {
  return (
    <>
      {COLUMNS.map((c) => (
        <th key={c.key} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
          {c.label}
        </th>
      ))}
    </>
  );
}

export default function PayrollReport({ runs }: { runs: PayrollRun[] }) {
  const years = [...new Set(runs.map((r) => r.year))].sort((a, b) => b - a);
  const [year, setYear] = useState<number | undefined>(years[0]);

  if (runs.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500">
        No saved payrolls yet. Create a payroll to see the report.
      </div>
    );
  }

  const yearRuns = runs.filter((r) => r.year === year);
  const yearTotal = summarize(yearRuns);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Year (ዓ.ም)</label>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y} E.C.
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Net Paid to Employees', yearTotal.netPay],
          ['Income Tax', yearTotal.incomeTax],
          ['Pension (7% + 11%)', yearTotal.pensionEmployee + yearTotal.pensionEmployer],
          ['Total Payroll Cost', yearTotal.employerCost],
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl shadow-sm p-5">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{formatBirr(value as number)}</p>
            <p className="text-xs text-gray-400 mt-1">Birr · {year} E.C.</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 font-semibold text-gray-900">Monthly — {year} E.C.</div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Month</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Employees</th>
                <HeaderCells />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {ETHIOPIAN_MONTHS.map((m, i) => {
                const monthRuns = yearRuns.filter((r) => r.month === i + 1);
                if (monthRuns.length === 0) return null;
                const s = summarize(monthRuns);
                return (
                  <tr key={m.en} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {m.am} <span className="text-gray-500">({m.en})</span>
                    </td>
                    <td className="px-4 py-3 text-right">{s.employees}</td>
                    <SummaryCells s={s} />
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-gray-50">
              <tr>
                <td className="px-4 py-3 font-semibold">Year Total</td>
                <td className="px-4 py-3"></td>
                <SummaryCells s={yearTotal} bold />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 font-semibold text-gray-900">Yearly</div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Year</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Months</th>
                <HeaderCells />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {years.map((y) => {
                const r = runs.filter((run) => run.year === y);
                return (
                  <tr key={y} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">{y} E.C.</td>
                    <td className="px-4 py-3 text-right">{new Set(r.map((run) => run.month)).size}</td>
                    <SummaryCells s={summarize(r)} />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Net Paid is what employees received after tax, pension and other deductions. Total Cost is gross pay plus the
        employer&apos;s 11% pension.
      </p>
    </div>
  );
}
