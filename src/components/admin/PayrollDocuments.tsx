import Image from 'next/image';
import logo from '@/app/icon.png';
import { PayrollRun, ETHIOPIAN_MONTHS, formatBirr } from '@/lib/payroll';

// Printable versions of the monthly payroll sheet and the two government
// declarations (Schedule "ሀ" employment income tax, private-employee pension).
// Styling uses plain bordered tables so the print output matches the paper forms.

const cell = 'border border-black px-1 py-0.5 align-top';
const num = `${cell} text-right whitespace-nowrap`;
const head = `${cell} text-center align-middle font-normal`;

// Pad the declaration tables to a minimum row count like the paper forms.
const MIN_FORM_ROWS = 4;

function blankRows(count: number, cols: number) {
  return Array.from({ length: Math.max(0, MIN_FORM_ROWS - count) }, (_, i) => (
    <tr key={`blank-${i}`}>
      {Array.from({ length: cols }, (_, j) => (
        <td key={j} className={`${cell} h-5`}></td>
      ))}
    </tr>
  ));
}

function FormHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <table className="w-full border-collapse mb-1">
      <tbody>
        <tr>
          <td className={`${cell} w-1/2 text-center font-semibold text-[12px]`}>
            የኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ
            <br />
            የገቢዎች ሚኒስቴር
          </td>
          <td className={`${cell} text-center text-[11px]`}>
            <div className="font-semibold">{title}</div>
            <div>{subtitle}</div>
          </td>
          <td className={`${cell} w-20 text-center align-middle`}>
            <Image src={logo} alt="Ethiochinet Logistics" className="w-16 h-16 mx-auto" />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function TaxpayerSection({ run, accountNumber }: { run: PayrollRun; accountNumber: string }) {
  const c = run.company;
  const month = ETHIOPIAN_MONTHS[run.month - 1];
  return (
    <table className="w-full border-collapse mb-1">
      <tbody>
        <tr>
          <td colSpan={6} className={`${cell} text-center font-semibold bg-gray-100`}>
            ክፍል 1. የግብር ከፋይ ዝርዝር መረጃ
          </td>
        </tr>
        <tr>
          <td colSpan={3} rowSpan={1} className={cell}>
            <div className="text-[9px]">1. የግብር ከፋዩ ስም</div>
            <div className="font-semibold">{c.nameAmharic || c.name}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">3. የግብር ከፋይ መለያ ቁጥር</div>
            <div className="font-semibold">{c.tin}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">4. የግብር ሂሳብ ቁጥር</div>
            <div className="font-semibold">{accountNumber}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">8. የክፍያ ጊዜ</div>
            <div className="font-semibold">
              ወር {month?.am} {run.year} ዓ.ም
            </div>
            <div className="text-[9px]">Page 1 of 1</div>
          </td>
        </tr>
        <tr>
          <td className={cell}>
            <div className="text-[9px]">2a. ክልል</div>
            <div>{c.region}</div>
          </td>
          <td colSpan={2} className={cell}>
            <div className="text-[9px]">2b. ዞን/ክፍለ ከተማ</div>
            <div>{c.zone}</div>
          </td>
          <td colSpan={2} className={cell}>
            <div className="text-[9px]">5. የግብር ሰብሳቢ መ/ቤት ስም</div>
            <div>{c.taxCenter}</div>
          </td>
          <td rowSpan={2} className={cell}>
            <div className="text-[9px]">የሰነድ ቁጥር (ለቢሮ አገልግሎት ብቻ)</div>
          </td>
        </tr>
        <tr>
          <td className={cell}>
            <div className="text-[9px]">2c. ወረዳ</div>
            <div>{c.woreda}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">2d. ቀበሌ/ገበሬ ማህበር</div>
            <div>{c.kebele}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">2e. የቤት ቁጥር</div>
            <div>{c.houseNumber}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">6. ስልክ ቁጥር</div>
            <div>{c.phone}</div>
          </td>
          <td className={cell}>
            <div className="text-[9px]">7. የፋክስ ቁጥር</div>
            <div>{c.fax}</div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function SummaryTable({ title, lines }: { title: string; lines: [string, string][] }) {
  return (
    <table className="w-full border-collapse">
      <tbody>
        <tr>
          <td colSpan={3} className={`${cell} font-semibold bg-gray-100`}>
            {title}
          </td>
        </tr>
        {lines.map(([label, value], i) => (
          <tr key={i}>
            <td className={`${cell} w-8 text-center`}>{(i + 1) * 10}</td>
            <td className={cell}>{label}</td>
            <td className={`${num} w-28 font-semibold`}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OfficeUseTable() {
  return (
    <table className="w-full border-collapse">
      <tbody>
        <tr>
          <td colSpan={2} className={`${cell} text-center font-semibold bg-gray-100`}>
            ለቢሮ አገልግሎት ብቻ
          </td>
        </tr>
        {['የተከፈለበት ቀን', 'የደረሰኝ ቁጥር', 'የገንዘብ ልክ', 'ቼክ ቁጥር', 'የገንዘብ ተቀባይ ፊርማ'].map((label) => (
          <tr key={label}>
            <td className={`${cell} w-1/2`}>{label}</td>
            <td className={cell}></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DeclarationSection({ run }: { run: PayrollRun }) {
  return (
    <table className="w-full border-collapse mt-1">
      <tbody>
        <tr>
          <td colSpan={4} className={`${cell} text-center font-semibold bg-gray-100`}>
            ክፍል 5. የትክክለኛነት ማረጋገጫ
          </td>
        </tr>
        <tr>
          <td className={`${cell} w-[38%] text-[9px]`}>
            ከላይ የተገለጸው ማስታወቂያና የተሰጠው መረጃ በሙሉ የተሟላና ትክክለኛ መሆኑን አረጋግጣለሁ። ትክክለኛ ያልሆነ መረጃ ማቅረብ በግብር ሕጎችም ሆነ
            በወንጀለኛ መቅጫ ሕግ የሚያስቀጣ መሆኑን እገነዘባለሁ።
          </td>
          <td className={cell}>
            <div className="text-[9px] mb-1">የግብር ከፋዩ/ሕጋዊ ወኪሉ</div>
            <div>ስም: {run.approvedBy}</div>
            <div>ፊርማ: ____________________</div>
            <div>ቀን: ____________________</div>
          </td>
          <td className={`${cell} w-28 text-center align-middle text-gray-400`}>ማኅተም</td>
          <td className={cell}>
            <div className="text-[9px] mb-1">የግብር ባለሥልጣን</div>
            <div>ስም: ____________________</div>
            <div>ፊርማ: ____________________</div>
            <div>ቀን: ____________________</div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function IncomeTaxForm({ run }: { run: PayrollRun }) {
  const t = run.totals;
  const cols = 13;
  return (
    <div className="payroll-doc text-[10px] leading-tight text-black">
      <FormHeader
        title="የሠንጠረዥ “ሀ” የሥራ ግብር ክፍያ ማስታወቂያ ቅፅ (ለቀጣሪዎች)"
        subtitle="(የገቢ ግብር አዋጅ ቁጥር 979/2008)"
      />
      <TaxpayerSection run={run} accountNumber={run.company.taxAccountNumber} />

      <table className="w-full border-collapse mb-1">
        <thead>
          <tr>
            <th colSpan={cols} className={`${cell} text-center font-semibold bg-gray-100`}>
              ክፍል 2. የማስታወቂያ ዝርዝር መረጃ
            </th>
          </tr>
          <tr>
            <th rowSpan={2} className={head}>ሀ) ተ.ቁ</th>
            <th rowSpan={2} className={head}>ለ) የሠራተኛው የግብር ከፋይ መለያ ቁጥር (TIN)</th>
            <th rowSpan={2} className={head}>ሐ) የሠራተኛው ስም፣ የአባት ስም እና የአያት ስም</th>
            <th rowSpan={2} className={head}>መ) የተቀጠሩበት ቀን</th>
            <th rowSpan={2} className={head}>ሠ) ደመወዝ /ብር/</th>
            <th rowSpan={2} className={head}>ረ) ጠቅላላ የትራንስፖርት አበል /ብር/</th>
            <th colSpan={2} className={head}>ተጨማሪ ክፍያዎች</th>
            <th rowSpan={2} className={head}>ቀ) በግብር የሚያስከፍል ገቢ /ብር/ (ሠ+ሰ+ሸ)</th>
            <th rowSpan={2} className={head}>በ) የሥራ ግብር /ብር/</th>
            <th rowSpan={2} className={head}>ተ) የትምህርት የወጪ መጋራት ክፍያ /ብር/</th>
            <th rowSpan={2} className={head}>ቸ) የተጣራ ተከፋይ /ብር/</th>
            <th rowSpan={2} className={head}>ኀ) የሠራተኛ ፊርማ</th>
          </tr>
          <tr>
            <th className={head}>ሰ) የትርፍ ሰዓት ክፍያ /ብር/</th>
            <th className={head}>ሸ) ሌሎች ጥቅማ ጥቅሞች /ብር/</th>
          </tr>
        </thead>
        <tbody>
          {run.rows.map((r, i) => (
            <tr key={r.employeeId}>
              <td className={`${cell} text-center`}>{i + 1}</td>
              <td className={cell}>{r.tin}</td>
              <td className={cell}>{r.fullName}</td>
              <td className={cell}>{r.startDate}</td>
              <td className={num}>{formatBirr(r.basicSalary)}</td>
              <td className={num}>{formatBirr(r.transportAllowance)}</td>
              <td className={num}>{formatBirr(r.overtime)}</td>
              <td className={num}>{formatBirr(r.otherTaxableBenefits)}</td>
              <td className={num}>{formatBirr(r.taxableIncome)}</td>
              <td className={num}>{formatBirr(r.incomeTax)}</td>
              <td className={num}>{formatBirr(r.costSharing)}</td>
              <td className={num}>{formatBirr(r.netPay)}</td>
              <td className={cell}></td>
            </tr>
          ))}
          {blankRows(run.rows.length, cols)}
          <tr className="font-semibold">
            <td colSpan={4} className={`${cell} text-center`}>ድምር</td>
            <td className={num}>{formatBirr(t.basicSalary)}</td>
            <td className={num}>{formatBirr(t.transportAllowance)}</td>
            <td className={num}>{formatBirr(t.overtime)}</td>
            <td className={num}>{formatBirr(t.otherTaxableBenefits)}</td>
            <td className={num}>{formatBirr(t.taxableIncome)}</td>
            <td className={num}>{formatBirr(t.incomeTax)}</td>
            <td className={num}>{formatBirr(t.costSharing)}</td>
            <td className={num}>{formatBirr(t.netPay)}</td>
            <td className={cell}></td>
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-[1fr_1fr_0.8fr] gap-2">
        <SummaryTable
          title="ክፍል 3. የወሩ የተጠቃለለ ሂሳብ"
          lines={[
            ['በዚህ ወር ደመወዝ የተከፈላቸው ሠራተኞች ብዛት', String(t.employeeCount)],
            ['የወሩ ጠቅላላ የሥራ ግብር የሚከፈልበት ገቢ (ከላይ ካለው ሠንጠረዥ (ቀ))', formatBirr(t.taxableIncome)],
            ['የወሩ ጠቅላላ መከፈል ያለበት የሥራ ግብር (ከላይ ካለው ሠንጠረዥ (በ))', formatBirr(t.incomeTax)],
            ['የወሩ ጠቅላላ የትምህርት የወጪ መጋራት ክፍያ (ከላይ ካለው ሠንጠረዥ (ተ))', formatBirr(t.costSharing)],
          ]}
        />
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td colSpan={3} className={`${cell} font-semibold bg-gray-100`}>
                ክፍል 4. በዚህ ወር ሥራ የለቀቁ ሠራተኞች ዝርዝር መረጃ
              </td>
            </tr>
            <tr>
              <td className={`${head} w-8`}>ተ.ቁ</td>
              <td className={head}>የሠራተኛው የግብር ከፋይ መለያ ቁጥር</td>
              <td className={head}>የሠራተኛው ስም፣ የአባት ስም እና የአያት ስም</td>
            </tr>
            {run.leftEmployees?.map((l, i) => (
              <tr key={i}>
                <td className={`${cell} text-center`}>{i + 1}</td>
                <td className={cell}>{l.tin}</td>
                <td className={cell}>{l.fullName}</td>
              </tr>
            ))}
            {Array.from({ length: Math.max(0, 3 - (run.leftEmployees?.length ?? 0)) }, (_, i) => (
              <tr key={`l-${i}`}>
                <td className={`${cell} h-5`}></td>
                <td className={cell}></td>
                <td className={cell}></td>
              </tr>
            ))}
          </tbody>
        </table>
        <OfficeUseTable />
      </div>

      <DeclarationSection run={run} />
    </div>
  );
}

export function PensionForm({ run }: { run: PayrollRun }) {
  const t = run.totals;
  const cols = 9;
  return (
    <div className="payroll-doc text-[10px] leading-tight text-black">
      <FormHeader
        title="የግል ድርጅት ሠራተኞች የጡረታ መዋጮ ማሳወቂያ ቅፅ"
        subtitle="(የግል ድርጅት ሠራተኞች ጡረታ አዋጅ ቁጥር 1268/2014)"
      />
      <TaxpayerSection run={run} accountNumber={run.company.pensionAccountNumber} />

      <table className="w-full border-collapse mb-1">
        <thead>
          <tr>
            <th colSpan={cols} className={`${cell} text-center font-semibold bg-gray-100`}>
              ክፍል 2. የማስታወቂያ ዝርዝር መረጃ
            </th>
          </tr>
          <tr>
            <th className={head}>ሀ) ተ.ቁ</th>
            <th className={head}>ለ) የቋሚ ሠራተኛው የግብር ከፋይ መለያ ቁጥር (TIN)</th>
            <th className={head}>ሐ) የሠራተኛው ስም፣ የአባት ስም እና የአያት ስም</th>
            <th className={head}>መ) የተቀጠሩበት ቀን /ቀን/ወር/ዓ.ም/</th>
            <th className={head}>ሠ) ደመወዝ /ብር/</th>
            <th className={head}>ረ) የሠራተኛው የጡረታ መዋጮ መጠን 7%</th>
            <th className={head}>ሰ) የአሰሪው የጡረታ መዋጮ መጠን 11%</th>
            <th className={head}>ሸ) በአጠቃላይ የጡረታ መዋጮ መጠን 18% (ረ+ሰ)</th>
            <th className={head}>ፊርማ</th>
          </tr>
        </thead>
        <tbody>
          {run.rows.map((r, i) => (
            <tr key={r.employeeId}>
              <td className={`${cell} text-center`}>{i + 1}</td>
              <td className={cell}>{r.tin}</td>
              <td className={cell}>{r.fullName}</td>
              <td className={cell}>{r.startDate}</td>
              <td className={num}>{formatBirr(r.basicSalary)}</td>
              <td className={num}>{formatBirr(r.pensionEmployee)}</td>
              <td className={num}>{formatBirr(r.pensionEmployer)}</td>
              <td className={num}>{formatBirr(r.pensionEmployee + r.pensionEmployer)}</td>
              <td className={cell}></td>
            </tr>
          ))}
          {blankRows(run.rows.length, cols)}
          <tr className="font-semibold">
            <td colSpan={4} className={`${cell} text-center`}>ድምር</td>
            <td className={num}>{formatBirr(t.basicSalary)}</td>
            <td className={num}>{formatBirr(t.pensionEmployee)}</td>
            <td className={num}>{formatBirr(t.pensionEmployer)}</td>
            <td className={num}>{formatBirr(t.pensionTotal)}</td>
            <td className={cell}></td>
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-[1.2fr_0.8fr] gap-2">
        <SummaryTable
          title="ክፍል 3. የወሩ የተጠቃለለ ሂሳብ"
          lines={[
            ['በዚህ ወር ደመወዝ የተከፈላቸው ሠራተኞች ብዛት', String(t.employeeCount)],
            ['የወሩ ጠቅላላ የሠራተኞች ደመወዝ (ከላይ ካለው ሠንጠረዥ (ሠ))', formatBirr(t.basicSalary)],
            ['የወሩ ጠቅላላ የሠራተኞች የጡረታ መዋጮ መጠን (ከላይ ካለው ሠንጠረዥ (ረ))', formatBirr(t.pensionEmployee)],
            ['የወሩ ጠቅላላ የአሰሪው የጡረታ መዋጮ መጠን (ከላይ ካለው ሠንጠረዥ (ሰ))', formatBirr(t.pensionEmployer)],
            ['የወሩ ጠቅላላ የጡረታ መዋጮ መጠን (ከላይ ካለው ሠንጠረዥ (ሸ))', formatBirr(t.pensionTotal)],
          ]}
        />
        <OfficeUseTable />
      </div>

      <DeclarationSection run={run} />
    </div>
  );
}

export function PayrollSheet({ run }: { run: PayrollRun }) {
  const t = run.totals;
  const month = ETHIOPIAN_MONTHS[run.month - 1];
  return (
    <div className="payroll-doc text-[10px] leading-tight text-black">
      <div className="relative text-center mb-3">
        <Image src={logo} alt="Ethiochinet Logistics" className="absolute left-0 top-0 w-20 h-20" />
        <div className="text-[15px] font-bold">{run.company.name}</div>
        {run.company.nameAmharic && <div className="text-[12px]">{run.company.nameAmharic}</div>}
        <div className="text-[13px] font-semibold mt-1">
          Payroll Sheet — {month?.en} {run.year} E.C. ({month?.am} {run.year} ዓ.ም)
        </div>
        {run.company.tin && <div>TIN: {run.company.tin}</div>}
      </div>

      <table className="w-full border-collapse">
        <thead className="bg-gray-100">
          <tr>
            <th rowSpan={2} className={head}>No</th>
            <th rowSpan={2} className={head}>Employee Name</th>
            <th rowSpan={2} className={head}>TIN</th>
            <th rowSpan={2} className={head}>Position</th>
            <th colSpan={5} className={head}>Earnings</th>
            <th rowSpan={2} className={head}>Taxable Income</th>
            <th colSpan={5} className={head}>Deductions</th>
            <th rowSpan={2} className={head}>Net Pay</th>
            <th rowSpan={2} className={head}>Employer Pension 11%</th>
            <th rowSpan={2} className={`${head} w-20`}>Signature</th>
          </tr>
          <tr>
            <th className={head}>Basic Salary</th>
            <th className={head}>Transport</th>
            <th className={head}>Overtime</th>
            <th className={head}>Other</th>
            <th className={head}>Gross Pay</th>
            <th className={head}>Income Tax</th>
            <th className={head}>Pension 7%</th>
            <th className={head}>Cost Sharing</th>
            <th className={head}>Other</th>
            <th className={head}>Total</th>
          </tr>
        </thead>
        <tbody>
          {run.rows.map((r, i) => (
            <tr key={r.employeeId}>
              <td className={`${cell} text-center`}>{i + 1}</td>
              <td className={cell}>{r.fullName}</td>
              <td className={cell}>{r.tin}</td>
              <td className={cell}>{r.position}</td>
              <td className={num}>{formatBirr(r.basicSalary)}</td>
              <td className={num}>{formatBirr(r.transportAllowance)}</td>
              <td className={num}>{formatBirr(r.overtime)}</td>
              <td className={num}>{formatBirr(r.otherTaxableBenefits)}</td>
              <td className={num}>{formatBirr(r.grossPay)}</td>
              <td className={num}>{formatBirr(r.taxableIncome)}</td>
              <td className={num}>{formatBirr(r.incomeTax)}</td>
              <td className={num}>{formatBirr(r.pensionEmployee)}</td>
              <td className={num}>{formatBirr(r.costSharing)}</td>
              <td className={num}>{formatBirr(r.otherDeductions)}</td>
              <td className={num}>{formatBirr(r.totalDeductions)}</td>
              <td className={`${num} font-semibold`}>{formatBirr(r.netPay)}</td>
              <td className={num}>{formatBirr(r.pensionEmployer)}</td>
              <td className={`${cell} h-6`}></td>
            </tr>
          ))}
          <tr className="font-semibold bg-gray-100">
            <td colSpan={4} className={`${cell} text-center`}>Total</td>
            <td className={num}>{formatBirr(t.basicSalary)}</td>
            <td className={num}>{formatBirr(t.transportAllowance)}</td>
            <td className={num}>{formatBirr(t.overtime)}</td>
            <td className={num}>{formatBirr(t.otherTaxableBenefits)}</td>
            <td className={num}>{formatBirr(t.grossPay)}</td>
            <td className={num}>{formatBirr(t.taxableIncome)}</td>
            <td className={num}>{formatBirr(t.incomeTax)}</td>
            <td className={num}>{formatBirr(t.pensionEmployee)}</td>
            <td className={num}>{formatBirr(t.costSharing)}</td>
            <td className={num}>{formatBirr(t.otherDeductions)}</td>
            <td className={num}>{formatBirr(t.totalDeductions)}</td>
            <td className={num}>{formatBirr(t.netPay)}</td>
            <td className={num}>{formatBirr(t.pensionEmployer)}</td>
            <td className={cell}></td>
          </tr>
        </tbody>
      </table>

      <div className="grid grid-cols-3 gap-8 mt-10 text-[11px]">
        {[
          ['Prepared By', run.preparedBy],
          ['Checked By', ''],
          ['Approved By', run.approvedBy],
        ].map(([label, name]) => (
          <div key={label}>
            <div className="font-semibold">{label}</div>
            <div className="mt-2">Name: {name || '______________________'}</div>
            <div className="mt-2">Signature: ______________________</div>
            <div className="mt-2">Date: ______________________</div>
          </div>
        ))}
      </div>
    </div>
  );
}
