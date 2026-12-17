import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Download,
  MessageSquare,
  X,
} from 'lucide-react';
import { PaymentStatus, StudentBillingSummary } from '../types/erp';
import {
  BRANCHES,
  CENTER_META,
  PROGRAM_META,
  VOUCHER_RULES,
} from '../data/mockData';
import { formatKRW } from '../utils/calculations';
import { downloadVoucherBillingExcel } from '../utils/excel';

interface VoucherBillingViewProps {
  billings: StudentBillingSummary[];
  onChangePaymentStatus: (studentId: string, status: PaymentStatus) => void;
  onNotify: (msg: string) => void;
}

const PAYMENT_STATUS_STYLE: Record<PaymentStatus, string> = {
  수납완료: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  바우처결제대기: 'bg-amber-100 text-amber-800 border-amber-200',
  자부담미납: 'bg-rose-100 text-rose-700 border-rose-200',
};

export const VoucherBillingView: React.FC<VoucherBillingViewProps> = ({
  billings,
  onChangePaymentStatus,
  onNotify,
}) => {
  const [showVoucherGuide, setShowVoucherGuide] = useState(false);
  const [invoiceTarget, setInvoiceTarget] =
    useState<StudentBillingSummary | null>(null);
  const [copied, setCopied] = useState(false);

  const totalTuition = billings.reduce((s, b) => s + b.totalTuition, 0);
  const totalVoucher = billings.reduce((s, b) => s + b.voucherCovered, 0);
  const totalCopay = billings.reduce((s, b) => s + b.parentCopay, 0);

  const buildKakaoInvoice = (b: StudentBillingSummary) => {
    const branch = BRANCHES[b.student.branchId];
    return `[${CENTER_META.brandName} · ${branch.shortName}]
안녕하세요, ${b.student.guardianName} 보호자님 😊
${CENTER_META.billingMonth} ${b.student.name} 아동 수강료 및 바우처 정산 안내드립니다.

■ 수강 영역: ${b.student.primaryProgram}
■ 진행 횟수: ${b.billableSessions}회 (회당 ${formatKRW(b.student.sessionFee)})
■ 총 수강료: ${formatKRW(b.totalTuition)}
■ 바우처 지원 적용 (${b.voucher.name}): -${formatKRW(b.voucherCovered)}
${b.voucher.monthlySupport > 0 ? `■ 이번 달 바우처 잔여 한도: ${formatKRW(b.voucherRemaining)}${b.isExpiringWarning ? ' (※ 월말 미사용 시 소멸 예정 — 보강 추천)' : ''}\n` : ''}────────────────────
💳 학부모 최종 자부담 청구액: ${formatKRW(b.parentCopay)}

결제 및 보강 일정 문의는 ${branch.name}(${branch.phone})으로 편하게 연락 주세요!`;
  };

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            바우처 · 수강료 자동 정산
          </h2>
          <p className="text-sm text-slate-500">
            더이룸 부산·울산 지점의 실제 바우처 지원금 한도를 자동 차감하여 학부모 자부담과 월말 소멸 잔액을 계산합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowVoucherGuide(!showVoucherGuide)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen className="h-4 w-4 text-emerald-600" />
            부산·울산 지원금 기준표 {showVoucherGuide ? '접기' : '보기'}
          </button>
          <button
            onClick={() => {
              downloadVoucherBillingExcel(billings);
              onNotify('바우처·수강료 정산표(.xlsx)를 다운로드했습니다.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            정산표 엑셀 다운로드
          </button>
        </div>
      </div>

      {/* 부산/울산 지원금 기준표 (eirum.itpage.kr 실제 정보 반영) */}
      {showVoucherGuide && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-950">
              더이룸 공식 지원금(바우처) 적용 기준 — 부산 해운대본점 · 울산 남구점
            </h3>
            <span className="text-xs text-emerald-700">
              출처: eirum.itpage.kr 지원금 안내
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {VOUCHER_RULES.filter((v) => v.id !== 'none').map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-emerald-100 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {v.region} · {v.category}
                  </span>
                  <span className="font-bold text-emerald-700">
                    월 {formatKRW(v.monthlySupport)}
                  </span>
                </div>
                <div className="mt-1.5 font-bold text-slate-900">{v.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {v.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 요약 카드 3개 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            총 발생 수강료 ({billings.length}명)
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">
            {formatKRW(totalTuition)}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800">
            정부 · 교육청 바우처 청구액
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700">
            {formatKRW(totalVoucher)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">
            학부모 자부담 · 일반 청구액
          </div>
          <div className="mt-1.5 text-2xl font-bold text-blue-700">
            {formatKRW(totalCopay)}
          </div>
        </div>
      </div>

      {/* 원생별 정산 테이블 */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-4 py-3.5">원생 / 지점</th>
                <th className="px-4 py-3.5">적용 바우처 & 한도 소진율</th>
                <th className="px-4 py-3.5 text-right">정산 횟수</th>
                <th className="px-4 py-3.5 text-right">총 수강료</th>
                <th className="px-4 py-3.5 text-right">바우처 적용</th>
                <th className="px-4 py-3.5 text-right">학부모 자부담</th>
                <th className="px-4 py-3.5 text-center">수납 상태</th>
                <th className="px-4 py-3.5 text-center">청구서</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {billings.map((b) => {
                const usagePct =
                  b.voucher.monthlySupport > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (b.voucherCovered / b.voucher.monthlySupport) * 100
                        )
                      )
                    : 0;
                return (
                  <tr key={b.student.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">
                          {b.student.name}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          {BRANCHES[b.student.branchId].shortName}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${PROGRAM_META[b.student.primaryProgram].badgeClass}`}
                        >
                          {b.student.primaryProgram}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {b.student.guardianName}
                        </span>
                      </div>
                    </td>
                    <td className="min-w-[230px] px-4 py-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {b.voucher.name}
                        </span>
                        {b.voucher.monthlySupport > 0 && (
                          <span className="font-medium text-slate-500">
                            {usagePct}%
                          </span>
                        )}
                      </div>
                      {b.voucher.monthlySupport > 0 ? (
                        <div className="mt-1.5">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                b.isExpiringWarning
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">
                              한도 {formatKRW(b.voucher.monthlySupport)}
                            </span>
                            {b.isExpiringWarning ? (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                                <AlertTriangle className="h-3 w-3" />
                                잔여 {formatKRW(b.voucherRemaining)} 소멸주의
                              </span>
                            ) : (
                              <span className="text-emerald-600">
                                잔여 {formatKRW(b.voucherRemaining)}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] text-slate-400">
                          전액 일반 자비 수강
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="font-bold text-slate-900">
                        {b.billableSessions}회
                      </div>
                      <div className="text-[11px] text-slate-400">
                        @{formatKRW(b.student.sessionFee)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-800">
                      {formatKRW(b.totalTuition)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-emerald-700">
                      {b.voucherCovered > 0
                        ? `-${formatKRW(b.voucherCovered)}`
                        : '-'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right text-base font-bold text-slate-900">
                      {formatKRW(b.parentCopay)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <select
                        value={b.student.paymentStatus}
                        onChange={(e) => {
                          const next = e.target.value as PaymentStatus;
                          onChangePaymentStatus(b.student.id, next);
                          onNotify(
                            `${b.student.name} 수납 상태를 '${next}'(으)로 변경했습니다.`
                          );
                        }}
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none ${PAYMENT_STATUS_STYLE[b.student.paymentStatus]}`}
                      >
                        <option value="수납완료">수납완료</option>
                        <option value="바우처결제대기">바우처결제대기</option>
                        <option value="자부담미납">자부담미납</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <button
                        onClick={() => {
                          setInvoiceTarget(b);
                          setCopied(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-300"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> 카톡청구
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 학부모 카카오톡 청구서 미리보기 모달 */}
      {invoiceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  학부모 카카오톡 청구서 미리보기
                </h3>
                <p className="text-xs text-slate-500">
                  수신: {invoiceTarget.student.guardianName} (
                  {invoiceTarget.student.guardianPhone})
                </p>
              </div>
              <button
                onClick={() => setInvoiceTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#BACEE0] p-4">
              <div className="rounded-xl bg-white p-4 text-xs leading-relaxed text-slate-800 shadow-sm whitespace-pre-wrap">
                {buildKakaoInvoice(invoiceTarget)}
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(
                    buildKakaoInvoice(invoiceTarget)
                  );
                  setCopied(true);
                  onNotify('학부모 청구서 문구를 클립보드에 복사했습니다.');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" /> 복사 완료
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> 문구 복사하기
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
