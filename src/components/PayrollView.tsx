import React, { useState } from 'react';
import {
  Award,
  Download,
  Edit3,
  FileText,
  Printer,
  Save,
  X,
} from 'lucide-react';
import {
  Student,
  Therapist,
  TherapistPayrollSummary,
} from '../types/erp';
import { BRANCHES, CENTER_META, PROGRAM_META } from '../data/mockData';
import { formatKRW } from '../utils/calculations';
import { downloadPayrollExcelForAccountant } from '../utils/excel';

interface PayrollViewProps {
  payrolls: TherapistPayrollSummary[];
  students: Student[];
  onUpdateTherapist: (updated: Therapist) => void;
  onNotify: (msg: string) => void;
}

export const PayrollView: React.FC<PayrollViewProps> = ({
  payrolls,
  students,
  onUpdateTherapist,
  onNotify,
}) => {
  const [selectedSlip, setSelectedSlip] =
    useState<TherapistPayrollSummary | null>(null);
  const [editingTherapist, setEditingTherapist] = useState<Therapist | null>(
    null
  );

  const totalGross = payrolls.reduce((s, p) => s + p.grossPay, 0);
  const totalBase = payrolls.reduce((s, p) => s + p.baseSalary, 0);
  const totalSessionPay = payrolls.reduce((s, p) => s + p.sessionPay, 0);
  const totalSessions = payrolls.reduce((s, p) => s + p.countedSessions, 0);

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTherapist) return;
    onUpdateTherapist(editingTherapist);
    setEditingTherapist(null);
    onNotify(
      `${editingTherapist.name} 치료사의 급여·수당 단가가 업데이트되어 자동 재계산되었습니다.`
    );
  };

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            치료사 급여 · 수당 자동 정산
          </h2>
          <p className="text-sm text-slate-500">
            출석부 시수를 기반으로 기본급 + 회당 수당 + 초과 인센티브를 자동 산출합니다. 4대보험 신고는 세무사용 엑셀로 바로 넘기세요.
          </p>
        </div>
        <button
          onClick={() => {
            downloadPayrollExcelForAccountant(payrolls);
            onNotify(
              '세무사 전달용 급여대장(.xlsx)을 다운로드했습니다.'
            );
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          세무사 전달용 급여대장 (.xlsx)
        </button>
      </div>

      {/* 상단 요약 스트립 */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            총 정산 시수 ({payrolls.length}명)
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {totalSessions}회
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">기본급 합계</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatKRW(totalBase)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            시수 수당 합계
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600">
            {formatKRW(totalSessionPay)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800">
            세전 총 지급 예정액
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-900">
            {formatKRW(totalGross)}
          </div>
        </div>
      </div>

      {/* 급여 정산 테이블 */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-4 py-3.5">치료사 / 자격</th>
                <th className="px-4 py-3.5">구분</th>
                <th className="px-4 py-3.5 text-right">정산 시수</th>
                <th className="px-4 py-3.5 text-right">기본급</th>
                <th className="px-4 py-3.5 text-right">시수 수당</th>
                <th className="px-4 py-3.5 text-right">고정/초과수당</th>
                <th className="px-4 py-3.5 text-right">세전 총 급여</th>
                <th className="px-4 py-3.5 text-right">실수령(참고)</th>
                <th className="px-4 py-3.5 text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrolls.map((p) => (
                <tr key={p.therapist.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {p.therapist.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                        {BRANCHES[p.therapist.branchId].shortName}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <Award className="h-3 w-3 text-emerald-500" />
                      {p.therapist.qualification}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.therapist.employmentType === '정규직'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.therapist.employmentType}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="font-bold text-slate-900">
                      {p.countedSessions}회
                    </div>
                    <div className="text-[11px] text-slate-400">
                      단가 {formatKRW(p.therapist.ratePerSession)}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-slate-700">
                    {formatKRW(p.baseSalary)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-emerald-700">
                    {formatKRW(p.sessionPay)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-slate-600">
                    <div>{formatKRW(p.fixedAllowance + p.extraBonusPay)}</div>
                    {p.extraBonusSessions > 0 && (
                      <div className="text-[11px] text-emerald-600">
                        초과 {p.extraBonusSessions}회 보너스
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-base font-bold text-slate-900">
                    {formatKRW(p.grossPay)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">
                      {formatKRW(p.netPay)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {p.therapist.employmentType === '정규직'
                        ? '4대보험 약 9.4%'
                        : '사업소득 3.3%'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-center">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => setEditingTherapist({ ...p.therapist })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> 단가수정
                      </button>
                      <button
                        onClick={() => setSelectedSlip(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <FileText className="h-3.5 w-3.5" /> 명세서
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 단가 수정 모달 */}
      {editingTherapist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveRule}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTherapist.name} 급여 · 수당 규칙 수정
              </h3>
              <button
                type="button"
                onClick={() => setEditingTherapist(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3.5 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  고용 형태
                </label>
                <select
                  value={editingTherapist.employmentType}
                  onChange={(e) =>
                    setEditingTherapist({
                      ...editingTherapist,
                      employmentType: e.target.value as '정규직' | '프리랜서',
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="정규직">정규직 (4대보험)</option>
                  <option value="프리랜서">프리랜서 (3.3%)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  월 기본급 (원)
                </label>
                <input
                  type="number"
                  step={50000}
                  value={editingTherapist.baseSalary}
                  onChange={(e) =>
                    setEditingTherapist({
                      ...editingTherapist,
                      baseSalary: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  회당 시수 수당 단가 (원)
                </label>
                <input
                  type="number"
                  step={1000}
                  value={editingTherapist.ratePerSession}
                  onChange={(e) =>
                    setEditingTherapist({
                      ...editingTherapist,
                      ratePerSession: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    인센티브 기준 시수 (회)
                  </label>
                  <input
                    type="number"
                    value={editingTherapist.bonusThreshold}
                    onChange={(e) =>
                      setEditingTherapist({
                        ...editingTherapist,
                        bonusThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    초과 회당 보너스 (원)
                  </label>
                  <input
                    type="number"
                    step={1000}
                    value={editingTherapist.bonusPerExtraSession}
                    onChange={(e) =>
                      setEditingTherapist({
                        ...editingTherapist,
                        bonusPerExtraSession: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  고정 수당 (식대·직책수당 등, 원)
                </label>
                <input
                  type="number"
                  step={10000}
                  value={editingTherapist.fixedAllowance}
                  onChange={(e) =>
                    setEditingTherapist({
                      ...editingTherapist,
                      fixedAllowance: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTherapist(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <Save className="h-4 w-4" /> 저장 및 재계산
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 상세 급여명세서 모달 */}
      {selectedSlip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-emerald-600">
                  {CENTER_META.brandName} ·{' '}
                  {BRANCHES[selectedSlip.therapist.branchId].name}
                </div>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {CENTER_META.billingMonth} 급여·수당 명세서
                </h3>
                <p className="text-xs text-slate-500">
                  성명: {selectedSlip.therapist.name} ({selectedSlip.therapist.title}) ·{' '}
                  {selectedSlip.therapist.employmentType}
                </p>
              </div>
              <div className="flex gap-2 no-print">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" /> 인쇄
                </button>
                <button
                  onClick={() => setSelectedSlip(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">월 기본급</span>
                <span className="font-semibold">
                  {formatKRW(selectedSlip.baseSalary)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  시수 수당 ({selectedSlip.countedSessions}회)
                </span>
                <span className="font-semibold text-emerald-700">
                  {formatKRW(selectedSlip.sessionPay)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">고정 수당</span>
                <span className="font-semibold">
                  {formatKRW(selectedSlip.fixedAllowance)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">초과 시수 인센티브</span>
                <span className="font-semibold">
                  {formatKRW(selectedSlip.extraBonusPay)}
                </span>
              </div>
              <div className="col-span-2 mt-1 flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold">
                <span>세전 지급 총액</span>
                <span className="text-emerald-700">
                  {formatKRW(selectedSlip.grossPay)}
                </span>
              </div>
              <div className="col-span-2 flex justify-between text-xs text-slate-500">
                <span>
                  공제 예상액 (세무사 최종 산정 기준) / 예상 실수령
                </span>
                <span>
                  -{formatKRW(selectedSlip.estimatedTax)} →{' '}
                  <strong className="text-slate-900">
                    {formatKRW(selectedSlip.netPay)}
                  </strong>
                </span>
              </div>
            </div>

            <h4 className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">
              상세 출석 시수 내역 ({selectedSlip.records.length}건)
            </h4>
            <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">일자</th>
                    <th className="px-3 py-2">원생</th>
                    <th className="px-3 py-2">영역</th>
                    <th className="px-3 py-2">상태</th>
                    <th className="px-3 py-2">메모</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedSlip.records.map((r) => {
                    const stu = students.find((s) => s.id === r.studentId);
                    return (
                      <tr key={r.id}>
                        <td className="px-3 py-2 text-slate-600">
                          {r.date} {r.time}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-900">
                          {stu?.name}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${PROGRAM_META[r.program].badgeClass}`}
                          >
                            {r.program}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold">{r.status}</td>
                        <td className="px-3 py-2 text-slate-500">{r.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
