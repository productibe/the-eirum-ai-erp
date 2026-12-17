import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Smartphone,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  AttendanceRecord,
  Student,
  StudentBillingSummary,
  TherapistPayrollSummary,
  UserRoleMode,
} from '../types/erp';
import { BRANCHES, CENTER_META, PROGRAM_META } from '../data/mockData';
import { formatKRW } from '../utils/calculations';
import { generateParentReport } from '../utils/aiEngine';

interface RolePreviewModalProps {
  roleMode: Exclude<UserRoleMode, 'admin'>;
  payrolls: TherapistPayrollSummary[];
  billings: StudentBillingSummary[];
  students: Student[];
  onQuickCheckIn: (record: AttendanceRecord) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const RolePreviewModal: React.FC<RolePreviewModalProps> = ({
  roleMode,
  payrolls,
  billings,
  students,
  onQuickCheckIn,
  onClose,
  onNotify,
}) => {
  const [selectedTherapistId, setSelectedTherapistId] = useState(
    payrolls[0]?.therapist.id ?? ''
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    billings[0]?.student.id ?? ''
  );
  const [quickNote, setQuickNote] = useState(
    '밸런스패드 코어 균형 15분 완료, 지시 수행 우수'
  );

  const currentPayroll =
    payrolls.find((p) => p.therapist.id === selectedTherapistId) ?? payrolls[0];
  const currentBilling =
    billings.find((b) => b.student.id === selectedStudentId) ?? billings[0];

  const assignedStudents = currentPayroll
    ? students.filter((s) => s.branchId === currentPayroll.therapist.branchId)
    : [];

  const handleTherapistTapCheckIn = (student: Student) => {
    if (!currentPayroll) return;
    const rec: AttendanceRecord = {
      id: `mob-${Date.now()}`,
      date: '2026-12-17',
      time: '17:00',
      branchId: student.branchId,
      studentId: student.id,
      therapistId: currentPayroll.therapist.id,
      program: student.primaryProgram,
      status: '출석',
      note: quickNote.trim() || '모바일 간편 출석 체크 완료',
      source: '웹입력',
    };
    onQuickCheckIn(rec);
    onNotify(
      `📱 ${currentPayroll.therapist.name}T가 ${student.name} 출석을 체크했습니다! 내 예상 급여와 원장님 대시보드에 즉시 반영됩니다.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col gap-6 rounded-3xl bg-slate-100 p-6 shadow-2xl lg:flex-row">
        {/* 좌측 설명 패널 */}
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                <Smartphone className="h-3.5 w-3.5" />
                {roleMode === 'therapist'
                  ? '치료사 모바일 앱 시연'
                  : '학부모 모바일 알림 시연'}
              </span>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 lg:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-3 text-xl font-bold text-slate-900">
              {roleMode === 'therapist'
                ? '선생님이 폰으로 출석 1번 누르면, 엑셀 취합 과정이 사라집니다'
                : '학부모님은 바우처 잔액과 AI 발달 리포트를 카톡·웹으로 바로 확인'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {roleMode === 'therapist'
                ? '선생님들이 별도 엑셀 파일을 만들어 제출할 필요 없이, 수업 직후 스마트폰에서 원생 출석 버튼만 누르면 본인 누적 시수와 예상 수당이 실시간으로 올라가고 원장님·실장님 정산표에도 즉시 반영됩니다.'
                : '바우처 잔여 한도와 이번 달 예상 자부담, 그리고 치료사 선생님이 남긴 메모를 바탕으로 AI가 정리한 전문 발달 리포트를 학부모 전용 링크로 받아볼 수 있습니다.'}
            </p>

            {/* 대상 선택 */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
              {roleMode === 'therapist' ? (
                <div className="space-y-3">
                  <label className="block text-xs font-bold text-slate-600">
                    시연할 치료사 계정 선택
                  </label>
                  <select
                    value={selectedTherapistId}
                    onChange={(e) => setSelectedTherapistId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                  >
                    {payrolls.map((p) => (
                      <option key={p.therapist.id} value={p.therapist.id}>
                        {p.therapist.name} ({BRANCHES[p.therapist.branchId].shortName} ·{' '}
                        {p.therapist.title})
                      </option>
                    ))}
                  </select>
                  <label className="block text-xs font-bold text-slate-600">
                    출석 시 함께 기록할 수업 메모
                  </label>
                  <input
                    type="text"
                    value={quickNote}
                    onChange={(e) => setQuickNote(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-600">
                    시연할 학부모(원생) 선택
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                  >
                    {billings.map((b) => (
                      <option key={b.student.id} value={b.student.id}>
                        {b.student.name} 보호자 ({b.student.guardianName} ·{' '}
                        {BRANCHES[b.student.branchId].shortName})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="mt-4 hidden w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 lg:block"
          >
            원장/실장 ERP 화면으로 돌아가기
          </button>
        </div>

        {/* 우측 스마트폰 목업 */}
        <div className="mx-auto flex h-[600px] w-[330px] shrink-0 flex-col overflow-hidden rounded-[36px] border-[8px] border-slate-900 bg-slate-50 shadow-xl">
          <div className="flex items-center justify-between bg-emerald-600 px-4 py-3 text-white">
            <div>
              <div className="text-[10px] font-medium text-emerald-100">
                {CENTER_META.brandName}
              </div>
              <div className="text-sm font-bold">
                {roleMode === 'therapist'
                  ? `${currentPayroll?.therapist.name} 치료사님`
                  : `${currentBilling?.student.name} 학부모님`}
              </div>
            </div>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
              {CENTER_META.billingMonth}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {roleMode === 'therapist' && currentPayroll ? (
              <>
                {/* 내 실시간 예상 수당 카드 */}
                <div className="rounded-2xl bg-slate-900 p-4 text-white">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="flex items-center gap-1">
                      <Wallet className="h-3.5 w-3.5 text-emerald-400" /> 내
                      예상 급여 (세전)
                    </span>
                    <span className="font-bold text-emerald-400">
                      {currentPayroll.countedSessions}회 진행
                    </span>
                  </div>
                  <div className="mt-1.5 text-2xl font-bold">
                    {formatKRW(currentPayroll.grossPay)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    기본급 {formatKRW(currentPayroll.baseSalary)} + 시수수당{' '}
                    {formatKRW(currentPayroll.sessionPay)}
                  </div>
                </div>

                {/* 원터치 출석 체크 리스트 */}
                <div>
                  <div className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-700">
                    <CalendarCheck className="h-3.5 w-3.5 text-emerald-600" />
                    오늘 담당 원생 원터치 출석 체크
                  </div>
                  <div className="space-y-2">
                    {assignedStudents.map((stu) => (
                      <div
                        key={stu.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {stu.name}{' '}
                            <span className="text-[11px] font-normal text-slate-400">
                              {stu.ageLabel}
                            </span>
                          </div>
                          <span
                            className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${PROGRAM_META[stu.primaryProgram].badgeClass}`}
                          >
                            {stu.primaryProgram}
                          </span>
                        </div>
                        <button
                          onClick={() => handleTherapistTapCheckIn(stu)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white active:scale-95"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> 출석 +1
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : currentBilling ? (
              <>
                {/* 학부모 바우처 현황 카드 */}
                <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
                  <div className="text-xs font-bold text-emerald-700">
                    {currentBilling.voucher.name}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-xs text-slate-500">
                      이번 달 자부담 예상액
                    </span>
                    <span className="text-xl font-bold text-slate-900">
                      {formatKRW(currentBilling.parentCopay)}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                    <div>
                      <div className="text-slate-400">출석 횟수</div>
                      <div className="font-bold text-slate-800">
                        {currentBilling.billableSessions}회 완료
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">바우처 잔여</div>
                      <div className="font-bold text-emerald-700">
                        {formatKRW(currentBilling.voucherRemaining)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI 발달 리포트 카드 */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    최근 수업 AI 발달 리포트
                  </div>
                  <div className="text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {generateParentReport({
                      student: currentBilling.student,
                      therapist:
                        payrolls.find(
                          (p) =>
                            p.therapist.branchId ===
                            currentBilling.student.branchId
                        )?.therapist ?? payrolls[0].therapist,
                      program: currentBilling.student.primaryProgram,
                      sessionDate:
                        currentBilling.records[0]?.date ?? '2026-12-17',
                      rawMemo:
                        currentBilling.records[0]?.note ??
                        currentBilling.student.memo,
                      tone: 'concise',
                    })}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
