import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Database,
  LogOut,
  Menu,
  X,
  RefreshCw,
  CloudUpload,
} from 'lucide-react';
import {
  AppView,
  AssessmentLog,
  Member,
  SheetSchemaInfo,
} from './types';
import {
  clearAccessToken,
  googleLogout,
  googleSignIn,
  initAuth,
} from './services/firebaseAuth';
import {
  SPREADSHEET_ID,
  SheetsApiError,
  checkSpreadsheetSchema,
  fetchAssessments,
  fetchMembers,
  initializeMissingSheets,
  registerMember,
  saveAssessment,
} from './services/sheetsService';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { AuthSection } from './components/AuthSection';
import { AssessmentForm } from './components/AssessmentForm';
import { HistoryView } from './components/HistoryView';
import { DashboardView } from './components/DashboardView';
import { ProfileView } from './components/ProfileView';
import { ConfirmModal } from './components/ConfirmModal';
import { Footer } from './components/Footer';

const LOCAL_MEMBERS_KEY = 'sleepcare_members_v1';
const LOCAL_ASSESSMENTS_KEY = 'sleepcare_assessments_v1';
const ACTIVE_STUDENT_ID_KEY = 'sleepcare_active_st_id_v1';

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalArray<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota issues
  }
}

function readInitialMember(initialMembers: Member[]): Member | null {
  try {
    const activeId = window.localStorage.getItem(ACTIVE_STUDENT_ID_KEY);
    if (!activeId) return null;
    return initialMembers.find((m) => m.st_id.trim() === activeId.trim()) || null;
  } catch {
    return null;
  }
}

export function App() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  const [schema, setSchema] = useState<SheetSchemaInfo | null>(null);
  const [members, setMembers] = useState<Member[]>(() =>
    readLocalArray<Member>(LOCAL_MEMBERS_KEY)
  );
  const [assessments, setAssessments] = useState<AssessmentLog[]>(() =>
    readLocalArray<AssessmentLog>(LOCAL_ASSESSMENTS_KEY)
  );
  const [remoteMemberIds, setRemoteMemberIds] = useState<Set<string>>(new Set());
  const [remoteLogIds, setRemoteLogIds] = useState<Set<string>>(new Set());

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [showInitModal, setShowInitModal] = useState(false);
  const [isInitializingSheets, setIsInitializingSheets] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [isSyncingPending, setIsSyncingPending] = useState(false);

  const [currentMember, setCurrentMember] = useState<Member | null>(() =>
    readInitialMember(readLocalArray<Member>(LOCAL_MEMBERS_KEY))
  );
  const [activeView, setActiveView] = useState<AppView>('assessment');
  const [guestView, setGuestView] = useState<'auth' | 'dashboard'>('auth');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mergeAndStoreData = useCallback(
    (sheetMembers: Member[], sheetAssessments: AssessmentLog[]) => {
      const remoteMIds = new Set(sheetMembers.map((m) => m.st_id.trim()));
      const remoteLIds = new Set(sheetAssessments.map((a) => a.log_id.trim()));
      setRemoteMemberIds(remoteMIds);
      setRemoteLogIds(remoteLIds);

      setMembers((prevLocal) => {
        const merged = [...sheetMembers];
        const seen = new Set(sheetMembers.map((m) => m.st_id.trim()));
        prevLocal.forEach((localItem) => {
          if (!seen.has(localItem.st_id.trim())) {
            merged.push(localItem);
            seen.add(localItem.st_id.trim());
          }
        });
        writeLocalArray(LOCAL_MEMBERS_KEY, merged);
        return merged;
      });

      setAssessments((prevLocal) => {
        const merged = [...sheetAssessments];
        const seen = new Set(sheetAssessments.map((a) => a.log_id.trim()));
        prevLocal.forEach((localItem) => {
          if (!seen.has(localItem.log_id.trim())) {
            merged.push(localItem);
            seen.add(localItem.log_id.trim());
          }
        });
        writeLocalArray(LOCAL_ASSESSMENTS_KEY, merged);
        return merged;
      });
    },
    []
  );

  const loadWorkspaceData = useCallback(
    async (token: string) => {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const detectedSchema = await checkSpreadsheetSchema(token);
        setSchema(detectedSchema);

        const [loadedMembers, loadedAssessments] = await Promise.all([
          detectedSchema.memberSheetTitle
            ? fetchMembers(token, detectedSchema.memberSheetTitle)
            : Promise.resolve([]),
          detectedSchema.assessmentSheetTitle
            ? fetchAssessments(token, detectedSchema.assessmentSheetTitle)
            : Promise.resolve([]),
        ]);

        mergeAndStoreData(loadedMembers, loadedAssessments);
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 401) {
          clearAccessToken();
          setAccessToken(null);
          setGoogleAuthError(err.message);
        } else {
          setDataError(
            err instanceof Error
              ? err.message
              : 'ไม่สามารถโหลดข้อมูลจาก Google Sheets ได้'
          );
        }
      } finally {
        setIsLoadingData(false);
      }
    },
    [mergeAndStoreData]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setAccessToken(token);
        setGoogleEmail(user.email || null);
        loadWorkspaceData(token);
      },
      () => {
        setAccessToken(null);
        setGoogleEmail(null);
      }
    );
    return () => unsubscribe();
  }, [loadWorkspaceData]);

  const handleConnectGoogle = async () => {
    setIsConnectingGoogle(true);
    setGoogleAuthError(null);
    try {
      const result = await googleSignIn();
      setAccessToken(result.accessToken);
      setGoogleEmail(result.user.email || null);
      await loadWorkspaceData(result.accessToken);
    } catch (err) {
      setGoogleAuthError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่'
      );
    } finally {
      setIsConnectingGoogle(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    await googleLogout();
    setAccessToken(null);
    setGoogleEmail(null);
    setSchema(null);
    setRemoteMemberIds(new Set());
    setRemoteLogIds(new Set());
    setMobileMenuOpen(false);
  };

  const handleInitializeSheets = async () => {
    if (!accessToken || !schema) return;
    setIsInitializingSheets(true);
    setDataError(null);
    try {
      const updatedSchema = await initializeMissingSheets(accessToken, schema);
      setSchema(updatedSchema);
      setShowInitModal(false);
      await loadWorkspaceData(accessToken);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถสร้างตารางใน Google Sheets ได้'
      );
      setShowInitModal(false);
    } finally {
      setIsInitializingSheets(false);
    }
  };

  const pendingMembersToSync = accessToken
    ? members.filter((m) => !remoteMemberIds.has(m.st_id.trim()))
    : [];
  const pendingLogsToSync = accessToken
    ? assessments.filter((a) => !remoteLogIds.has(a.log_id.trim()))
    : [];
  const totalPendingSync =
    pendingMembersToSync.length + pendingLogsToSync.length;

  const handleSyncPendingToSheets = async () => {
    if (!accessToken) return;
    setIsSyncingPending(true);
    setDataError(null);
    try {
      let activeSchema = schema;
      if (
        !activeSchema?.memberSheetTitle ||
        !activeSchema?.assessmentSheetTitle
      ) {
        activeSchema = await initializeMissingSheets(
          accessToken,
          activeSchema || {
            spreadsheetTitle: 'Google Sheets',
            memberSheetTitle: null,
            assessmentSheetTitle: null,
            allSheetTitles: [],
          }
        );
        setSchema(activeSchema);
      }

      const memberSheet = activeSchema.memberSheetTitle || 'MEMBER';
      const assessmentSheet =
        activeSchema.assessmentSheetTitle || 'ASSESSMENT_LOG';

      for (const m of pendingMembersToSync) {
        await registerMember(accessToken, memberSheet, m);
      }
      for (const log of pendingLogsToSync) {
        await saveAssessment(accessToken, assessmentSheet, log);
      }

      setShowSyncModal(false);
      await loadWorkspaceData(accessToken);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? err.message
          : 'เกิดข้อผิดพลาดระหว่างซิงค์ข้อมูลขึ้น Google Sheets'
      );
      setShowSyncModal(false);
    } finally {
      setIsSyncingPending(false);
    }
  };

  const handleRegisterMember = async (newMember: Member) => {
    // Check duplicate locally first
    if (members.some((m) => m.st_id.trim() === newMember.st_id.trim())) {
      throw new Error(
        `รหัสนักศึกษา "${newMember.st_id}" มีอยู่ในระบบแล้ว กรุณาเข้าสู่ระบบหรือตรวจสอบรหัสอีกครั้ง`
      );
    }

    // If Google Sheets is connected, write to Google Sheets too
    if (accessToken) {
      let activeSchema = schema;
      if (!activeSchema?.memberSheetTitle) {
        activeSchema = await initializeMissingSheets(
          accessToken,
          activeSchema || {
            spreadsheetTitle: 'Google Sheets',
            memberSheetTitle: null,
            assessmentSheetTitle: null,
            allSheetTitles: [],
          }
        );
        setSchema(activeSchema);
      }
      const targetSheet = activeSchema.memberSheetTitle || 'MEMBER';
      await registerMember(accessToken, targetSheet, newMember);
      setRemoteMemberIds((prev) => new Set(prev).add(newMember.st_id.trim()));
    }

    setMembers((prev) => {
      const next = [...prev, newMember];
      writeLocalArray(LOCAL_MEMBERS_KEY, next);
      return next;
    });
  };

  const handleSaveAssessment = async (log: AssessmentLog) => {
    if (accessToken) {
      let activeSchema = schema;
      if (!activeSchema?.assessmentSheetTitle) {
        activeSchema = await initializeMissingSheets(
          accessToken,
          activeSchema || {
            spreadsheetTitle: 'Google Sheets',
            memberSheetTitle: null,
            assessmentSheetTitle: null,
            allSheetTitles: [],
          }
        );
        setSchema(activeSchema);
      }
      const targetSheet = activeSchema.assessmentSheetTitle || 'ASSESSMENT_LOG';
      await saveAssessment(accessToken, targetSheet, log);
      setRemoteLogIds((prev) => new Set(prev).add(log.log_id.trim()));
    }

    setAssessments((prev) => {
      const next = [...prev, log];
      writeLocalArray(LOCAL_ASSESSMENTS_KEY, next);
      return next;
    });
  };

  const handleStudentLogin = (member: Member) => {
    try {
      window.localStorage.setItem(ACTIVE_STUDENT_ID_KEY, member.st_id.trim());
    } catch {
      // ignore storage errors
    }
    setCurrentMember(member);
    setActiveView('assessment');
  };

  const handleStudentLogout = () => {
    try {
      window.localStorage.removeItem(ACTIVE_STUDENT_ID_KEY);
    } catch {
      // ignore storage errors
    }
    setCurrentMember(null);
    setActiveView('assessment');
    setGuestView('auth');
    setMobileMenuOpen(false);
  };

  const handleRefreshData = () => {
    if (accessToken) {
      loadWorkspaceData(accessToken);
    } else {
      setMembers(readLocalArray<Member>(LOCAL_MEMBERS_KEY));
      setAssessments(readLocalArray<AssessmentLog>(LOCAL_ASSESSMENTS_KEY));
    }
  };

  const missingSheetNames: string[] = [];
  if (schema && !schema.memberSheetTitle) missingSheetNames.push('MEMBER');
  if (schema && !schema.assessmentSheetTitle)
    missingSheetNames.push('ASSESSMENT_LOG');

  const navigateStudent = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-sky-100/80 via-cyan-50/70 to-purple-100/80 text-slate-900">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-sky-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (currentMember) navigateStudent('assessment');
              else setGuestView('auth');
            }}
            className="whitespace-nowrap shrink-0 bg-gradient-to-r from-sky-500 via-blue-500 to-purple-600 bg-clip-text text-left text-lg font-bold tracking-tight text-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            SleepCare ISI
          </button>

          {/* Zone 2: Clean single-line text nav links (always available without Google gate) */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="เมนูหลัก"
          >
            {currentMember ? (
              <>
                <button
                  type="button"
                  onClick={() => navigateStudent('assessment')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    activeView === 'assessment'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  ทำแบบประเมิน
                </button>
                <button
                  type="button"
                  onClick={() => navigateStudent('history')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    activeView === 'history'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  ประวัติของฉัน
                </button>
                <button
                  type="button"
                  onClick={() => navigateStudent('dashboard')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    activeView === 'dashboard'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  แดชบอร์ดสถิติ
                </button>
                <button
                  type="button"
                  onClick={() => navigateStudent('profile')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    activeView === 'profile'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  ข้อมูลส่วนตัว
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setGuestView('auth')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    guestView === 'auth'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  เข้าสู่ระบบ / สมัครสมาชิก
                </button>
                <button
                  type="button"
                  onClick={() => setGuestView('dashboard')}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-5 transition-colors ${
                    guestView === 'dashboard'
                      ? 'border-violet-600 font-semibold text-violet-700'
                      : 'border-transparent hover:text-violet-700'
                  }`}
                >
                  แดชบอร์ดสถิติ
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            {currentMember ? (
              <button
                type="button"
                onClick={handleStudentLogout}
                className="hidden md:inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-indigo-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              >
                <LogOut className="h-3.5 w-3.5 text-violet-600" />
                <span>ออกจากระบบ</span>
              </button>
            ) : accessToken ? (
              <button
                type="button"
                onClick={handleDisconnectGoogle}
                className="hidden md:inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-indigo-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              >
                <span>ตัดการเชื่อมต่อ Google</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setGuestView('dashboard')}
                className="hidden md:inline-flex min-h-[38px] items-center whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:from-sky-600 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              >
                ดูแดชบอร์ดสถิติ
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-200 text-slate-700 md:hidden"
              aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-indigo-100 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {currentMember ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigateStudent('assessment')}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      activeView === 'assessment'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    ทำแบบประเมิน
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateStudent('history')}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      activeView === 'history'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    ประวัติของฉัน
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateStudent('dashboard')}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      activeView === 'dashboard'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    แดชบอร์ดสถิติ
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateStudent('profile')}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      activeView === 'profile'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    ข้อมูลส่วนตัว
                  </button>
                  <div className="my-1 border-t border-indigo-100" />
                  <button
                    type="button"
                    onClick={handleStudentLogout}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-rose-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>ออกจากระบบนักศึกษา</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setGuestView('auth');
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      guestView === 'auth'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuestView('dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[44px] rounded-lg px-3 text-left text-sm font-medium ${
                      guestView === 'dashboard'
                        ? 'bg-gradient-to-r from-sky-50 to-violet-50 font-semibold text-violet-700'
                        : 'text-slate-700'
                    }`}
                  >
                    แดชบอร์ดสถิติ
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content — Direct automatic entry into Registration/Login system without Google gate */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Active Page Content */}
          {!currentMember ? (
            guestView === 'dashboard' ? (
              <DashboardView
                members={members}
                assessments={assessments}
                isLoading={isLoadingData}
                onRefresh={handleRefreshData}
              />
            ) : (
              <AuthSection
                members={members}
                isLoadingMembers={isLoadingData}
                onLoginSuccess={handleStudentLogin}
                onRegisterMember={handleRegisterMember}
                onOpenDashboard={() => setGuestView('dashboard')}
              />
            )
          ) : activeView === 'assessment' ? (
            <AssessmentForm
              member={currentMember}
              onSaveAssessment={handleSaveAssessment}
              onNavigateHistory={() => navigateStudent('history')}
              onNavigateDashboard={() => navigateStudent('dashboard')}
            />
          ) : activeView === 'history' ? (
            <HistoryView
              member={currentMember}
              assessments={assessments}
              isLoading={isLoadingData}
              onRefresh={handleRefreshData}
              onStartAssessment={() => navigateStudent('assessment')}
            />
          ) : activeView === 'dashboard' ? (
            <DashboardView
              members={members}
              assessments={assessments}
              isLoading={isLoadingData}
              onRefresh={handleRefreshData}
            />
          ) : (
            <ProfileView
              member={currentMember}
              assessments={assessments}
              onLogoutStudent={handleStudentLogout}
            />
          )}

          {/* Optional Google Sheets Sync Strip (non-blocking, below primary content) */}
          <div className="rounded-xl border border-indigo-100 bg-white/90 px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800">
                  {accessToken
                    ? `เชื่อมต่อ Google Sheets แล้ว (${schema?.spreadsheetTitle || SPREADSHEET_ID})`
                    : 'ซิงค์ข้อมูลกับ Google Sheets (ไม่บังคับ)'}
                </p>
                <p className="font-mono text-[11px] text-slate-500 break-all">
                  {accessToken
                    ? `${googleEmail || 'บัญชี Google'} · Sheet ID: ${SPREADSHEET_ID}`
                    : `ระบบบันทึกข้อมูลอัตโนมัติในเครื่องแล้ว และสามารถเชื่อมต่อเพื่อซิงค์ลง Sheet ID: ${SPREADSHEET_ID} ได้`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {!accessToken ? (
                  <GoogleSignInButton
                    onClick={handleConnectGoogle}
                    disabled={isConnectingGoogle}
                    label={
                      isConnectingGoogle
                        ? 'กำลังเชื่อมต่อ...'
                        : 'Sign in with Google'
                    }
                  />
                ) : (
                  <>
                    {totalPendingSync > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowSyncModal(true)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:from-sky-600 hover:to-violet-700"
                      >
                        <CloudUpload className="h-4 w-4" />
                        <span>ซิงค์ขึ้นชีต ({totalPendingSync})</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRefreshData}
                      disabled={isLoadingData}
                      className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`}
                      />
                      <span>ดึงข้อมูลชีต</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectGoogle}
                      className="inline-flex min-h-[38px] items-center whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      ตัดการเชื่อมต่อ
                    </button>
                  </>
                )}
              </div>
            </div>

            {googleAuthError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{googleAuthError}</span>
              </div>
            )}

            {schema && missingSheetNames.length > 0 && (
              <div className="mt-3 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-xs text-amber-900">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    ยังไม่พบชีต {missingSheetNames.join(' และ ')} ในสเปรดชีต
                    สามารถกดสร้างตารางมาตรฐานได้ทันที
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInitModal(true)}
                  className="min-h-[34px] shrink-0 whitespace-nowrap rounded-md bg-amber-700 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  สร้างตารางใน Google Sheets
                </button>
              </div>
            )}

            {dataError && (
              <div
                role="alert"
                className="mt-3 flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{dataError}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshData}
                  className="self-start rounded-md border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 hover:bg-rose-100 sm:self-auto"
                >
                  ลองใหม่
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      <ConfirmModal
        open={showInitModal}
        title="ยืนยันการสร้างตารางฐานข้อมูลใน Google Sheets"
        description="ระบบจะสร้างแท็บชีตและหัวคอลัมน์มาตรฐานในไฟล์ Google Sheets ของคุณ เพื่อให้พร้อมสำหรับบันทึกข้อมูลสมาชิกและประวัติการประเมิน"
        details={missingSheetNames.map((name) => `สร้างแท็บชีตใหม่: ${name}`)}
        confirmLabel="ยืนยันการสร้างตาราง"
        isLoading={isInitializingSheets}
        onConfirm={handleInitializeSheets}
        onCancel={() => setShowInitModal(false)}
      />

      <ConfirmModal
        open={showSyncModal}
        title="ยืนยันการซิงค์ข้อมูลขึ้น Google Sheets"
        description="ระบบจะนำข้อมูลสมาชิกและประวัติการประเมินที่บันทึกไว้ในเครื่องส่งขึ้นไปยัง Google Sheets ของคุณ"
        details={[
          `สมาชิกที่รอซิงค์: ${pendingMembersToSync.length} คน`,
          `ประวัติการประเมินที่รอซิงค์: ${pendingLogsToSync.length} รายการ`,
        ]}
        confirmLabel="ยืนยันการซิงค์ข้อมูล"
        isLoading={isSyncingPending}
        onConfirm={handleSyncPendingToSheets}
        onCancel={() => setShowSyncModal(false)}
      />
    </div>
  );
}

export default App;
