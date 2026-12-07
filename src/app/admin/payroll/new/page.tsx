'use client';

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { collection, getDocs, getDoc, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';
import { HiArrowLeft, HiSave, HiTrash } from 'react-icons/hi';
import { toast } from 'sonner';
import {
  Employee,
  CompanyInfo,
  PayrollRow,
  PayrollRun,
  LeftEmployee,
  EMPTY_COMPANY,
  ETHIOPIAN_MONTHS,
  calculateRow,
  calculateTotals,
  formatBirr,
  periodLabel,
  toEthiopian,
} from '@/lib/payroll';

type EditableKey =
  | 'basicSalary'
  | 'transportAllowance'
  | 'overtime'
  | 'otherTaxableBenefits'
  | 'costSharing'
  | 'otherDeductions';

const EDITABLE_COLUMNS: { key: EditableKey; label: string }[] = [
  { key: 'basicSalary', label: 'Basic Salary' },
  { key: 'transportAllowance', label: 'Transport' },
  { key: 'overtime', label: 'Overtime' },
  { key: 'otherTaxableBenefits', label: 'Other Benefits' },
  { key: 'costSharing', label: 'Cost Sharing' },
  { key: 'otherDeductions', label: 'Other Deductions' },
];

const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500';

function rowFromEmployee(e: Employee): PayrollRow {
  return calculateRow({
    employeeId: e.id!,
    fullName: e.fullName,
    tin: e.tin,
    position: e.position,
    startDate: e.startDate,
    basicSalary: e.basicSalary,
    transportAllowance: e.transportAllowance,
    overtime: 0,
    otherTaxableBenefits: 0,
    costSharing: 0,
    otherDeductions: 0,
  });
}

function PayrollForm() {
  const router = useRouter();
  const editId = useSearchParams().get('id');
  const today = toEthiopian(new Date());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [company, setCompany] = useState<CompanyInfo>(EMPTY_COMPANY);
  const [month, setMonth] = useState(today.month);
  const [year, setYear] = useState(today.year);
  const [rows, setRows] = useState<PayrollRow[]>([]);
  const [leftEmployees, setLeftEmployees] = useState<LeftEmployee[]>([]);
  const [preparedBy, setPreparedBy] = useState('');
  const [approvedBy, setApprovedBy] = useState('');

  useEffect(() => {
    load();
  }, [editId]);

  const load = async () => {
    try {
      const [employeesSnap, companySnap] = await Promise.all([
        getDocs(collection(db, 'employees')),
        getDoc(doc(db, 'payrollSettings', 'company')),
      ]);
      const allEmployees = employeesSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Employee) }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
      setEmployees(allEmployees);
      const companyInfo = companySnap.exists()
        ? { ...EMPTY_COMPANY, ...(companySnap.data() as CompanyInfo) }
        : EMPTY_COMPANY;
      setCompany(companyInfo);

      if (editId) {
        const runSnap = await getDoc(doc(db, 'payrollRuns', editId));
        if (!runSnap.exists()) {
          toast.error('Payroll not found');
          router.push('/admin/payroll');
          return;
        }
        const run = runSnap.data() as PayrollRun;
        setMonth(run.month);
        setYear(run.year);
        setRows(run.rows ?? []);
        setLeftEmployees(run.leftEmployees ?? []);
        setPreparedBy(run.preparedBy ?? '');
        setApprovedBy(run.approvedBy ?? '');
      } else {
        setRows(allEmployees.filter((e) => e.active).map(rowFromEmployee));
      }
    } catch (error) {
      console.error('Error loading payroll form:', error);
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  const totals = useMemo(() => calculateTotals(rows), [rows]);
  const availableEmployees = employees.filter((e) => !rows.some((r) => r.employeeId === e.id));
  const inactiveEmployees = employees.filter((e) => !e.active);

  const updateRow = (index: number, key: EditableKey, value: number) => {
    setRows((prev) => prev.map((r, i) => (i === index ? calculateRow({ ...r, [key]: value }) : r)));
  };

  const addEmployee = (id: string) => {
    const employee = employees.find((e) => e.id === id);
    if (employee) setRows((prev) => [...prev, rowFromEmployee(employee)]);
  };

  const toggleLeft = (e: Employee) => {
    setLeftEmployees((prev) =>
      prev.some((l) => l.tin === e.tin && l.fullName === e.fullName)
        ? prev.filter((l) => !(l.tin === e.tin && l.fullName === e.fullName))
        : [...prev, { tin: e.tin, fullName: e.fullName }],
    );
  };

  const handleSave = async () => {
    if (rows.length === 0) {
      toast.error('Add at least one employee');
      return;
    }
    setSaving(true);
    try {
      const data = {
        month,
        year,
        period: periodLabel(month, year),
        company,
        rows,
        totals,
        leftEmployees,
        preparedBy,
        approvedBy,
        updatedAt: new Date().toISOString(),
      };
      let id = editId;
      if (editId) {
        await updateDoc(doc(db, 'payrollRuns', editId), data);
      } else {
        const ref = await addDoc(collection(db, 'payrollRuns'), { ...data, createdAt: new Date().toISOString() });
        id = ref.id;
      }
      toast.success('Payroll saved');
      router.push(`/admin/payroll/${id}`);
    } catch (error) {
      console.error('Error saving payroll:', error);
      toast.error('Failed to save payroll');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading employees...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <Link href="/admin/payroll" className="text-gray-500 hover:text-gray-700">
            <HiArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{editId ? 'Edit Payroll' : 'New Payroll'}</h1>
            <p className="text-gray-600">{periodLabel(month, year)}</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
        >
          <HiSave className="w-5 h-5 mr-2" />
          {saving ? 'Saving...' : 'Save Payroll'}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Month (ወር)</label>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={inputClass}>
            {ETHIOPIAN_MONTHS.map((m, i) => (
              <option key={m.en} value={i + 1}>
                {m.am} ({m.en})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Year (ዓ.ም)</label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value) || today.year)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Prepared By</label>
          <input type="text" value={preparedBy} onChange={(e) => setPreparedBy(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Approved By</label>
          <input type="text" value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                {EDITABLE_COLUMNS.map((c) => (
                  <th key={c.key} className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase">Taxable</th>
                <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase">Income Tax</th>
                <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase">Pension 7%</th>
                <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Pay</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.map((row, index) => (
                <tr key={row.employeeId} className="hover:bg-gray-50">
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{row.fullName}</div>
                    <div className="text-xs text-gray-500">{row.tin || 'No TIN'}</div>
                  </td>
                  {EDITABLE_COLUMNS.map((c) => (
                    <td key={c.key} className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        value={row[c.key]}
                        onChange={(e) => updateRow(index, c.key, parseFloat(e.target.value) || 0)}
                        className="w-28 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right whitespace-nowrap">{formatBirr(row.taxableIncome)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">{formatBirr(row.incomeTax)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">{formatBirr(row.pensionEmployee)}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap font-semibold">{formatBirr(row.netPay)}</td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                      className="text-red-600 hover:text-red-900"
                      title="Remove from this payroll"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={EDITABLE_COLUMNS.length + 6} className="px-6 py-8 text-center text-gray-500">
                    No employees in this payroll. Add employees in the Employees tab first.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-gray-50 font-semibold">
              <tr>
                <td className="px-3 py-3">Total ({totals.employeeCount})</td>
                {EDITABLE_COLUMNS.map((c) => (
                  <td key={c.key} className="px-3 py-3 whitespace-nowrap">
                    {formatBirr(totals[c.key])}
                  </td>
                ))}
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatBirr(totals.taxableIncome)}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatBirr(totals.incomeTax)}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatBirr(totals.pensionEmployee)}</td>
                <td className="px-3 py-3 text-right whitespace-nowrap">{formatBirr(totals.netPay)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
        {availableEmployees.length > 0 && (
          <div className="p-4 border-t border-gray-200">
            <select
              value=""
              onChange={(e) => addEmployee(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">+ Add employee to this payroll…</option>
              {availableEmployees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName}
                  {e.active ? '' : ' (left)'}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {inactiveEmployees.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-1">Employees who left this month</h2>
          <p className="text-sm text-gray-600 mb-4">
            Listed in Section 4 (ክፍል 4) of the income tax declaration.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {inactiveEmployees.map((e) => (
              <label key={e.id} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={leftEmployees.some((l) => l.tin === e.tin && l.fullName === e.fullName)}
                  onChange={() => toggleLeft(e)}
                  className="h-4 w-4 text-teal-600 rounded"
                />
                {e.fullName} {e.terminationDate ? `— left ${e.terminationDate}` : ''}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Income tax uses the monthly brackets of Proclamation 979/2008 (0% up to 600 … 35%
          above 10,900). Transport allowance is excluded from taxable income. Pension is 7% (employee) + 11%
          (employer) of basic salary.
        </p>
      </div>
    </div>
  );
}

export default function NewPayrollPage() {
  return (
    <Suspense fallback={null}>
      <PayrollForm />
    </Suspense>
  );
}
