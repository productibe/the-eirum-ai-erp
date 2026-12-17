import React, { useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  AttendanceRecord,
  BranchFilter,
  ProgramType,
  Student,
  StudentBillingSummary,
  Therapist,
  TherapistPayrollSummary,
} from '../types/erp';
import { BRANCHES, PROGRAM_LIST, PROGRAM_META } from '../data/mockData';
import {
  answerExecutiveQuery,
  generateParentReport,
  parseUnstructuredMemoToAttendance,
  ReportTone,
} from '../utils/aiEngine';
import {
  buildAttendanceRecordsFromParsed,
  ParsedAttendanceRow,
} from '../utils/excel';

interface AiAssistantViewProps {
  branchFilter: BranchFilter;
  students: Student[];
  therapists: Therapist[];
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
  onAddRecords: (records: AttendanceRecord[]) => void;
  onNotify: (msg: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const SAMPLE_UNSTRUCTURED_MEMO = `12/18 2시 김민준 감각운동 김도현 출석 - 짐볼 코어 15분, 한발서기 안정됨
12/18 3시 이서연 특수체육 이수진 보강 (지난주 결석 보강 완료)
12/18 4시 박지후 특수체육 이수진 출석 스포츠바우처 소진
12/18 5시 강시우 감각운동 최우성 출석 울산점 밸런스 훈련 양호`;

const QUICK_QUESTIONS = [
  '이번 달 매출이랑 바우처 비중 브리핑해줘',
  '김도현 치료사 시수랑 예상 급여 알려줘',
  '월말 바우처 소멸 주의 원생 정리해줘',
  '자부담 미납자 누구야?',
  '치료사 전체 급여 요약해줘',
];

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  branchFilter,
  students,
  therapists,
  payrolls,
  billings,
  metrics,
  onAddRecords,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'report' | 'memo' | 'chat'>(
    'report'
  );

  // 1) 학부모 AI 리포트 상태
  const [selectedStudentId, setSelectedStudentId] = useState(
    students[0]?.id ?? ''
  );
  const [selectedTherapistId, setSelectedTherapistId] = useState(
    therapists[0]?.id ?? ''
  );
  const [selectedProgram, setSelectedProgram] =
    useState<ProgramType>('감각운동');
  const [rawMemo, setRawMemo] = useState(
    '짐볼 코어 균형 15분, 보수볼 위 양손 공 잡기 성공률 80%, 사다리 스텝 협응 좋아짐. 지시 수행 매우 양호.'
  );
  const [tone, setTone] = useState<ReportTone>('warm');
  const [generatedReport, setGeneratedReport] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);

  // 2) 수기·카톡 출석 메모 AI 파싱 상태
  const [memoInput, setMemoInput] = useState('');
  const [memoParsed, setMemoParsed] = useState<ParsedAttendanceRow[]>([]);

  // 3) AI 경영 브리핑 챗봇 상태
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      role: 'assistant',
      text: '안녕하세요, 원장님! The이룸 AI 경영 도우미입니다.\n현재 센터의 실시간 출석부·급여·바우처 데이터와 연동되어 있습니다. 아래 추천 질문을 누르거나 궁금한 내용을 바로 물어보세요.',
    },
  ]);

  const handleGenerateReport = () => {
    const stu = students.find((s) => s.id === selectedStudentId) ?? students[0];
    const th =
      therapists.find((t) => t.id === selectedTherapistId) ?? therapists[0];
    const report = generateParentReport({
      student: stu,
      therapist: th,
      program: selectedProgram,
      sessionDate: '2026-12-17',
      rawMemo,
      tone,
    });
    setGeneratedReport(report);
    setCopiedReport(false);
    onNotify(`${stu.name} 학부모 발송용 AI 발달 리포트를 생성했습니다.`);
  };

  const handleParseMemo = (text: string) => {
    setMemoInput(text);
    const parsed = parseUnstructuredMemoToAttendance(
      text,
      students,
      therapists
    );
    setMemoParsed(parsed);
  };

  const handleCommitMemo = () => {
    const valid = buildAttendanceRecordsFromParsed(memoParsed, 'AI파싱');
    if (valid.length === 0) {
      onNotify('반영할 수 있는 유효한 출석 내역이 없습니다.');
      return;
    }
    onAddRecords(valid);
    setMemoInput('');
    setMemoParsed([]);
    onNotify(
      `✨ AI가 파싱한 ${valid.length}건이 출석부·급여·바우처 정산에 자동 반영되었습니다!`
    );
  };

  const handleSendChat = (questionText?: string) => {
    const q = (questionText ?? chatInput).trim();
    if (!q) return;
    const answer = answerExecutiveQuery({
      question: q,
      branchFilter,
      payrolls,
      billings,
      metrics,
    });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: q },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: answer },
    ]);
    setChatInput('');
  };

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            AI 센터 도우미
          </h2>
          <p className="text-sm text-slate-500">
            치료사의 짧은 메모를 전문 학부모 리포트로 바꾸고, 수기·카톡 출석 기록을 자동 정산 데이터로 변환합니다.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setActiveTab('report')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'report'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            학부모 리포트 생성
          </button>
          <button
            onClick={() => setActiveTab('memo')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'memo'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            수기·카톡 출석 파싱
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === 'chat'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            AI 경영 질의
          </button>
        </div>
      </div>

      {/* 탭 1: AI 학부모 발달 리포트 */}
      {activeTab === 'report' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-emerald-600" />
              치료사 간단 메모 입력
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  원생 선택
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    const s = students.find((x) => x.id === e.target.value);
                    if (s) setSelectedProgram(s.primaryProgram);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({BRANCHES[s.branchId].shortName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  담당 치료사
                </label>
                <select
                  value={selectedTherapistId}
                  onChange={(e) => setSelectedTherapistId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {therapists.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.title})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                중재 영역
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PROGRAM_LIST.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedProgram(p)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      selectedProgram === p
                        ? PROGRAM_META[p].badgeClass + ' ring-2 ring-emerald-500/30'
                        : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                수업 현장 키워드 / 메모 (대충 적어도 OK)
              </label>
              <textarea
                rows={4}
                value={rawMemo}
                onChange={(e) => setRawMemo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none"
                placeholder="예: 짐볼 균형 15분, 사다리 스텝 협응 좋아짐..."
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                리포트 톤앤매너
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['warm', '따뜻한 알림장'],
                    ['clinical', '전문·의학적'],
                    ['concise', '핵심 요약'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTone(val)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      tone === val
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerateReport}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Wand2 className="h-4 w-4" />
              AI 학부모 발달 리포트 생성하기
            </button>
          </div>

          {/* 생성 결과 미리보기 (카카오톡 말풍선 느낌) */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900">
                학부모 발송용 카카오톡 리포트 미리보기
              </div>
              {generatedReport && (
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedReport);
                    setCopiedReport(true);
                    onNotify('리포트 문구를 클립보드에 복사했습니다.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copiedReport ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> 복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> 문구 복사
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center rounded-2xl bg-[#BACEE0] p-5">
              {generatedReport ? (
                <div className="rounded-2xl bg-white p-5 text-sm leading-relaxed text-slate-800 shadow-sm whitespace-pre-wrap">
                  {generatedReport}
                </div>
              ) : (
                <div className="rounded-2xl bg-white/80 p-8 text-center text-sm text-slate-500 backdrop-blur-sm">
                  <Sparkles className="mx-auto mb-2 h-6 w-6 text-emerald-600" />
                  좌측에서 짧은 현장 메모를 입력하고{' '}
                  <strong>[AI 학부모 발달 리포트 생성하기]</strong>를 눌러보세요.
                  <br />
                  <span className="mt-1 block text-xs text-slate-400">
                    물리·운동재활·특수체육·심리운동 전문성을 살린 학부모 피드백이 1초 만에 완성됩니다.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 탭 2: 수기·카톡 출석 메모 AI 파싱 */}
      {activeTab === 'memo' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-violet-950">
                  수기 메모 · 카카오톡 단톡방 출석 보고 → 1초 만에 ERP 자동 정산
                </h3>
                <p className="mt-0.5 text-xs text-violet-800">
                  컴퓨터 입력을 어려워하는 실장님·선생님이 카톡으로 보낸 출석 문자를 그대로 붙여넣으면 AI가 날짜·원생·치료사·출결 상태를 자동 추출합니다.
                </p>
              </div>
              <button
                onClick={() => handleParseMemo(SAMPLE_UNSTRUCTURED_MEMO)}
                className="shrink-0 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-700"
              >
                카톡 출석 보고 예시 넣기
              </button>
            </div>
            <textarea
              rows={5}
              value={memoInput}
              onChange={(e) => handleParseMemo(e.target.value)}
              placeholder="예) 12/18 2시 김민준 감각운동 김도현 출석 짐볼 밸런스 좋음"
              className="mt-3 w-full rounded-xl border border-violet-200 bg-white p-3.5 text-sm focus:border-violet-500 focus:outline-none"
            />
          </div>

          {memoParsed.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">
                  AI 자동 인식 결과 ({memoParsed.filter((r) => r.valid).length} /{' '}
                  {memoParsed.length}건 정산 가능)
                </div>
                <button
                  onClick={handleCommitMemo}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  출석부·급여·바우처에 일괄 반영
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-3 py-2">인식</th>
                      <th className="px-3 py-2">날짜/시간</th>
                      <th className="px-3 py-2">원생</th>
                      <th className="px-3 py-2">치료사</th>
                      <th className="px-3 py-2">영역</th>
                      <th className="px-3 py-2">출결</th>
                      <th className="px-3 py-2">원문</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memoParsed.map((r) => (
                      <tr key={r.rowNum}>
                        <td className="px-3 py-2">
                          {r.valid ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                              인식완료
                            </span>
                          ) : (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                              {r.error}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {r.date} {r.time}
                        </td>
                        <td className="px-3 py-2 font-bold">{r.studentName}</td>
                        <td className="px-3 py-2">{r.therapistName}T</td>
                        <td className="px-3 py-2">{r.program}</td>
                        <td className="px-3 py-2 font-semibold">{r.status}</td>
                        <td className="px-3 py-2 text-slate-500">{r.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 탭 3: AI 경영 브리핑 챗봇 */}
      {activeTab === 'chat' && (
        <div className="flex h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSendChat(q)}
                  className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <Bot className="h-3.5 w-3.5" /> The이룸 AI 어시스턴트
                    </div>
                  )}
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="flex gap-2 border-t border-slate-200 p-3"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="예) 김도현 치료사 이번 달 시수랑 급여 알려줘"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              <Send className="h-4 w-4" /> 질문
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
