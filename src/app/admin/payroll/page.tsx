'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';
import { HiPlus, HiSave, HiX, HiEye } from 'react-icons/hi';
import { toast } from 'sonner';
import DataTable from '@/components/admin/DataTable';
import PayrollReport from '@/components/admin/PayrollReport';
import {
  Employee,
  CompanyInfo,
  PayrollRun,
  EMPTY_COMPANY,
  formatBirr,
  periodLabel,
} from '@/lib/payroll';

type Tab = 'runs' | 'employees' | 'company' | 'report';

const EMPTY_EMPLOYEE: Employee = {
  fullName: '',
  tin: '',
  position: '',
  startDate: '',
  basicSalary: 0,
  transportAllowance: 0,
  active: true,
  terminationDate: '',
};

const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500';

export default function AdminPayrollPage() {
  const [tab, setTab] = useState<Tab>('runs');
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [company, setCompany] = useState<CompanyInfo>(EMPTY_COMPANY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [runsSnap, employeesSnap, companySnap] = await Promise.all([
        getDocs(collection(db, 'payrollRuns')),
        getDocs(collection(db, 'employees')),
        getDoc(doc(db, 'payrollSettings', 'company')),
      ]);
      setRuns(
        runsSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as PayrollRun) }))
          .sort((a, b) => b.year - a.year || b.month - a.month),
      );
      setEmployees(
        employeesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Employee) }))
          .sort((a, b) => a.fullName.localeCompare(b.fullName)),
      );
      if (companySnap.exists()) {
        setCompany({ ...EMPTY_COMPANY, ...(companySnap.data() as CompanyInfo) });
      }
    } catch (error) {
      console.error('Error fetching payroll data:', error);
      toast.error('Failed to load payroll data');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEmployee = async () => {
    if (!editing) return;
    if (!editing.fullName.trim()) {
      toast.error('Employee name is required');
      return;
    }
    setSaving(true);
    try {
      const { id, ...data } = editing;
      const payload = {
        ...data,
        basicSalary: Number(data.basicSalary) || 0,
        transportAllowance: Number(data.transportAllowance) || 0,
        updatedAt: new Date().toISOString(),
      };
      if (id) {
        await updateDoc(doc(db, 'employees', id), payload);
      } else {
        await addDoc(collection(db, 'employees'), { ...payload, createdAt: new Date().toISOString() });
      }
      toast.success('Employee saved');
      setEditing(null);
      fetchAll();
    } catch (error) {
      console.error('Error saving employee:', error);
      toast.error('Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEmployee = async (employee: Employee) => {
    if (confirm(`Delete ${employee.fullName}? Saved payrolls are not affected.`)) {
      try {
        await deleteDoc(doc(db, 'employees', employee.id!));
        toast.success('Employee deleted');
        fetchAll();
      } catch (error) {
        console.error('Error deleting employee:', error);
        toast.error('Failed to delete employee');
      }
    }
  };

  const handleDeleteRun = async (run: PayrollRun) => {
    if (confirm(`Delete payroll for ${periodLabel(run.month, run.year)}?`)) {
      try {
        await deleteDoc(doc(db, 'payrollRuns', run.id!));
        toast.success('Payroll deleted');
        fetchAll();
      } catch (error) {
        console.error('Error deleting payroll:', error);
        toast.error('Failed to delete payroll');
      }
    }
  };

  const handleSaveCompany = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'payrollSettings', 'company'), {
        ...company,
        updatedAt: new Date().toISOString(),
      });
      toast.success('Company information saved');
    } catch (error) {
      console.error('Error saving company info:', error);
      toast.error('Failed to save company information');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payroll...</p>
        </div>
      </div>
    );
  }

  const runColumns = [
    { key: 'period', label: 'Period', render: (_: unknown, run: PayrollRun) => periodLabel(run.month, run.year) },
    { key: 'employees', label: 'Employees', render: (_: unknown, run: PayrollRun) => run.totals?.employeeCount ?? 0 },
    { key: 'gross', label: 'Gross Pay', render: (_: unknown, run: PayrollRun) => formatBirr(run.totals?.grossPay) },
    { key: 'tax', label: 'Income Tax', render: (_: unknown, run: PayrollRun) => formatBirr(run.totals?.incomeTax) },
    { key: 'pension', label: 'Pension (18%)', render: (_: unknown, run: PayrollRun) => formatBirr(run.totals?.pensionTotal) },
    { key: 'net', label: 'Net Pay', render: (_: unknown, run: PayrollRun) => formatBirr(run.totals?.netPay) },
  ];

  const employeeColumns = [
    { key: 'fullName', label: 'Name' },
    { key: 'tin', label: 'TIN' },
    { key: 'position', label: 'Position' },
    { key: 'basicSalary', label: 'Basic Salary', render: (v: number) => formatBirr(v) },
    { key: 'transportAllowance', label: 'Transport', render: (v: number) => formatBirr(v) },
    {
      key: 'active',
      label: 'Status',
      render: (v: boolean) => (
        <span
          className={`px-2 py-1 rounded-full text-xs ${v ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}
        >
          {v ? 'Active' : 'Left'}
        </span>
      ),
    },
  ];

  const companyFields: { key: keyof CompanyInfo; label: string }[] = [
    { key: 'name', label: '1. Taxpayer Name (English)' },
    { key: 'nameAmharic', label: '1. የግብር ከፋዩ ስም (Amharic)' },
    { key: 'tin', label: '3. Taxpayer TIN (የግብር ከፋይ መለያ ቁጥር)' },
    { key: 'taxAccountNumber', label: '4. Tax Account Number (የግብር ሂሳብ ቁጥር)' },
    { key: 'pensionAccountNumber', label: 'Pension Account Number (የጡረታ ሂሳብ ቁጥር)' },
    { key: 'taxCenter', label: '5. Tax Center (የግብር ሰብሳቢ መ/ቤት ስም)' },
    { key: 'region', label: '2a. Region (ክልል)' },
    { key: 'zone', label: '2b. Zone / Sub-city (ዞን/ክፍለ ከተማ)' },
    { key: 'woreda', label: '2c. Woreda (ወረዳ)' },
    { key: 'kebele', label: '2d. Kebele (ቀበሌ)' },
    { key: 'houseNumber', label: '2e. House Number (የቤት ቁጥር)' },
    { key: 'phone', label: '6. Phone (ስልክ ቁጥር)' },
    { key: 'fax', label: '7. Fax (የፋክስ ቁጥር)' },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-4 justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
          <p className="text-gray-600">Monthly salary, income tax and pension declarations</p>
        </div>
        {tab === 'runs' && (
          <Link
            href="/admin/payroll/new"
            className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
          >
            <HiPlus className="w-5 h-5 mr-2" />
            New Payroll
          </Link>
        )}
        {tab === 'employees' && (
          <button
            onClick={() => setEditing({ ...EMPTY_EMPLOYEE })}
            className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
          >
            <HiPlus className="w-5 h-5 mr-2" />
            Add Employee
          </button>
        )}
        {tab === 'company' && (
          <button
            onClick={handleSaveCompany}
            disabled={saving}
            className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
          >
            <HiSave className="w-5 h-5 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-6 border-b border-gray-200">
        {(
          [
            ['runs', 'Payroll Runs'],
            ['employees', `Employees (${employees.length})`],
            ['company', 'Company Info'],
            ['report', 'Report'],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
              tab === key ? 'border-teal-600 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'runs' && (
        <DataTable
          columns={runColumns}
          data={runs}
          onDelete={handleDeleteRun}
          actions={(run: PayrollRun) => (
            <Link
              href={`/admin/payroll/${run.id}`}
              className="text-teal-600 hover:text-teal-900 inline-flex items-center"
              title="View / Print"
            >
              <HiEye className="w-5 h-5" />
            </Link>
          )}
          searchPlaceholder="Search payrolls..."
        />
      )}

      {tab === 'employees' && (
        <DataTable
          columns={employeeColumns}
          data={employees}
          onEdit={(e: Employee) => setEditing({ ...EMPTY_EMPLOYEE, ...e })}
          onDelete={handleDeleteEmployee}
          searchPlaceholder="Search employees..."
        />
      )}

      {tab === 'report' && <PayrollReport runs={runs} />}

      {tab === 'company' && (
        <div className="bg-white rounded-xl shadow-sm p-8">
          <p className="text-sm text-gray-600 mb-6">
            This information is printed in Section 1 (ክፍል 1) of the tax and pension declaration forms.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {companyFields.map((field) => (
              <div key={field.key}>
                <label className="block text-sm font-medium text-gray-700 mb-2">{field.label}</label>
                <input
                  type="text"
                  value={company[field.key]}
                  onChange={(e) => setCompany({ ...company, [field.key]: e.target.value })}
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-gray-600/75 z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-900">
                {editing.id ? 'Edit Employee' : 'Add Employee'}
              </h2>
              <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-gray-600">
                <HiX className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name (ስም፣ የአባት ስም እና የአያት ስም) *
                </label>
                <input
                  type="text"
                  value={editing.fullName}
                  onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Employee TIN</label>
                <input
                  type="text"
                  value={editing.tin}
                  onChange={(e) => setEditing({ ...editing, tin: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
                <input
                  type="text"
                  value={editing.position}
                  onChange={(e) => setEditing({ ...editing, position: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Start Date (የተቀጠሩበት ቀን)</label>
                <input
                  type="text"
                  value={editing.startDate}
                  onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                  className={inputClass}
                  placeholder="9/7/2025"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Basic Salary (ደመወዝ)</label>
                <input
                  type="number"
                  min="0"
                  value={editing.basicSalary}
                  onChange={(e) => setEditing({ ...editing, basicSalary: parseFloat(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transport Allowance (የትራንስፖርት አበል)
                </label>
                <input
                  type="number"
                  min="0"
                  value={editing.transportAllowance}
                  onChange={(e) => setEditing({ ...editing, transportAllowance: parseFloat(e.target.value) || 0 })}
                  className={inputClass}
                />
              </div>
              <div className="flex items-center gap-2 pt-8">
                <input
                  id="active"
                  type="checkbox"
                  checked={editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="h-4 w-4 text-teal-600 rounded"
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Active (included in new payrolls)
                </label>
              </div>
              {!editing.active && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Termination Date</label>
                  <input
                    type="text"
                    value={editing.terminationDate ?? ''}
                    onChange={(e) => setEditing({ ...editing, terminationDate: e.target.value })}
                    className={inputClass}
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t">
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEmployee}
                disabled={saving}
                className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                <HiSave className="w-5 h-5 mr-2" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
