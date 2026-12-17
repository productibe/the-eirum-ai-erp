import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppView,
  AttendanceRecord,
  AttendanceStatus,
  BranchFilter,
  PaymentStatus,
  Student,
  Therapist,
  UserRoleMode,
} from './types/erp';
import {
  BRANCHES,
  CENTER_META,
  INITIAL_ATTENDANCE,
  INITIAL_STUDENTS,
  INITIAL_THERAPISTS,
} from './data/mockData';
import {
  calculateDashboardMetrics,
  calculateStudentBillings,
  calculateTherapistPayrolls,
} from './utils/calculations';
import { BrandMark } from './components/BrandMark';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { PayrollView } from './components/PayrollView';
import { VoucherBillingView } from './components/VoucherBillingView';
import { AiAssistantView } from './components/AiAssistantView';
import { RolePreviewModal } from './components/RolePreviewModal';

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: '운영 대시보드',
    sub: '매출 · 바우처 · 알림',
    icon: LayoutDashboard,
  },
  {
    id: 'attendance',
    label: '출석부 · 엑셀 연동',
    sub: '웹 체크 & 엑셀 1초 정산',
    icon: CalendarCheck,
  },
  {
    id: 'payroll',
    label: '급여 · 수당 정산',
    sub: '시수 자동계산 · 세무사용',
    icon: Wallet,
  },
  {
    id: 'voucher',
    label: '바우처 · 수강료',
    sub: '부산·울산 지원금 & 청구',
    icon: CreditCard,
  },
  {
    id: 'ai',
    label: 'AI 센터 도우미',
    sub: '리포트 · 메모파싱 · 질의',
    icon: Sparkles,
  },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [rolePreview, setRolePreview] = useState<UserRoleMode>('admin');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [therapists, setTherapists] =
    useState<Therapist[]>(INITIAL_THERAPISTS);
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [records, setRecords] =
    useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __toastTimer?: number }).__toastTimer);
    (window as unknown as { __toastTimer?: number }).__toastTimer = window.setTimeout(
      () => setToast(null),
      4000
    );
  };

  const payrolls = useMemo(
    () => calculateTherapistPayrolls(therapists, records, branchFilter),
    [therapists, records, branchFilter]
  );

  const billings = useMemo(
    () => calculateStudentBillings(students, records, branchFilter),
    [students, records, branchFilter]
  );

  const metrics = useMemo(
    () => calculateDashboardMetrics(payrolls, billings, records, branchFilter),
    [payrolls, billings, records, branchFilter]
  );

  const handleUpdateStatus = (id: string, status: AttendanceStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  };

  const handleAddRecords = (newRecords: AttendanceRecord[]) => {
    setRecords((prev) => [...newRecords, ...prev]);
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    notify('출석 기록을 삭제했습니다. 정산 금액이 자동 업데이트됩니다.');
  };

  const handleUpdateTherapist = (updated: Therapist) => {
    setTherapists((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleChangePaymentStatus = (
    studentId: string,
    status: PaymentStatus
  ) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, paymentStatus: status } : s
      )
    );
  };

  const handleResetDemo = () => {
    setTherapists(INITIAL_THERAPISTS);
    setStudents(INITIAL_STUDENTS);
    setRecords(INITIAL_ATTENDANCE);
    setBranchFilter('all');
    notify('시연용 샘플 데이터를 초기 상태로 되돌렸습니다.');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* 로고 영역 */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <BrandMark size={38} />
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-tight text-slate-900">
              The이룸 AI ERP
            </div>
            <div className="truncate text-[11px] font-medium text-emerald-600">
              더이룸특수체육/아동발달연구소
            </div>
          </div>
        </div>

        {/* 내비게이션 */}
        <nav className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 shadow-sm ring-1 ring-emerald-200/70'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div
                  className={`rounded-lg p-1.5 ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{item.label}</div>
                  <div className="truncate text-[11px] text-slate-400">
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* 하단 센터 정보 & 리셋 */}
      <div className="space-y-2.5 border-t border-slate-100 p-4 text-xs">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="font-bold text-slate-800">운영 지점 안내</div>
          <div className="mt-1.5 space-y-1 text-[11px] text-slate-500">
            <div>• 해운대본점: {BRANCHES.busan.phone}</div>
            <div>• 울산남구점: {BRANCHES.ulsan.phone}</div>
          </div>
          <a
            href={CENTER_META.homepage}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline"
          >
            공식 홈페이지 바로가기 <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <button
          onClick={handleResetDemo}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" /> 시연 데이터 초기화
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* 데스크톱 사이드바 */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* 모바일 드로어 */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] shadow-xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* 메인 콘텐츠 영역 */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 상단 바 */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* 지점 필터 스위처 */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  ['all', '전체 통합'],
                  ['busan', '부산 해운대본점'],
                  ['ulsan', '울산 남구점'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setBranchFilter(id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 ${
                    branchFilter === id
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {id !== 'all' && <Building2 className="hidden h-3 w-3 sm:inline" />}
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 치료사 / 학부모 모바일 시연 버튼 */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRolePreview('therapist')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              <Smartphone className="h-3.5 w-3.5" />
              치료사 모바일 뷰
            </button>
            <button
              onClick={() => setRolePreview('parent')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Users className="h-3.5 w-3.5" />
              학부모 알림 뷰
            </button>
          </div>
        </header>

        {/* 메인 뷰 */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeView === 'dashboard' && (
            <DashboardView
              branchFilter={branchFilter}
              payrolls={payrolls}
              billings={billings}
              metrics={metrics}
              onNavigate={setActiveView}
              onNotify={notify}
            />
          )}
          {activeView === 'attendance' && (
            <AttendanceView
              branchFilter={branchFilter}
              records={records}
              students={students}
              therapists={therapists}
              onUpdateStatus={handleUpdateStatus}
              onAddRecords={handleAddRecords}
              onDeleteRecord={handleDeleteRecord}
              onNotify={notify}
            />
          )}
          {activeView === 'payroll' && (
            <PayrollView
              payrolls={payrolls}
              students={students}
              onUpdateTherapist={handleUpdateTherapist}
              onNotify={notify}
            />
          )}
          {activeView === 'voucher' && (
            <VoucherBillingView
              billings={billings}
              onChangePaymentStatus={handleChangePaymentStatus}
              onNotify={notify}
            />
          )}
          {activeView === 'ai' && (
            <AiAssistantView
              branchFilter={branchFilter}
              students={students}
              therapists={therapists}
              payrolls={payrolls}
              billings={billings}
              metrics={metrics}
              onAddRecords={handleAddRecords}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* 치료사 / 학부모 모바일 시연 모달 */}
      {rolePreview !== 'admin' && (
        <RolePreviewModal
          roleMode={rolePreview}
          payrolls={payrolls}
          billings={billings}
          students={students}
          onQuickCheckIn={(rec) => handleAddRecords([rec])}
          onClose={() => setRolePreview('admin')}
          onNotify={notify}
        />
      )}

      {/* 토스트 알림 */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl ring-1 ring-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}
