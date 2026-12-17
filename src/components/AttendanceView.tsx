import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatus,
  BranchFilter,
  ProgramType,
  Student,
  Therapist,
} from '../types/erp';
import { BRANCHES, PROGRAM_LIST, PROGRAM_META } from '../data/mockData';
import {
  buildAttendanceRecordsFromParsed,
  downloadSampleAttendanceExcel,
  ParsedAttendanceRow,
  parseExcelFile,
  parsePastedTableText,
} from '../utils/excel';

interface AttendanceViewProps {
  branchFilter: BranchFilter;
  records: AttendanceRecord[];
  students: Student[];
  therapists: Therapist[];
  onUpdateStatus: (id: string, status: AttendanceStatus) => void;
  onAddRecords: (newRecords: AttendanceRecord[]) => void;
  onDeleteRecord: (id: string) => void;
  onNotify: (msg: string) => void;
}

const DEMO_PASTE_TEXT = `날짜\t시간\t원생명\t치료사\t프로그램\t출결\t비고
2026-12-18\t14:00\t김민준\t김도현\t감각운동\t출석\t밸런스패드 코어 안정화 20분
2026-12-18\t15:00\t이서연\t이수진\t특수체육\t보강\t지난주 결석 보강 완료 · 심리운동
2026-12-18\t16:00\t박지후\t이수진\t특수체육\t출석\t스포츠바우처 2회차 진행 (월말 잔액 소진)
2026-12-18\t14:30\t강시우\t최우성\t감각운동\t출석\t울산점 운동재활 협응 스텝 완주
2026-12-18\t16:30\t조예린\t한지은\t언어재활\t출석\t2어절 자발화 증가`;

const STATUS_OPTIONS: AttendanceStatus[] = ['출석', '보강', '결석', '당일취소'];

const STATUS_BADGE: Record<AttendanceStatus, string> = {
  출석: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  보강: 'bg-blue-100 text-blue-800 border-blue-200',
  결석: 'bg-slate-100 text-slate-600 border-slate-200',
  당일취소: 'bg-rose-100 text-rose-700 border-rose-200',
};

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  branchFilter,
  records,
  students,
  therapists,
  onUpdateStatus,
  onAddRecords,
  onDeleteRecord,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'ledger' | 'excel'>('ledger');
  const [searchQuery, setSearchQuery] = useState('');
  const [therapistFilter, setTherapistFilter] = useState<string>('all');
  const [programFilter, setProgramFilter] = useState<string>('all');

  // 빠른 수업 추가 폼
  const [newStudentId, setNewStudentId] = useState(students[0]?.id ?? '');
  const [newTherapistId, setNewTherapistId] = useState(therapists[0]?.id ?? '');
  const [newProgram, setNewProgram] = useState<ProgramType>('감각운동');
  const [newDate, setNewDate] = useState('2026-12-17');
  const [newTime, setNewTime] = useState('15:00');
  const [newStatus, setNewStatus] = useState<AttendanceStatus>('출석');
  const [newNote, setNewNote] = useState('');

  // 엑셀 업로드 / 붙여넣기 상태
  const [pasteText, setPasteText] = useState('');
  const [parsedRows, setParsedRows] = useState<ParsedAttendanceRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visibleTherapists = useMemo(
    () =>
      branchFilter === 'all'
        ? therapists
        : therapists.filter((t) => t.branchId === branchFilter),
    [therapists, branchFilter]
  );

  const visibleStudents = useMemo(
    () =>
      branchFilter === 'all'
        ? students
        : students.filter((s) => s.branchId === branchFilter),
    [students, branchFilter]
  );

  const filteredRecords = useMemo(() => {
    return [...records]
      .filter((r) => branchFilter === 'all' || r.branchId === branchFilter)
      .filter(
        (r) => therapistFilter === 'all' || r.therapistId === therapistFilter
      )
      .filter((r) => programFilter === 'all' || r.program === programFilter)
      .filter((r) => {
        if (!searchQuery.trim()) return true;
        const stu = students.find((s) => s.id === r.studentId)?.name ?? '';
        const th = therapists.find((t) => t.id === r.therapistId)?.name ?? '';
        return (
          stu.includes(searchQuery) ||
          th.includes(searchQuery) ||
          r.note.includes(searchQuery) ||
          r.program.includes(searchQuery)
        );
      })
      .sort((a, b) =>
        `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
      );
  }, [
    records,
    branchFilter,
    therapistFilter,
    programFilter,
    searchQuery,
    students,
    therapists,
  ]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === newStudentId);
    const th = therapists.find((t) => t.id === newTherapistId);
    if (!stu || !th) return;

    const record: AttendanceRecord = {
      id: `web-${Date.now()}`,
      date: newDate,
      time: newTime,
      branchId: stu.branchId,
      studentId: stu.id,
      therapistId: th.id,
      program: newProgram,
      status: newStatus,
      note: newNote.trim() || `${newProgram} 수업 완료`,
      source: '웹입력',
    };
    onAddRecords([record]);
    setNewNote('');
    onNotify(
      `${stu.name} 원생 출석이 등록되어 급여·바우처 정산에 즉시 반영되었습니다.`
    );
  };

  const handleFileSelected = async (file: File) => {
    try {
      const parsed = await parseExcelFile(file, students, therapists);
      setParsedRows(parsed);
      onNotify(
        `엑셀 파일(${file.name})에서 ${parsed.length}건의 출석 기록을 읽어왔습니다.`
      );
    } catch {
      onNotify('엑셀 파일 파싱 중 오류가 발생했습니다. 샘플 양식을 확인해 주세요.');
    }
  };

  const handleParsePaste = (text: string) => {
    setPasteText(text);
    if (!text.trim()) {
      setParsedRows([]);
      return;
    }
    const parsed = parsePastedTableText(text, students, therapists);
    setParsedRows(parsed);
  };

  const handleCommitParsed = () => {
    const validRecords = buildAttendanceRecordsFromParsed(
      parsedRows,
      '엑셀업로드'
    );
    if (validRecords.length === 0) {
      onNotify('반영할 수 있는 유효한 출석 데이터가 없습니다.');
      return;
    }
    onAddRecords(validRecords);
    setParsedRows([]);
    setPasteText('');
    setSubTab('ledger');
    onNotify(
      `✅ ${validRecords.length}건이 출석부에 일괄 반영되었습니다! 급여·수당과 바우처 수강료가 자동 재계산되었습니다.`
    );
  };

  return (
    <div className="space-y-5">
      {/* 상단 탭 전환 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            출석부 관리 & 엑셀 자동 정산
          </h2>
          <p className="text-sm text-slate-500">
            웹에서 1클릭 출석 체크하거나, 선생님들이 쓰던 엑셀 파일을 그대로 올려 자동 정산하세요.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setSubTab('ledger')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'ledger'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            간편 웹 출석부 ({filteredRecords.length})
          </button>
          <button
            onClick={() => setSubTab('excel')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'excel'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            엑셀 업로드 · 붙여넣기
          </button>
        </div>
      </div>

      {subTab === 'excel' ? (
        <div className="space-y-5">
          {/* 원장님/실장님용 안내 카드 */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-600 p-2 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-emerald-950">
                    기존 엑셀 수기 작업 그대로! 파일 업로드 또는 Ctrl+C / Ctrl+V 한 번으로 끝
                  </div>
                  <div className="mt-0.5 text-xs text-emerald-800">
                    선생님이 제출한 엑셀(.xlsx/.csv)을 끌어다 놓거나 표를 복사해 붙여넣으면 원생·치료사·바우처를 자동 매칭해 수당과 수강료를 즉시 계산합니다.
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  onClick={() => {
                    downloadSampleAttendanceExcel();
                    onNotify('샘플 출석부 엑셀(.xlsx)을 다운로드했습니다.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  샘플 엑셀(.xlsx) 받기
                </button>
                <button
                  onClick={() => {
                    handleParsePaste(DEMO_PASTE_TEXT);
                    onNotify('시연용 5건의 엑셀 붙여넣기 데이터를 불러왔습니다!');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                  시연용 데이터 자동 채우기
                </button>
              </div>
            </div>
          </div>

          {/* 2컬럼: 파일 드래그&드롭 + 엑셀 복붙 영역 */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* 파일 드래그&드롭 */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelected(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                  e.target.value = '';
                }}
              />
              <div className="mb-3 rounded-2xl bg-emerald-50 p-4 text-emerald-600">
                <Upload className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                선생님 출석부 엑셀(.xlsx / .csv) 파일을 끌어다 놓거나 클릭
              </p>
              <p className="mt-1 text-xs text-slate-500">
                열 이름 예시: 날짜 · 시간 · 원생명 · 치료사 · 프로그램 · 출결 · 비고
              </p>
            </div>

            {/* 복사-붙여넣기 영역 */}
            <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-bold text-slate-900">
                  엑셀에서 영역 복사 후 그대로 붙여넣기 (Ctrl+V)
                </label>
                {pasteText && (
                  <button
                    onClick={() => {
                      setPasteText('');
                      setParsedRows([]);
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    지우기
                  </button>
                )}
              </div>
              <textarea
                value={pasteText}
                onChange={(e) => handleParsePaste(e.target.value)}
                rows={7}
                placeholder={`엑셀 셀을 그대로 복사해서 붙여넣으세요.\n예) 2026-12-18\t14:00\t김민준\t김도현\t감각운동\t출석\t밸런스패드 훈련`}
                className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 파싱 미리보기 테이블 */}
          {parsedRows.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    자동 매칭 미리보기 (총 {parsedRows.length}건 중 유효{' '}
                    <span className="text-emerald-600">
                      {parsedRows.filter((r) => r.valid).length}건
                    </span>
                    )
                  </h3>
                  <p className="text-xs text-slate-500">
                    반영 버튼을 누르면 출석부 등록과 동시에 치료사 시수·급여 및 바우처 청구액이 자동 계산됩니다.
                  </p>
                </div>
                <button
                  onClick={handleCommitParsed}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  유효 {parsedRows.filter((r) => r.valid).length}건 정산에 일괄 반영
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="px-3 py-2.5">검증</th>
                      <th className="px-3 py-2.5">날짜/시간</th>
                      <th className="px-3 py-2.5">지점</th>
                      <th className="px-3 py-2.5">원생명</th>
                      <th className="px-3 py-2.5">치료사</th>
                      <th className="px-3 py-2.5">프로그램</th>
                      <th className="px-3 py-2.5">출결</th>
                      <th className="px-3 py-2.5">비고</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr
                        key={row.rowNum}
                        className={row.valid ? 'bg-white' : 'bg-rose-50/50'}
                      >
                        <td className="px-3 py-2.5">
                          {row.valid ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> 정상
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">
                              <AlertCircle className="h-3 w-3" /> {row.error}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-700">
                          {row.date} {row.time}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {row.branchName}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">
                          {row.studentName}
                        </td>
                        <td className="px-3 py-2.5 text-slate-700">
                          {row.therapistName}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-md px-2 py-0.5 font-medium ${PROGRAM_META[row.program].badgeClass}`}
                          >
                            {row.program}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 font-semibold ${STATUS_BADGE[row.status]}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-500">{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* 빠른 수업 등록 바 */}
          <form
            onSubmit={handleQuickAdd}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-700">
              <Plus className="h-4 w-4" />
              신규 출석 5초 등록 (등록 즉시 급여·바우처 실시간 반영)
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <select
                value={newStudentId}
                onChange={(e) => {
                  const sId = e.target.value;
                  setNewStudentId(sId);
                  const found = students.find((s) => s.id === sId);
                  if (found) {
                    setNewProgram(found.primaryProgram);
                    const sameBranchT = therapists.find(
                      (t) =>
                        t.branchId === found.branchId &&
                        t.specialties.includes(found.primaryProgram)
                    );
                    if (sameBranchT) setNewTherapistId(sameBranchT.id);
                  }
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium focus:border-emerald-500 focus:outline-none"
              >
                {visibleStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({BRANCHES[s.branchId].shortName})
                  </option>
                ))}
              </select>
              <select
                value={newTherapistId}
                onChange={(e) => setNewTherapistId(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium focus:border-emerald-500 focus:outline-none"
              >
                {visibleTherapists.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}T ({BRANCHES[t.branchId].shortName})
                  </option>
                ))}
              </select>
              <select
                value={newProgram}
                onChange={(e) => setNewProgram(e.target.value as ProgramType)}
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium focus:border-emerald-500 focus:outline-none"
              >
                {PROGRAM_LIST.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={newStatus}
                onChange={(e) =>
                  setNewStatus(e.target.value as AttendanceStatus)
                }
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium focus:border-emerald-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="수업 메모 (선택)"
                className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" /> 출석 등록
              </button>
            </div>
          </form>

          {/* 필터 바 */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="원생명, 치료사, 수업 메모 검색..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <select
              value={therapistFilter}
              onChange={(e) => setTherapistFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">전체 치료사</option>
              {visibleTherapists.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({BRANCHES[t.branchId].shortName})
                </option>
              ))}
            </select>
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">전체 프로그램</option>
              {PROGRAM_LIST.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* 출석부 테이블 */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th className="px-4 py-3">수업일시</th>
                    <th className="px-4 py-3">지점</th>
                    <th className="px-4 py-3">원생</th>
                    <th className="px-4 py-3">담당 치료사</th>
                    <th className="px-4 py-3">영역</th>
                    <th className="px-4 py-3">출결 상태 (클릭 변경)</th>
                    <th className="px-4 py-3">수업 메모</th>
                    <th className="px-4 py-3 text-center">출처</th>
                    <th className="px-3 py-3 text-center">삭제</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((rec) => {
                    const stu = students.find((s) => s.id === rec.studentId);
                    const th = therapists.find((t) => t.id === rec.therapistId);
                    const pMeta = PROGRAM_META[rec.program];
                    return (
                      <tr
                        key={rec.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">
                          <div>{rec.date}</div>
                          <div className="text-slate-400">{rec.time}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                          {BRANCHES[rec.branchId].shortName}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="font-bold text-slate-900">
                            {stu?.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {stu?.ageLabel}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">
                          {th?.name}T
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${pMeta.badgeClass}`}
                          >
                            {rec.program}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex gap-1">
                            {STATUS_OPTIONS.map((st) => (
                              <button
                                key={st}
                                onClick={() => {
                                  onUpdateStatus(rec.id, st);
                                  onNotify(
                                    `${stu?.name} 출결을 '${st}'(으)로 변경했습니다. 정산액이 자동 반영됩니다.`
                                  );
                                }}
                                className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                                  rec.status === st
                                    ? STATUS_BADGE[st]
                                    : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-600">
                          {rec.note}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              rec.source === '엑셀업로드'
                                ? 'bg-emerald-50 text-emerald-700'
                                : rec.source === 'AI파싱'
                                  ? 'bg-violet-50 text-violet-700'
                                  : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {rec.source}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={() => onDeleteRecord(rec.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="삭제"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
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
