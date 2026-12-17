import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AppView,
  BranchFilter,
  StudentBillingSummary,
  TherapistPayrollSummary,
} from '../types/erp';
import { BRANCHES, CENTER_META, PROGRAM_META } from '../data/mockData';
import { formatKRW } from '../utils/calculations';
import { downloadPayrollExcelForAccountant } from '../utils/excel';

interface DashboardViewProps {
  branchFilter: BranchFilter;
  payrolls: TherapistPayrollSummary[];
  billings: StudentBillingSummary[];
  metrics: {
    totalRevenue: number;
    totalVoucherRevenue: number;
    totalCopayRevenue: number;
    totalPayroll: number;
    estimatedMargin: number;
    totalBillableSessions: number;
    totalAbsentSessions: number;
    attendanceRate: number;
    expiringVouchers: StudentBillingSummary[];
    unpaidStudents: StudentBillingSummary[];
    byProgram: Array<{
      program: keyof typeof PROGRAM_META;
      sessions: number;
      revenue: number;
    }>;
  };
  onNavigate: (view: AppView) => void;
  onNotify: (msg: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  branchFilter,
  payrolls,
  billings,
  metrics,
  onNavigate,
  onNotify,
}) => {
  const voucherPct =
    metrics.totalRevenue > 0
      ? Math.round((metrics.totalVoucherRevenue / metrics.totalRevenue) * 100)
      : 0;
  const maxProgramRev = Math.max(...metrics.byProgram.map((p) => p.revenue), 1);

  const busanRevenue = billings
    .filter((b) => b.student.branchId === 'busan')
    .reduce((s, b) => s + b.totalTuition, 0);
  const ulsanRevenue = billings
    .filter((b) => b.student.branchId === 'ulsan')
    .reduce((s, b) => s + b.totalTuition, 0);

  return (
    <div className="space-y-6">
      {/* 상단 히어로 배너 - 수기 → AI 자동화 체감 포인트 */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 p-6 text-white shadow-sm">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>
                {CENTER_META.billingMonth} 실시간 자동 정산 중 ·{' '}
                {branchFilter === 'all'
                  ? '부산 해운대본점 + 울산 남구점 통합'
                  : BRANCHES[branchFilter].name}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              출석부 한 번 입력하면, 치료사 수당·바우처·학부모 청구까지 자동 완료
            </h2>
            <p className="mt-1 text-sm text-emerald-50/90">
              기존 엑셀 출석부를 그대로 올려도 1초 만에 정산되며, 4대보험 신고용 급여대장도 세무사 양식으로 바로 내려받을 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              엑셀 출석부 바로 업로드
            </button>
            <button
              onClick={() => {
                downloadPayrollExcelForAccountant(payrolls);
                onNotify('세무사 전달용 급여대장(.xlsx)을 다운로드했습니다.');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <Wallet className="h-4 w-4" />
              세무사용 급여대장 받기
            </button>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      </div>

      {/* 핵심 KPI 카드 4개 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              이번 달 누적 매출
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatKRW(metrics.totalRevenue)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
              바우처 {voucherPct}%
            </span>
            <span>지원금 {formatKRW(metrics.totalVoucherRevenue)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              진행 시수 / 출석률
            </span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <CalendarCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {metrics.totalBillableSessions}회
            </span>
            <span className="text-sm font-semibold text-blue-600">
              출석률 {metrics.attendanceRate}%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            보강·당일취소 포함 · 사전 결석 {metrics.totalAbsentSessions}회 제외
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              치료사 급여·수당 예정
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {formatKRW(metrics.totalPayroll)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            대상 {payrolls.length}명 · 기본급 + 시수 수당 + 인센티브 자동 합산
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              바우처 소멸·미납 체크
            </span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-2xl font-bold tracking-tight text-rose-600">
              {metrics.expiringVouchers.length + metrics.unpaidStudents.length}건
            </span>
            <span className="text-xs font-medium text-slate-500">
              확인 필요
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            <span>소멸 주의 {metrics.expiringVouchers.length}명</span>
            <span>·</span>
            <span>자부담 미납 {metrics.unpaidStudents.length}명</span>
          </div>
        </div>
      </div>

      {/* 본문 2열 영역 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 좌측: 영역별 매출·시수 현황 + 지점 요약 */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  5대 전문 영역별 시수 및 매출 현황
                </h3>
                <p className="text-xs text-slate-500">
                  더이룸 공식 5개 치료 영역(물리·운동재활·특수체육·심리운동 포함) 실시간 집계
                </p>
              </div>
              <button
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                출석부 보기 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {metrics.byProgram.map((item) => {
                const meta = PROGRAM_META[item.program];
                const widthPct = Math.max(
                  6,
                  Math.round((item.revenue / maxProgramRev) * 100)
                );
                return (
                  <div key={item.program} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                        />
                        <span className="font-semibold text-slate-800">
                          {meta.label}
                        </span>
                        <span className="hidden text-xs text-slate-400 sm:inline">
                          {meta.shortDesc}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <span className="font-medium text-slate-500">
                          {item.sessions}회
                        </span>
                        <span className="w-24 text-right font-bold text-slate-900">
                          {formatKRW(item.revenue)}
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${item.revenue > 0 ? widthPct : 0}%`,
                          backgroundColor: meta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 지점별 현황 카드 (전체 통합 뷰에서 특히 유용) */}
          {branchFilter === 'all' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(['busan', 'ulsan'] as const).map((bId) => {
                const branch = BRANCHES[bId];
                const rev = bId === 'busan' ? busanRevenue : ulsanRevenue;
                const stuCount = billings.filter(
                  (b) => b.student.branchId === bId
                ).length;
                const thCount = payrolls.filter(
                  (p) => p.therapist.branchId === bId
                ).length;
                return (
                  <div
                    key={bId}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-emerald-600" />
                        <span className="font-bold text-slate-900">
                          {branch.name}
                        </span>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {branch.phone}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {branch.address}
                    </p>
                    <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3">
                      <div>
                        <div className="text-xs text-slate-400">월 누적 매출</div>
                        <div className="text-lg font-bold text-slate-900">
                          {formatKRW(rev)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-500">
                        치료사 {thCount}명 · 원생 {stuCount}명
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 우측: 바우처 월말 소멸 주의 & 자부담 미납 실시간 알림 */}
        <div className="space-y-6 lg:col-span-5">
          {/* 바우처 소멸 경고 */}
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  바우처 월말 소멸 주의 (보강 추천)
                </h3>
              </div>
              <button
                onClick={() => onNavigate('voucher')}
                className="text-xs font-semibold text-amber-700 hover:underline"
              >
                전체 정산
              </button>
            </div>
            {metrics.expiringVouchers.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-white p-4 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                모든 바우처 원생이 한도를 안정적으로 소진 중입니다.
              </div>
            ) : (
              <div className="space-y-2.5">
                {metrics.expiringVouchers.slice(0, 4).map((b) => (
                  <div
                    key={b.student.id}
                    className="flex items-center justify-between rounded-xl border border-amber-100 bg-white px-3.5 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900">
                          {b.student.name}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          {BRANCHES[b.student.branchId].shortName}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {b.voucher.name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-amber-600">
                        잔여 {formatKRW(b.voucherRemaining)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        보강 {Math.ceil(b.voucherRemaining / b.student.sessionFee)}회 권장
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 자부담 미납 & AI 빠른 실행 */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-rose-500" />
                <h3 className="text-sm font-bold text-slate-900">
                  자부담 미납 현황
                </h3>
              </div>
              <button
                onClick={() => onNavigate('voucher')}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                청구서 발송
              </button>
            </div>
            {metrics.unpaidStudents.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                미납 내역이 없습니다.
              </div>
            ) : (
              <div className="space-y-2.5">
                {metrics.unpaidStudents.map((b) => (
                  <div
                    key={b.student.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {b.student.name}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({b.student.guardianName} · {b.student.guardianPhone})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.voucher.name}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-600">
                        {formatKRW(b.parentCopay)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => onNavigate('ai')}
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-left text-white transition hover:bg-slate-800"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-bold">
                    AI 센터 도우미 바로가기
                  </div>
                  <div className="text-[11px] text-slate-300">
                    학부모 발달 리포트 자동 작성 · 수기 메모 자동 파싱
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-emerald-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
