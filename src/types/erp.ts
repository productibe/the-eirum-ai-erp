export type BranchId = 'busan' | 'ulsan';
export type BranchFilter = 'all' | BranchId;

export type ProgramType =
  | '특수체육'
  | '감각운동'
  | '인지학습'
  | '언어재활'
  | '미술심리상담';

export type AttendanceStatus = '출석' | '보강' | '결석' | '당일취소';

export type PaymentStatus = '수납완료' | '바우처결제대기' | '자부담미납';

export type EmploymentType = '정규직' | '프리랜서';

export type AppView =
  | 'dashboard'
  | 'attendance'
  | 'payroll'
  | 'voucher'
  | 'ai';

export type UserRoleMode = 'admin' | 'therapist' | 'parent';

export interface BranchInfo {
  id: BranchId;
  name: string;
  shortName: string;
  address: string;
  phone: string;
  manager: string;
}

export interface VoucherRule {
  id: string;
  name: string;
  category: string;
  region: '공통' | '부산' | '울산';
  monthlySupport: number; // 정부/교육청 월 지원금 한도
  standardCopay: number; // 표준 본인부담금 참고치
  expiresMonthly: boolean; // 월말 미소진 시 소멸 여부
  description: string;
}

export interface Therapist {
  id: string;
  name: string;
  branchId: BranchId;
  title: string;
  qualification: string;
  specialties: ProgramType[];
  employmentType: EmploymentType;
  baseSalary: number; // 기본급
  ratePerSession: number; // 회당 시수 수당
  bonusThreshold: number; // 인센티브 기준 시수 (초과 시 추가 수당)
  bonusPerExtraSession: number; // 초과 회당 추가 수당
  fixedAllowance: number; // 식대/직책/교통비 등 고정 수당
  phone: string;
}

export interface Student {
  id: string;
  name: string;
  ageLabel: string;
  branchId: BranchId;
  guardianName: string;
  guardianPhone: string;
  voucherId: string;
  primaryProgram: ProgramType;
  sessionFee: number; // 1회당 수강료
  monthlyPlannedSessions: number;
  paymentStatus: PaymentStatus;
  memo: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  branchId: BranchId;
  studentId: string;
  therapistId: string;
  program: ProgramType;
  status: AttendanceStatus;
  note: string;
  source: '웹입력' | '엑셀업로드' | 'AI파싱';
}

export interface TherapistPayrollSummary {
  therapist: Therapist;
  countedSessions: number;
  absentSessions: number;
  makeupSessions: number;
  baseSalary: number;
  sessionPay: number;
  extraBonusSessions: number;
  extraBonusPay: number;
  fixedAllowance: number;
  grossPay: number;
  estimatedTax: number; // 4대보험(약 9.4%) 또는 프리랜서 3.3% 참고치
  netPay: number;
  programBreakdown: Record<ProgramType, number>;
  records: AttendanceRecord[];
}

export interface StudentBillingSummary {
  student: Student;
  voucher: VoucherRule;
  billableSessions: number;
  absentSessions: number;
  totalTuition: number; // 총 발생 수강료
  voucherCovered: number; // 바우처 실제 적용액
  voucherRemaining: number; // 바우처 잔여 한도
  parentCopay: number; // 학부모 실제 자부담 청구액
  isExpiringWarning: boolean; // 월말 미소진 주의
  records: AttendanceRecord[];
}
