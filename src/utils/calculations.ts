import {
  AttendanceRecord,
  AttendanceStatus,
  BranchFilter,
  ProgramType,
  Student,
  StudentBillingSummary,
  Therapist,
  TherapistPayrollSummary,
  VoucherRule,
} from '../types/erp';
import { PROGRAM_LIST, VOUCHER_RULES } from '../data/mockData';

export function isBillableStatus(status: AttendanceStatus): boolean {
  // 출석, 보강, 당일취소는 시수/수강료 산정 대상 (사전 결석은 보강 대상이라 미차감)
  return status === '출석' || status === '보강' || status === '당일취소';
}

export function getVoucherRule(voucherId: string): VoucherRule {
  return (
    VOUCHER_RULES.find((v) => v.id === voucherId) ??
    VOUCHER_RULES[VOUCHER_RULES.length - 1]
  );
}

export function formatKRW(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function calculateTherapistPayrolls(
  therapists: Therapist[],
  records: AttendanceRecord[],
  branchFilter: BranchFilter
): TherapistPayrollSummary[] {
  const filteredTherapists =
    branchFilter === 'all'
      ? therapists
      : therapists.filter((t) => t.branchId === branchFilter);

  return filteredTherapists.map((therapist) => {
    const tRecords = records.filter((r) => r.therapistId === therapist.id);
    const countedRecords = tRecords.filter((r) => isBillableStatus(r.status));
    const absentSessions = tRecords.filter((r) => r.status === '결석').length;
    const makeupSessions = tRecords.filter((r) => r.status === '보강').length;
    const countedSessions = countedRecords.length;

    const sessionPay = countedSessions * therapist.ratePerSession;
    const extraBonusSessions = Math.max(
      0,
      countedSessions - therapist.bonusThreshold
    );
    const extraBonusPay = extraBonusSessions * therapist.bonusPerExtraSession;

    const grossPay =
      therapist.baseSalary +
      sessionPay +
      extraBonusPay +
      therapist.fixedAllowance;

    // 4대보험(근로자 부담 약 9.4% 참고치) / 프리랜서(3.3% 사업소득 원천징수)
    // 실제 신고는 세무사에서 처리하므로 참고 예상치로 제공
    const taxRate = therapist.employmentType === '정규직' ? 0.094 : 0.033;
    const estimatedTax = Math.round(grossPay * taxRate);
    const netPay = grossPay - estimatedTax;

    const programBreakdown: Record<ProgramType, number> = {
      특수체육: 0,
      감각운동: 0,
      인지학습: 0,
      언어재활: 0,
      미술심리상담: 0,
    };

    countedRecords.forEach((r) => {
      programBreakdown[r.program] = (programBreakdown[r.program] || 0) + 1;
    });

    return {
      therapist,
      countedSessions,
      absentSessions,
      makeupSessions,
      baseSalary: therapist.baseSalary,
      sessionPay,
      extraBonusSessions,
      extraBonusPay,
      fixedAllowance: therapist.fixedAllowance,
      grossPay,
      estimatedTax,
      netPay,
      programBreakdown,
      records: tRecords,
    };
  });
}

export function calculateStudentBillings(
  students: Student[],
  records: AttendanceRecord[],
  branchFilter: BranchFilter
): StudentBillingSummary[] {
  const filteredStudents =
    branchFilter === 'all'
      ? students
      : students.filter((s) => s.branchId === branchFilter);

  return filteredStudents.map((student) => {
    const voucher = getVoucherRule(student.voucherId);
    const sRecords = records.filter((r) => r.studentId === student.id);
    const billableSessions = sRecords.filter((r) =>
      isBillableStatus(r.status)
    ).length;
    const absentSessions = sRecords.filter((r) => r.status === '결석').length;

    const totalTuition = billableSessions * student.sessionFee;
    const voucherCovered = Math.min(totalTuition, voucher.monthlySupport);
    const voucherRemaining = Math.max(
      0,
      voucher.monthlySupport - voucherCovered
    );
    const parentCopay = Math.max(0, totalTuition - voucherCovered);

    // 바우처 월말 자동소멸 대상이며 잔액이 1회 수업료 이상 남아있을 때 경고
    const isExpiringWarning =
      voucher.expiresMonthly &&
      voucher.monthlySupport > 0 &&
      voucherRemaining >= Math.min(50000, student.sessionFee);

    return {
      student,
      voucher,
      billableSessions,
      absentSessions,
      totalTuition,
      voucherCovered,
      voucherRemaining,
      parentCopay,
      isExpiringWarning,
      records: sRecords,
    };
  });
}

export function calculateDashboardMetrics(
  payrolls: TherapistPayrollSummary[],
  billings: StudentBillingSummary[],
  records: AttendanceRecord[],
  branchFilter: BranchFilter
) {
  const filteredRecords =
    branchFilter === 'all'
      ? records
      : records.filter((r) => r.branchId === branchFilter);

  const totalRevenue = billings.reduce((sum, b) => sum + b.totalTuition, 0);
  const totalVoucherRevenue = billings.reduce(
    (sum, b) => sum + b.voucherCovered,
    0
  );
  const totalCopayRevenue = billings.reduce((sum, b) => sum + b.parentCopay, 0);
  const totalPayroll = payrolls.reduce((sum, p) => sum + p.grossPay, 0);
  const totalBillableSessions = filteredRecords.filter((r) =>
    isBillableStatus(r.status)
  ).length;
  const totalAbsentSessions = filteredRecords.filter(
    (r) => r.status === '결석'
  ).length;
  const attendanceRate =
    filteredRecords.length > 0
      ? Math.round((totalBillableSessions / filteredRecords.length) * 100)
      : 0;

  const expiringVouchers = billings.filter((b) => b.isExpiringWarning);
  const unpaidStudents = billings.filter(
    (b) => b.student.paymentStatus === '자부담미납' && b.parentCopay > 0
  );

  const byProgram = PROGRAM_LIST.map((program) => {
    const pRecords = filteredRecords.filter(
      (r) => r.program === program && isBillableStatus(r.status)
    );
    const revenue = pRecords.reduce((sum, r) => {
      const stu = billings.find((b) => b.student.id === r.studentId);
      return sum + (stu?.student.sessionFee ?? 55000);
    }, 0);
    return {
      program,
      sessions: pRecords.length,
      revenue,
    };
  });

  return {
    totalRevenue,
    totalVoucherRevenue,
    totalCopayRevenue,
    totalPayroll,
    estimatedMargin: totalRevenue - totalPayroll,
    totalBillableSessions,
    totalAbsentSessions,
    attendanceRate,
    expiringVouchers,
    unpaidStudents,
    byProgram,
  };
}
