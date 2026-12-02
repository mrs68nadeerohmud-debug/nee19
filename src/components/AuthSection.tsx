import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  MoonStar,
  BarChart3,
} from 'lucide-react';
import { Member } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface AuthSectionProps {
  members: Member[];
  isLoadingMembers: boolean;
  onLoginSuccess: (member: Member) => void;
  onRegisterMember: (member: Member) => Promise<void>;
  onOpenDashboard: () => void;
}

const PREFIX_OPTIONS = ['นาย', 'นางสาว', 'นาง', 'อื่น ๆ'];

function isValidDob8(dob: string): boolean {
  if (!/^\d{8}$/.test(dob)) return false;
  const day = Number(dob.slice(0, 2));
  const month = Number(dob.slice(2, 4));
  const year = Number(dob.slice(4, 8));
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  // Accept both Buddhist Era (2450-2600) and Common Era (1900-2100)
  const validYear =
    (year >= 2450 && year <= 2600) || (year >= 1900 && year <= 2100);
  if (!validYear) return false;

  const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export const AuthSection: React.FC<AuthSectionProps> = ({
  members,
  isLoadingMembers,
  onLoginSuccess,
  onRegisterMember,
  onOpenDashboard,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');

  // Login state
  const [loginStId, setLoginStId] = useState('');
  const [loginDob, setLoginDob] = useState('');
  const [showLoginDob, setShowLoginDob] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register state
  const [stId, setStId] = useState('');
  const [prefix, setPrefix] = useState('นางสาว');
  const [customPrefix, setCustomPrefix] = useState('');
  const [name, setName] = useState('');
  const [lname, setLname] = useState('');
  const [dob, setDob] = useState('');
  const [showRegDob, setShowRegDob] = useState(false);
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');

  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regSubmitError, setRegSubmitError] = useState<string | null>(null);
  const [regSuccessMsg, setRegSuccessMsg] = useState<string | null>(null);
  const [pendingMember, setPendingMember] = useState<Member | null>(null);
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const cleanId = loginStId.trim();
    const cleanDob = loginDob.trim();

    if (!cleanId && !cleanDob) {
      setLoginError('กรุณากรอกรหัสนักศึกษาและวันเดือนปีเกิด (8 หลัก) เพื่อเข้าสู่ระบบ');
      return;
    }
    if (!cleanId) {
      setLoginError('กรุณากรอกรหัสนักศึกษา');
      return;
    }
    if (!cleanDob) {
      setLoginError('กรุณากรอกวันเดือนปีเกิด 8 หลัก (ววดดปปปป) เพื่อใช้เป็นรหัสผ่าน');
      return;
    }
    if (!/^\d{8}$/.test(cleanDob)) {
      setLoginError('รหัสผ่านต้องเป็นตัวเลขวันเดือนปีเกิด 8 หลัก (ววดดปปปป เช่น 29102534)');
      return;
    }

    const found = members.find((m) => m.st_id.trim() === cleanId);
    if (!found) {
      setLoginError(
        `ไม่พบรหัสนักศึกษา "${cleanId}" ในระบบ กรุณาตรวจสอบรหัสหรือสมัครสมาชิกใหม่`
      );
      return;
    }

    const storedDob = found.dob.trim();
    const normalizedStoredDob =
      storedDob.length === 7 && /^\d{7}$/.test(storedDob)
        ? `0${storedDob}`
        : storedDob;

    if (normalizedStoredDob !== cleanDob && storedDob !== cleanDob) {
      setLoginError('วันเดือนปีเกิด (รหัสผ่าน) ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
      return;
    }

    onLoginSuccess(found);
  };

  const validateRegister = (): Member | null => {
    const errors: Record<string, string> = {};
    const cleanId = stId.trim();
    const cleanPrefix =
      prefix === 'อื่น ๆ' ? customPrefix.trim() : prefix.trim();
    const cleanName = name.trim();
    const cleanLname = lname.trim();
    const cleanDob = dob.trim();
    const cleanEmail = email.trim();
    const cleanCourse = course.trim();

    if (!cleanId) {
      errors.st_id = 'กรุณากรอกรหัสนักศึกษา (ห้ามเว้นว่าง)';
    } else if (!/^[A-Za-z0-9-]{4,20}$/.test(cleanId)) {
      errors.st_id = 'รหัสนักศึกษาควรเป็นตัวเลขหรือตัวอักษร 4–20 หลัก';
    } else if (members.some((m) => m.st_id.trim() === cleanId)) {
      errors.st_id = `รหัสนักศึกษา "${cleanId}" ถูกใช้งานแล้ว ห้ามซ้ำ`;
    }

    if (!cleanPrefix) {
      errors.prefix = 'กรุณาระบุคำนำหน้าชื่อ';
    }

    if (!cleanName) {
      errors.name = 'กรุณากรอกชื่อจริง (ไม่ต้องใส่คำนำหน้า)';
    }

    if (!cleanLname) {
      errors.lname = 'กรุณากรอกนามสกุล';
    }

    if (!cleanDob) {
      errors.dob = 'กรุณากรอกวันเดือนปีเกิด 8 หลัก';
    } else if (!isValidDob8(cleanDob)) {
      errors.dob = 'รูปแบบไม่ถูกต้อง กรุณากรอกตัวเลข 8 หลัก ววดดปปปป เช่น 29102534';
    }

    if (!cleanEmail) {
      errors.email = 'กรุณากรอกอีเมล';
    } else if (!isValidEmail(cleanEmail)) {
      errors.email = 'รูปแบบอีเมลไม่ถูกต้อง เช่น student@example.ac.th';
    }

    if (!cleanCourse) {
      errors.course = 'กรุณาระบุหลักสูตร / สาขาวิชา';
    }

    setRegErrors(errors);
    if (Object.keys(errors).length > 0) return null;

    return {
      st_id: cleanId,
      prefix: cleanPrefix,
      name: cleanName,
      lname: cleanLname,
      dob: cleanDob,
      email: cleanEmail,
      course: cleanCourse,
    };
  };

  const handleRegisterFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegSubmitError(null);
    setRegSuccessMsg(null);
    const validated = validateRegister();
    if (!validated) return;
    setPendingMember(validated);
  };

  const handleConfirmRegister = async () => {
    if (!pendingMember) return;
    setIsSubmittingReg(true);
    setRegSubmitError(null);
    try {
      await onRegisterMember(pendingMember);
      const created = pendingMember;
      setPendingMember(null);
      setRegSuccessMsg(
        `สมัครสมาชิกสำเร็จสำหรับ ${created.prefix}${created.name} ${created.lname} (${created.st_id})`
      );
      onLoginSuccess(created);
    } catch (err) {
      setRegSubmitError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถบันทึกข้อมูลสมาชิกได้ กรุณาลองใหม่อีกครั้ง'
      );
      setPendingMember(null);
    } finally {
      setIsSubmittingReg(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl py-4 sm:py-8">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Intro & Clinical Overview */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-700">
              <MoonStar className="h-4 w-4 text-sky-600" />
              <span>Insomnia Severity Index · 7 ข้อ</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              ระบบประเมินปัญหาการนอนหลับสำหรับนักศึกษา
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              ประเมินความรุนแรงของภาวะนอนไม่หลับ คำนวณคะแนนและแปลผลอัตโนมัติ
              พร้อมคำแนะนำการดูแลสุขภาพการนอนและบันทึกประวัติติดตามผลรายบุคคล
            </p>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-white/95 p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              เกณฑ์การแปลผลคะแนนรวม (เต็ม 28 คะแนน)
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                <span className="font-medium text-emerald-800">
                  😴 ปกติ (ไม่มีความผิดปกติ)
                </span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  0 – 7 คะแนน
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                <span className="font-medium text-amber-800">
                  🥱 มีความผิดปกติเล็กน้อย
                </span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  8 – 14 คะแนน
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-indigo-50 pb-2">
                <span className="font-medium text-orange-800">
                  😵‍💫 ระดับปานกลาง ควรปรึกษาแพทย์
                </span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  15 – 21 คะแนน
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-rose-800">
                  🚨 ระดับรุนแรง ควรพบแพทย์ทันที
                </span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  22 – 28 คะแนน
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-white/95 px-5 py-4">
            <div>
              <p className="text-xs text-slate-500">สมาชิกในฐานข้อมูล</p>
              <p className="mt-0.5 text-xl font-bold text-violet-900 tabular-nums">
                {isLoadingMembers ? '...' : members.length} คน
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
            >
              <BarChart3 className="h-4 w-4 text-violet-600" />
              <span>ดูแดชบอร์ดสถิติ</span>
            </button>
          </div>
        </div>

        {/* Right column: Login / Register Card */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-br from-sky-50 via-white to-pink-50 p-6 shadow-md shadow-pink-200/30 sm:p-8">
            {/* Segmented Control */}
            <div
              className="grid grid-cols-2 gap-1 rounded-xl bg-gradient-to-r from-sky-100 to-pink-100 p-1"
              role="tablist"
              aria-label="เลือกโหมดเข้าใช้งาน"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setLoginError(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
                  mode === 'login'
                    ? 'bg-white text-pink-600 shadow-sm'
                    : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <LogIn className="h-4 w-4" />
                <span>เข้าสู่ระบบ</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setRegSubmitError(null);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 ${
                  mode === 'register'
                    ? 'bg-white text-pink-600 shadow-sm'
                    : 'text-slate-600 hover:text-pink-600'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>สมัครสมาชิกใหม่</span>
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-5" noValidate>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    เข้าสู่ระบบด้วยรหัสนักศึกษา
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    ใช้รหัสนักศึกษาและวันเดือนปีเกิด 8 หลัก (ววดดปปปป) ที่ลงทะเบียนไว้
                  </p>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-st-id"
                    className="block text-sm font-medium text-slate-700"
                  >
                    รหัสนักศึกษา (st_id)
                  </label>
                  <input
                    id="login-st-id"
                    type="text"
                    inputMode="numeric"
                    value={loginStId}
                    onChange={(e) => setLoginStId(e.target.value)}
                    placeholder="เช่น 68208103019"
                    className="mt-1.5 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-dob"
                    className="block text-sm font-medium text-slate-700"
                  >
                    วันเดือนปีเกิด 8 หลัก · ววดดปปปป (รหัสผ่าน)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="login-dob"
                      type={showLoginDob ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={8}
                      value={loginDob}
                      onChange={(e) =>
                        setLoginDob(e.target.value.replace(/\D/g, '').slice(0, 8))
                      }
                      placeholder="เช่น 29102534"
                      className="w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 pr-11 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginDob((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                      aria-label={showLoginDob ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {showLoginDob ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoadingMembers}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-400 via-sky-500 to-pink-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-pink-500/25 transition-all hover:from-sky-500 hover:via-sky-600 hover:to-pink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {isLoadingMembers ? 'กำลังโหลดข้อมูลสมาชิก...' : 'เข้าสู่ระบบ'}
                  </span>
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleRegisterFormSubmit}
                className="mt-6 space-y-4"
                noValidate
              >
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    สมัครสมาชิกนักศึกษา
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    ลงทะเบียนครั้งเดียวแล้วระบบจะเข้าสู่หน้าแบบประเมินให้อัตโนมัติทันที
                  </p>
                </div>

                {regSubmitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{regSubmitError}</span>
                  </div>
                )}

                {regSuccessMsg && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{regSuccessMsg}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-st-id"
                      className="block text-sm font-medium text-slate-700"
                    >
                      รหัสนักศึกษา <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-st-id"
                      type="text"
                      inputMode="numeric"
                      value={stId}
                      onChange={(e) => {
                        setStId(e.target.value);
                        setRegErrors((prev) => ({ ...prev, st_id: '' }));
                      }}
                      placeholder="เช่น 68208103019"
                      className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    />
                    {regErrors.st_id && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.st_id}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-prefix"
                      className="block text-sm font-medium text-slate-700"
                    >
                      คำนำหน้าชื่อ <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="reg-prefix"
                      value={prefix}
                      onChange={(e) => {
                        setPrefix(e.target.value);
                        setRegErrors((prev) => ({ ...prev, prefix: '' }));
                      }}
                      className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    >
                      {PREFIX_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {prefix === 'อื่น ๆ' && (
                      <input
                        type="text"
                        value={customPrefix}
                        onChange={(e) => setCustomPrefix(e.target.value)}
                        placeholder="ระบุคำนำหน้าชื่อ"
                        className="mt-2 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2 text-sm text-slate-900 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                    )}
                    {regErrors.prefix && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.prefix}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-medium text-slate-700"
                    >
                      ชื่อนักศึกษา (ไม่ต้องใส่คำนำหน้า){' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setRegErrors((prev) => ({ ...prev, name: '' }));
                      }}
                      placeholder="เช่น นะดีเราะฮ์"
                      className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    />
                    {regErrors.name && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-lname"
                      className="block text-sm font-medium text-slate-700"
                    >
                      นามสกุลนักศึกษา <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-lname"
                      type="text"
                      value={lname}
                      onChange={(e) => {
                        setLname(e.target.value);
                        setRegErrors((prev) => ({ ...prev, lname: '' }));
                      }}
                      placeholder="เช่น มูดอ"
                      className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    />
                    {regErrors.lname && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.lname}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-dob"
                      className="block text-sm font-medium text-slate-700"
                    >
                      วันเดือนปีเกิด 8 หลัก (ใช้เป็นรหัสผ่าน){' '}
                      <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="reg-dob"
                        type={showRegDob ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={8}
                        value={dob}
                        onChange={(e) => {
                          setDob(e.target.value.replace(/\D/g, '').slice(0, 8));
                          setRegErrors((prev) => ({ ...prev, dob: '' }));
                        }}
                        placeholder="ววดดปปปป เช่น 29102534"
                        className="w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 pr-11 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegDob((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                        aria-label={showRegDob ? 'ซ่อนวันเกิด' : 'แสดงวันเกิด'}
                      >
                        {showRegDob ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {regErrors.dob && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.dob}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-sm font-medium text-slate-700"
                    >
                      อีเมล <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setRegErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      placeholder="student@kmpht.ac.th"
                      className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                    />
                    {regErrors.email && (
                      <p className="mt-1 text-xs text-rose-600">{regErrors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-course"
                    className="block text-sm font-medium text-slate-700"
                  >
                    หลักสูตร / สาขาวิชา <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="reg-course"
                    type="text"
                    value={course}
                    onChange={(e) => {
                      setCourse(e.target.value);
                      setRegErrors((prev) => ({ ...prev, course: '' }));
                    }}
                    placeholder="เช่น เทคโนโลยีสารสนเทศทางการแพทย์ / เวชระเบียน"
                    className="mt-1 w-full rounded-lg border border-sky-200 bg-white/95 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
                  />
                  {regErrors.course && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.course}</p>
                  )}
                </div>

                <button
                  type="submit"
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-400 via-sky-500 to-pink-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-pink-500/25 transition-all hover:from-sky-500 hover:via-sky-600 hover:to-pink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>ลงทะเบียนและบันทึกข้อมูลสมาชิก</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingMember)}
        title="ยืนยันการบันทึกข้อมูลสมาชิกใหม่ลง Google Sheets"
        description="ระบบจะเพิ่มข้อมูลนักศึกษานี้ลงในตาราง MEMBER ของสเปรดชีตที่เชื่อมต่ออยู่ กรุณาตรวจสอบความถูกต้องก่อนยืนยัน"
        details={
          pendingMember
            ? [
                `รหัสนักศึกษา: ${pendingMember.st_id}`,
                `ชื่อ-นามสกุล: ${pendingMember.prefix}${pendingMember.name} ${pendingMember.lname}`,
                `อีเมล: ${pendingMember.email}`,
                `หลักสูตร/สาขาวิชา: ${pendingMember.course}`,
              ]
            : undefined
        }
        confirmLabel="ยืนยันการสมัครสมาชิก"
        isLoading={isSubmittingReg}
        onConfirm={handleConfirmRegister}
        onCancel={() => setPendingMember(null)}
      />
    </div>
  );
};
