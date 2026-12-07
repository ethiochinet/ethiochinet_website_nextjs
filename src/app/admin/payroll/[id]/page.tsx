'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { Noto_Sans_Ethiopic } from 'next/font/google';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';
import { HiArrowLeft, HiPencil, HiPrinter, HiDownload } from 'react-icons/hi';
import { toast } from 'sonner';
import { PayrollRun, ETHIOPIAN_MONTHS, payrollToCsv, periodLabel } from '@/lib/payroll';
import { PayrollSheet, IncomeTaxForm, PensionForm } from '@/components/admin/PayrollDocuments';

const ethiopic = Noto_Sans_Ethiopic({ subsets: ['ethiopic', 'latin'], weight: ['400', '600', '700'] });

type DocKey = 'sheet' | 'tax' | 'pension' | 'all';

const DOCS: { key: DocKey; label: string }[] = [
  { key: 'sheet', label: 'Payroll Sheet' },
  { key: 'tax', label: 'Income Tax Declaration' },
  { key: 'pension', label: 'Pension Declaration' },
  { key: 'all', label: 'All Documents' },
];

export default function PayrollRunPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<PayrollRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<DocKey>('sheet');

  useEffect(() => {
    fetchRun();
  }, [id]);

  const fetchRun = async () => {
    try {
      const snap = await getDoc(doc(db, 'payrollRuns', id));
      if (!snap.exists()) {
        toast.error('Payroll not found');
        router.push('/admin/payroll');
        return;
      }
      setRun({ id: snap.id, ...(snap.data() as PayrollRun) });
    } catch (error) {
      console.error('Error fetching payroll:', error);
      toast.error('Failed to load payroll');
    } finally {
      setLoading(false);
    }
  };

  const fileBase = run ? `payroll-${ETHIOPIAN_MONTHS[run.month - 1]?.en}-${run.year}` : 'payroll';

  // The browser print dialog doubles as "Save as PDF"; the document title becomes the file name.
  const handlePrint = () => {
    const previousTitle = document.title;
    document.title = `${fileBase}-${active}`;
    window.print();
    document.title = previousTitle;
  };

  const handleDownloadCsv = () => {
    if (!run) return;
    const blob = new Blob([payrollToCsv(run)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileBase}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !run) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payroll...</p>
        </div>
      </div>
    );
  }

  const show = (key: DocKey) => active === key || active === 'all';

  return (
    <div>
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          html, body { background: #fff !important; }
          .payroll-page-break { break-after: page; }
          .payroll-page-break:last-child { break-after: auto; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div className="print:hidden">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin/payroll" className="text-gray-500 hover:text-gray-700">
              <HiArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
              <p className="text-gray-600">{periodLabel(run.month, run.year)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/admin/payroll/new?id=${run.id}`}
              className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <HiPencil className="w-5 h-5 mr-2" />
              Edit
            </Link>
            <button
              onClick={handleDownloadCsv}
              className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <HiDownload className="w-5 h-5 mr-2" />
              Excel (CSV)
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
            >
              <HiPrinter className="w-5 h-5 mr-2" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200">
          {DOCS.map((d) => (
            <button
              key={d.key}
              onClick={() => setActive(d.key)}
              className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
                active === d.key ? 'border-teal-600 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`${ethiopic.className} space-y-6 print:space-y-0`}>
        {show('sheet') && (
          <div className="payroll-page-break bg-white rounded-xl shadow-sm p-6 overflow-x-auto print:p-0 print:shadow-none print:rounded-none print:overflow-visible">
            <PayrollSheet run={run} />
          </div>
        )}
        {show('tax') && (
          <div className="payroll-page-break bg-white rounded-xl shadow-sm p-6 overflow-x-auto print:p-0 print:shadow-none print:rounded-none print:overflow-visible">
            <IncomeTaxForm run={run} />
          </div>
        )}
        {show('pension') && (
          <div className="payroll-page-break bg-white rounded-xl shadow-sm p-6 overflow-x-auto print:p-0 print:shadow-none print:rounded-none print:overflow-visible">
            <PensionForm run={run} />
          </div>
        )}
      </div>
    </div>
  );
}
