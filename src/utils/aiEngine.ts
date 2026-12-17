import {
  AttendanceStatus,
  BranchFilter,
  ProgramType,
  Student,
  StudentBillingSummary,
  Therapist,
  TherapistPayrollSummary,
} from '../types/erp';
import { BRANCHES, CENTER_META } from '../data/mockData';
import { formatKRW } from './calculations';
import { ParsedAttendanceRow } from './excel';

export type ReportTone = 'warm' | 'clinical' | 'concise';

export function generateParentReport(params: {
  student: Student;
  therapist: Therapist;
  program: ProgramType;
  sessionDate: string;
  rawMemo: string;
  tone: ReportTone;
}): string {
  const { student, therapist, program, sessionDate, rawMemo, tone } = params;
  const branch = BRANCHES[student.branchId];
  const memoClean = rawMemo.trim() || '균형감각 및 협응 훈련을 집중적으로 진행했습니다.';

  const clinicalFocusMap: Record<ProgramType, { goal: string; homeTip: string }> = {
    특수체육: {
      goal: '대근육 협응력·기초체력 향상 및 심리운동 기반 자기조절 능력 강화',
      homeTip: '가정에서도 하루 5~10분 공 주고받기나 쿠션 위 균형 잡기 놀이로 긍정적 성취 경험을 이어가 주세요.',
    },
    감각운동: {
      goal: '물리·운동재활 기반 체간 안정화, 고유수용성·전정감각 통합 및 자세 조절',
      homeTip: '일상에서 발바닥 전체로 지지하며 한 발 서기(5~10초)와 부드러운 체간 스트레칭을 놀이처럼 반복해 주시면 좋습니다.',
    },
    인지학습: {
      goal: '시지각 변별·작업기억 확장 및 과제 지속력 향상',
      homeTip: '짧은 과제(5~10분)를 끝냈을 때 즉각적으로 구체적인 칭찬을 해 주시면 학습 동기가 크게 높아집니다.',
    },
    언어재활: {
      goal: '자발적 의사소통 확장, 문장 구조화 및 상호작용 반응성 강화',
      homeTip: '아이가 단어로 표현했을 때 한두 어절을 자연스럽게 확장해 들려주시고(모델링) 기다려 주세요.',
    },
    미술심리상담: {
      goal: '안전한 매체 탐색을 통한 정서 표현 및 좌절 내성·자기효능감 증진',
      homeTip: '결과물의 완성도보다 아이가 표현한 색감과 과정의 감정을 먼저 읽어 주시면 정서 안정에 큰 도움이 됩니다.',
    },
  };

  const focus = clinicalFocusMap[program];

  if (tone === 'concise') {
    return `[${CENTER_META.brandName} · ${branch.shortName}]
${student.name} 아동 ${sessionDate} ${program} 수업 요약입니다.

■ 담당: ${therapist.name} ${therapist.title} (${therapist.qualification})
■ 오늘 활동: ${memoClean}
■ 중점 목표: ${focus.goal}
■ 가정 연계 팁: ${focus.homeTip}

문의: ${branch.phone}`;
  }

  if (tone === 'clinical') {
    return `[${CENTER_META.brandName} ${branch.shortName} · 전문 중재 리포트]

■ 아동명: ${student.name} (${student.ageLabel})
■ 중재 영역: ${program} | 일시: ${sessionDate}
■ 담당 치료사: ${therapist.name} (${therapist.qualification})

1. 금일 중재 목표
- ${focus.goal}

2. 관찰 및 수행 평가
- 현장 관찰 기록: ${memoClean}
- 과제 지시에 대한 반응성과 동작/표현의 안정성이 점진적으로 개선되고 있으며, 다음 회기에는 난이도를 소폭 상향하여 일반화를 유도할 예정입니다.

3. 가정 내 연계 가이드 (Home Program)
- ${focus.homeTip}

* 모든 교사·치료사는 국가 공인자격 소지자로 체계적인 평가에 기반해 중재합니다.
* 상담 및 일정 문의: ${branch.name} (${branch.phone})`;
  }

  // warm (default)
  return `안녕하세요, ${student.guardianName} 어머님(보호자님) 😊
${CENTER_META.brandName} ${branch.shortName} ${therapist.name} 선생님입니다.

오늘(${sessionDate}) ${student.name}이와 함께한 [${program}] 수업 소식 전해드립니다.

🌿 오늘 수업에서는요
${memoClean}

✨ 선생님이 본 ${student.name}이의 강점
오늘은 특히 '${focus.goal}'에 초점을 맞춰 진행했는데, ${student.name}이가 스스로 해내려는 의욕이 돋보였고 중간중간 작은 성공에도 밝게 웃으며 적극적으로 참여해 주었습니다.

🏡 집에서는 이렇게 도와주세요
${focus.homeTip}

다음 수업 때도 ${student.name}이의 컨디션에 맞춰 즐겁고 안전하게 지도하겠습니다. 궁금하신 점은 언제든 편하게 연락 주세요!
— ${branch.name} (${branch.phone})`;
}

export function parseUnstructuredMemoToAttendance(
  text: string,
  students: Student[],
  therapists: Therapist[]
): ParsedAttendanceRow[] {
  const lines = text
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  const results: ParsedAttendanceRow[] = [];

  lines.forEach((line, idx) => {
    // 날짜 추출 (예: 12/18, 12.18, 2026-12-18)
    let date = '2026-12-17';
    const fullDateMatch = line.match(/(202\d)[./-](\d{1,2})[./-](\d{1,2})/);
    const mdMatch = line.match(/(\d{1,2})[./월-](\d{1,2})/);
    if (fullDateMatch) {
      date = `${fullDateMatch[1]}-${fullDateMatch[2].padStart(2, '0')}-${fullDateMatch[3].padStart(2, '0')}`;
    } else if (mdMatch) {
      date = `2026-${mdMatch[1].padStart(2, '0')}-${mdMatch[2].padStart(2, '0')}`;
    }

    // 시간 추출
    const timeMatch = line.match(/(\d{1,2}:\d{2})|(\d{1,2})시/);
    let time = '15:00';
    if (timeMatch) {
      if (timeMatch[1]) {
        time = timeMatch[1].padStart(5, '0');
      } else if (timeMatch[2]) {
        const hour = Number(timeMatch[2]);
        const normalizedHour = hour >= 1 && hour <= 7 ? hour + 12 : hour;
        time = `${String(normalizedHour).padStart(2, '0')}:00`;
      }
    }

    // 원생 매칭
    const matchedStudent = students.find((s) => line.includes(s.name));
    // 치료사 매칭 (없으면 원생 지점+프로그램 기반 추론)
    let matchedTherapist = therapists.find((t) => line.includes(t.name));

    // 프로그램 추론
    let program: ProgramType = matchedStudent?.primaryProgram ?? '특수체육';
    if (line.includes('특수') || line.includes('체육') || line.includes('심리운동'))
      program = '특수체육';
    else if (
      line.includes('감각') ||
      line.includes('물리') ||
      line.includes('운동재활')
    )
      program = '감각운동';
    else if (line.includes('인지') || line.includes('학습')) program = '인지학습';
    else if (line.includes('언어')) program = '언어재활';
    else if (line.includes('미술') || line.includes('심리상담'))
      program = '미술심리상담';

    if (!matchedTherapist && matchedStudent) {
      matchedTherapist =
        therapists.find(
          (t) =>
            t.branchId === matchedStudent.branchId &&
            t.specialties.includes(program)
        ) ?? therapists.find((t) => t.branchId === matchedStudent.branchId);
    }

    // 상태 추론
    let status: AttendanceStatus = '출석';
    if (line.includes('보강')) status = '보강';
    else if (line.includes('당일') || line.includes('취소')) status = '당일취소';
    else if (line.includes('결석') || line.includes('못옴') || line.includes('빠짐'))
      status = '결석';

    const branchId =
      matchedStudent?.branchId ?? matchedTherapist?.branchId ?? 'busan';

    const errors: string[] = [];
    if (!matchedStudent) errors.push('원생명 미인식');
    if (!matchedTherapist) errors.push('담당 치료사 미인식');

    results.push({
      rowNum: idx + 1,
      date,
      time,
      branchName: BRANCHES[branchId].shortName,
      studentName: matchedStudent?.name ?? '(미확인)',
      therapistName: matchedTherapist?.name ?? '(미확인)',
      program,
      status,
      note: line,
      matchedStudentId: matchedStudent?.id,
      matchedTherapistId: matchedTherapist?.id,
      matchedBranchId: branchId,
      valid: errors.length === 0,
      error: errors.length > 0 ? errors.join(', ') : undefined,
    });
  });

  return results;
}

export function answerExecutiveQuery(params: {
  question: string;
  branchFilter: BranchFilter;
  payrolls: TherapistPayrollSummary[];
  billings: StudentBillingSummary[];
  metrics: {
    totalRevenue: number;
    totalVoucherRevenue: number;
    totalCopayRevenue: number;
    totalPayroll: number;
    totalBillableSessions: number;
    attendanceRate: number;
    expiringVouchers: StudentBillingSummary[];
    unpaidStudents: StudentBillingSummary[];
  };
}): string {
  const { question, branchFilter, payrolls, billings, metrics } = params;
  const q = question.toLowerCase();
  const scopeLabel =
    branchFilter === 'all'
      ? '전체 지점(부산 해운대본점 + 울산 남구점)'
      : BRANCHES[branchFilter].name;

  // 1) 특정 치료사 질문 체크
  const mentionedTherapist = payrolls.find((p) => q.includes(p.therapist.name));
  if (mentionedTherapist) {
    const p = mentionedTherapist;
    return `📊 [${p.therapist.name} ${p.therapist.title}] ${CENTER_META.billingMonth} 실시간 정산 현황

• 소속: ${BRANCHES[p.therapist.branchId].name} (${p.therapist.employmentType})
• 인정 시수: 총 ${p.countedSessions}회 (보강 ${p.makeupSessions}회 포함, 사전결석 ${p.absentSessions}회 제외)
• 기본급: ${formatKRW(p.baseSalary)}
• 시수 수당: ${formatKRW(p.sessionPay)} (${p.countedSessions}회 × ${formatKRW(p.therapist.ratePerSession)})
• 초과 인센티브: ${formatKRW(p.extraBonusPay)}${p.extraBonusSessions > 0 ? ` (${p.extraBonusSessions}회 초과)` : ' (기준 시수 미만)'}
• 고정 수당: ${formatKRW(p.fixedAllowance)}
────────────────────
• 세전 총 급여: ${formatKRW(p.grossPay)}
• 공제 후 예상 실수령: ${formatKRW(p.netPay)}

👉 [급여·수당 정산] 탭에서 상세 명세서 인쇄 및 세무사용 엑셀 다운로드가 가능합니다.`;
  }

  // 2) 특정 원생 질문 체크
  const mentionedStudent = billings.find((b) => q.includes(b.student.name));
  if (mentionedStudent) {
    const b = mentionedStudent;
    return `👧 [${b.student.name} 원생] ${CENTER_META.billingMonth} 바우처·수강료 현황

• 지점 / 영역: ${BRANCHES[b.student.branchId].shortName} / ${b.student.primaryProgram}
• 적용 바우처: ${b.voucher.name} (월 한도 ${formatKRW(b.voucher.monthlySupport)})
• 정산 횟수: ${b.billableSessions}회 (회당 ${formatKRW(b.student.sessionFee)})
• 총 수강료: ${formatKRW(b.totalTuition)}
  └ 정부·교육청 바우처 적용: ${formatKRW(b.voucherCovered)}
  └ 학부모 자부담 청구액: ${formatKRW(b.parentCopay)}
  └ 바우처 잔여 한도: ${formatKRW(b.voucherRemaining)}
• 현재 수납 상태: ${b.student.paymentStatus}`;
  }

  // 3) 바우처 소멸 / 잔액 질문
  if (q.includes('소멸') || q.includes('잔액') || q.includes('바우처')) {
    const voucherRatio =
      metrics.totalRevenue > 0
        ? Math.round((metrics.totalVoucherRevenue / metrics.totalRevenue) * 100)
        : 0;
    const warningList =
      metrics.expiringVouchers.length > 0
        ? metrics.expiringVouchers
            .map(
              (b) =>
                `• ${b.student.name} (${BRANCHES[b.student.branchId].shortName}) — ${b.voucher.name}: 잔여 ${formatKRW(b.voucherRemaining)} (권장 보강 ${Math.ceil(b.voucherRemaining / b.student.sessionFee)}회)`
            )
            .join('\n')
        : '• 현재 월말 소멸 주의 원생이 없습니다.';

    return `🎫 [${scopeLabel}] 바우처 집계 및 월말 소멸 점검

• 전체 매출 중 바우처 비중: ${voucherRatio}% (${formatKRW(metrics.totalVoucherRevenue)} / 총 ${formatKRW(metrics.totalRevenue)})
• 월말 미소진 주의 원생 (${metrics.expiringVouchers.length}명):
${warningList}

💡 팁: 장애인 스포츠 강좌 이용권·발달재활 바우처는 월말 미사용 시 자동 소멸되므로, 위 학부모님께 보강 일정을 먼저 안내하시면 매출 누수와 학부모 민원을 동시에 예방할 수 있습니다.`;
  }

  // 4) 미납 / 수납 질문
  if (q.includes('미납') || q.includes('수납') || q.includes('청구')) {
    const unpaidTotal = metrics.unpaidStudents.reduce(
      (s, b) => s + b.parentCopay,
      0
    );
    const lines =
      metrics.unpaidStudents.length > 0
        ? metrics.unpaidStudents
            .map(
              (b) =>
                `• ${b.student.name} (${BRANCHES[b.student.branchId].shortName}, ${b.student.guardianName} ${b.student.guardianPhone}) — 자부담 ${formatKRW(b.parentCopay)}`
            )
            .join('\n')
        : '• 현재 자부담 미납 원생이 없습니다!';

    return `💳 [${scopeLabel}] 자부담 미납 현황

• 미납 대상: ${metrics.unpaidStudents.length}명 (합계 ${formatKRW(unpaidTotal)})
${lines}

👉 [바우처·수강료 정산] 탭에서 원생별 카카오톡 청구서 문구를 바로 복사해 발송할 수 있습니다.`;
  }

  // 5) 급여 / 인건비 / 시수 질문
  if (q.includes('급여') || q.includes('수당') || q.includes('월급') || q.includes('인건비')) {
    const topTherapists = [...payrolls]
      .sort((a, b) => b.countedSessions - a.countedSessions)
      .map(
        (p) =>
          `• ${p.therapist.name} (${BRANCHES[p.therapist.branchId].shortName}/${p.therapist.employmentType}): ${p.countedSessions}회 → 세전 ${formatKRW(p.grossPay)}`
      )
      .join('\n');

    return `💼 [${scopeLabel}] ${CENTER_META.billingMonth} 치료사 급여·수당 정산 요약

• 총 정산 인원: ${payrolls.length}명 | 합계 시수: ${metrics.totalBillableSessions}회
• 세전 급여 총액: ${formatKRW(metrics.totalPayroll)}
${topTherapists}

👉 4대보험 신고는 기존처럼 세무사에 맡기시면 되며, [급여·수당 정산]에서 '세무사용 급여대장 엑셀'을 원클릭 다운로드해 전달하세요.`;
  }

  // 6) 기본: 전체 매출·경영 요약
  const voucherPct =
    metrics.totalRevenue > 0
      ? Math.round((metrics.totalVoucherRevenue / metrics.totalRevenue) * 100)
      : 0;
  return `📈 [${scopeLabel}] ${CENTER_META.billingMonth} AI 실시간 경영 브리핑

• 누적 매출: ${formatKRW(metrics.totalRevenue)} (총 ${metrics.totalBillableSessions}회 진행 · 출석률 ${metrics.attendanceRate}%)
  ├ 정부·교육청 바우처: ${formatKRW(metrics.totalVoucherRevenue)} (${voucherPct}%)
  └ 학부모 자부담·일반: ${formatKRW(metrics.totalCopayRevenue)} (${100 - voucherPct}%)
• 치료사 급여·수당 예정액: ${formatKRW(metrics.totalPayroll)}
• 주요 체크포인트:
  1) 월말 바우처 소멸 주의 원생: ${metrics.expiringVouchers.length}명
  2) 자부담 미납 원생: ${metrics.unpaidStudents.length}명

원하시는 치료사 이름(예: "김도현 급여 알려줘")이나 "바우처 소멸 주의", "미납자 정리"처럼 편하게 물어보세요!`;
}
