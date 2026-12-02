import React from 'react';
import { FileSpreadsheet, ShieldCheck, MoonStar } from 'lucide-react';
import { SPREADSHEET_ID } from '../services/sheetsService';

interface GoogleSignInButtonProps {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  disabled = false,
  label = 'Sign in with Google',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button"
    >
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents">{label}</span>
      </div>
    </button>
  );
};

interface GoogleConnectGateProps {
  isConnecting: boolean;
  error: string | null;
  onConnect: () => void;
}

export const GoogleConnectGate: React.FC<GoogleConnectGateProps> = ({
  isConnecting,
  error,
  onConnect,
}) => {
  return (
    <div className="mx-auto max-w-3xl py-8 sm:py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
              <MoonStar className="h-4 w-4" />
              <span>แบบประเมินปัญหาการนอนหลับ (ISI · 7 ข้อ)</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              เชื่อมต่อ Google Sheets เพื่อเริ่มต้นใช้งานระบบ
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              ระบบจัดเก็บข้อมูลสมาชิกและประวัติการประเมินลงในสเปรดชีต Google Sheets โดยตรง
              กรุณาลงชื่อเข้าใช้บัญชี Google ที่มีสิทธิ์เข้าถึงไฟล์ฐานข้อมูลเพื่อดำเนินการต่อ
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                เชื่อมโยงฐานข้อมูลจริง
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-500 break-all">
                Sheet ID: {SPREADSHEET_ID}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                ปลอดภัยและเป็นส่วนตัว
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                สิทธิ์การเชื่อมต่อใช้สำหรับอ่านและบันทึกตาราง MEMBER และ ASSESSMENT_LOG เท่านั้น
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <GoogleSignInButton
            onClick={onConnect}
            disabled={isConnecting}
            label={
              isConnecting
                ? 'กำลังเชื่อมต่อ Google...'
                : 'Sign in with Google'
            }
          />
          <span className="text-xs text-slate-500">
            อนุญาตการเชื่อมต่อ Google Sheets เพื่อเข้าสู่หน้าสมัครสมาชิกและเข้าสู่ระบบนักศึกษา
          </span>
        </div>
      </div>
    </div>
  );
};
