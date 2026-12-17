import * as XLSX from 'xlsx';
import {
  AttendanceRecord,
  AttendanceStatus,
  BranchId,
  ProgramType,
  Student,
  StudentBillingSummary,
  Therapist,
  TherapistPayrollSummary,
} from '../types/erp';
import { BRANCHES, CENTER_META, PROGRAM_LIST } from '../data/mockData';

export interface ParsedAttendanceRow {
  rowNum: number;
  date: string;
  time: string;
  branchName: string;
  studentName: string;
  therapistName: string;
  program: ProgramType;
  status: AttendanceStatus;
  note: string;
  matchedStudentId?: string;
  matchedTherapistId?: string;
  matchedBranchId: BranchId;
  valid: boolean;
  error?: string;
}

function normalizeProgram(raw: string): ProgramType {
  const s = (raw || '').trim();
  if (s.includes('특수') || s.includes('체육') || s.includes('심리운동'))
    return '특수체육';
  if (
    s.includes('감각') ||
    s.includes('물리') ||
    s.includes('운동재활') ||
    s.includes('작업')
  )
    return '감각운동';
  if (s.includes('인지') || s.includes('학습')) return '인지학습';
  if (s.includes('언어')) return '언어재활';
  if (s.includes('미술') || s.includes('심리')) return '미술심리상담';
  return (PROGRAM_LIST.find((p) => p === s) ?? '특수체육') as ProgramType;
}

function normalizeStatus(raw: string): AttendanceStatus {
  const s = (raw || '').trim();
  if (s.includes('보강')) return '보강';
  if (s.includes('당일') || s.includes('취소')) return '당일취소';
  if (s.includes('결석')) return '결석';
  return '출석';
}

function normalizeDate(raw: unknown): string {
  if (typeof raw === 'number') {
    // Excel serial date
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${m}-${d}`;
    }
  }
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const mdMatch = s.match(/(\d{1,2})[./-](\d{1,2})/);
  if (mdMatch) {
    return `2026-${mdMatch[1].padStart(2, '0')}-${mdMatch[2].padStart(2, '0')}`;
  }
  return '2026-12-17';
}

export function matchRawRowsToAttendance(
  rawRows: Array<Record<string, unknown>>,
  students: Student[],
  therapists: Therapist[]
): ParsedAttendanceRow[] {
  return rawRows.map((row, idx) => {
    const dateVal =
      row['날짜'] ?? row['일자'] ?? row['수업일'] ?? row['date'] ?? '2026-12-17';
    const timeVal = String(row['시간'] ?? row['time'] ?? '15:00').trim();
    const studentName = String(
      row['원생명'] ?? row['아동명'] ?? row['원생'] ?? row['이름'] ?? ''
    ).trim();
    const therapistName = String(
      row['치료사'] ?? row['선생님'] ?? row['교사'] ?? row['담당교사'] ?? ''
    )
      .replace(/선생님|치료사|T$/g, '')
      .trim();
    const programRaw = String(
      row['프로그램'] ?? row['영역'] ?? row['과목'] ?? '특수체육'
    ).trim();
    const statusRaw = String(row['출결'] ?? row['상태'] ?? '출석').trim();
    const note = String(
      row['비고'] ?? row['수업메모'] ?? row['메모'] ?? ''
    ).trim();

    const matchedStudent = students.find((s) => s.name === studentName);
    const matchedTherapist = therapists.find((t) => t.name === therapistName);
    const branchId: BranchId =
      matchedStudent?.branchId ?? matchedTherapist?.branchId ?? 'busan';

    const errors: string[] = [];
    if (!matchedStudent) errors.push(`미등록 원생(${studentName || '공란'})`);
    if (!matchedTherapist)
      errors.push(`미등록 치료사(${therapistName || '공란'})`);

    return {
      rowNum: idx + 1,
      date: normalizeDate(dateVal),
      time: timeVal || '15:00',
      branchName: BRANCHES[branchId].shortName,
      studentName,
      therapistName,
      program: normalizeProgram(programRaw),
      status: normalizeStatus(statusRaw),
      note,
      matchedStudentId: matchedStudent?.id,
      matchedTherapistId: matchedTherapist?.id,
      matchedBranchId: branchId,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join(', ') : undefined,
    };
  });
}

export async function parseExcelFile(
  file: File,
  students: Student[],
  therapists: Therapist[]
): Promise<ParsedAttendanceRow[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });
  return matchRawRowsToAttendance(json, students, therapists);
}

export function parsePastedTableText(
  text: string,
  students: Student[],
  therapists: Therapist[]
): ParsedAttendanceRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const rows = lines.map((l) => l.split(delimiter).map((c) => c.trim()));

  const hasHeader =
    rows[0].some((c) =>
      ['날짜', '원생', '원생명', '아동명', '치료사', '선생님'].includes(c)
    );

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const mapped: Array<Record<string, unknown>> = dataRows.map((cols) => {
    if (hasHeader) {
      const obj: Record<string, unknown> = {};
      rows[0].forEach((header, i) => {
        obj[header] = cols[i] ?? '';
      });
      return obj;
    }
    return {
      날짜: cols[0] ?? '2026-12-17',
      시간: cols[1] ?? '15:00',
      원생명: cols[2] ?? '',
      치료사: cols[3] ?? '',
      프로그램: cols[4] ?? '특수체육',
      출결: cols[5] ?? '출석',
      비고: cols[6] ?? '',
    };
  });

  return matchRawRowsToAttendance(mapped, students, therapists);
}

export function downloadSampleAttendanceExcel() {
  const sampleRows = [
    {
      날짜: '2026-12-18',
      시간: '14:00',
      원생명: '김민준',
      치료사: '김도현',
      프로그램: '감각운동',
      출결: '출석',
      비고: '밸런스패드 코어 안정화 20분, 자세 균형 향상',
    },
    {
      날짜: '2026-12-18',
      시간: '15:00',
      원생명: '이서연',
      치료사: '이수진',
      프로그램: '특수체육',
      출결: '보강',
      비고: '지난주 결석분 보강 완료 · 심리운동 협동 놀이',
    },
    {
      날짜: '2026-12-18',
      시간: '16:00',
      원생명: '박지후',
      치료사: '이수진',
      프로그램: '특수체육',
      출결: '출석',
      비고: '장애인 스포츠 바우처 2회차 진행 (월말 잔액 소진)',
    },
    {
      날짜: '2026-12-18',
      시간: '14:30',
      원생명: '강시우',
      치료사: '최우성',
      프로그램: '감각운동',
      출결: '출석',
      비고: '울산점 운동재활 · 사다리 협응 스텝 완주',
    },
    {
      날짜: '2026-12-18',
      시간: '16:30',
      원생명: '조예린',
      치료사: '한지은',
      프로그램: '언어재활',
      출결: '출석',
      비고: '영유아 발달지원 · 2어절 자발화 증가',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 13 },
    { wch: 8 },
    { wch: 10 },
    { wch: 10 },
    { wch: 14 },
    { wch: 10 },
    { wch: 42 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '출석부_업로드양식');
  XLSX.writeFile(wb, `더이룸_출석부_샘플_${CENTER_META.billingMonthKey}.xlsx`);
}

export function downloadPayrollExcelForAccountant(
  payrolls: TherapistPayrollSummary[]
) {
  const rows = payrolls.map((p) => ({
    지점: BRANCHES[p.therapist.branchId].shortName,
    성명: p.therapist.name,
    직책: p.therapist.title,
    고용구분: p.therapist.employmentType,
    국가공인자격: p.therapist.qualification,
    정산시수: p.countedSessions,
    보강포함: p.makeupSessions,
    기본급: p.baseSalary,
    회당단가: p.therapist.ratePerSession,
    시수수당: p.sessionPay,
    초과인센티브: p.extraBonusPay,
    고정수당: p.fixedAllowance,
    세전총급여: p.grossPay,
    공제예상액_참고: p.estimatedTax,
    실수령예상액: p.netPay,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 10 },
    { wch: 30 },
    { wch: 10 },
    { wch: 10 },
    { wch: 13 },
    { wch: 11 },
    { wch: 13 },
    { wch: 13 },
    { wch: 12 },
    { wch: 14 },
    { wch: 15 },
    { wch: 14 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '세무사전달용_급여대장');
  XLSX.writeFile(
    wb,
    `더이룸_급여대장_세무사용_${CENTER_META.billingMonthKey}.xlsx`
  );
}

export function downloadVoucherBillingExcel(billings: StudentBillingSummary[]) {
  const rows = billings.map((b) => ({
    지점: BRANCHES[b.student.branchId].shortName,
    원생명: b.student.name,
    연령: b.student.ageLabel,
    보호자: b.student.guardianName,
    연락처: b.student.guardianPhone,
    주프로그램: b.student.primaryProgram,
    적용바우처: b.voucher.name,
    정산횟수: b.billableSessions,
    회당수강료: b.student.sessionFee,
    총발생수강료: b.totalTuition,
    바우처지원적용: b.voucherCovered,
    바우처잔여한도: b.voucherRemaining,
    학부모자부담청구: b.parentCopay,
    수납상태: b.student.paymentStatus,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 10 },
    { wch: 15 },
    { wch: 14 },
    { wch: 28 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 15 },
    { wch: 15 },
    { wch: 16 },
    { wch: 14 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '바우처_수강료정산');
  XLSX.writeFile(
    wb,
    `더이룸_바우처수강료정산_${CENTER_META.billingMonthKey}.xlsx`
  );
}

export function buildAttendanceRecordsFromParsed(
  parsed: ParsedAttendanceRow[],
  source: '엑셀업로드' | 'AI파싱'
): AttendanceRecord[] {
  return parsed
    .filter((p) => p.valid && p.matchedStudentId && p.matchedTherapistId)
    .map((p, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      date: p.date,
      time: p.time,
      branchId: p.matchedBranchId,
      studentId: p.matchedStudentId!,
      therapistId: p.matchedTherapistId!,
      program: p.program,
      status: p.status,
      note: p.note || '엑셀 일괄 등록',
      source,
    }));
}
