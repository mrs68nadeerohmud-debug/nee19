import React, { useState } from 'react';
import { Eye, EyeOff, LogOut, UserCheck, BookOpen, Mail } from 'lucide-react';
import { AssessmentLog, Member } from '../types';
import { interpretScore } from '../data/isiAssessment';

interface ProfileViewProps {
  member: Member;
  assessments: AssessmentLog[];
  onLogoutStudent: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  member,
  assessments,
  onLogoutStudent,
}) => {
  const [showDob, setShowDob] = useState(false);

  const personalLogs = assessments
    .filter((a) => a.st_id.trim() === member.st_id.trim())
    .sort((a, b) => b.date_time.localeCompare(a.date_time));

  const latest = personalLogs[0];
  const latestResult = latest ? interpretScore(latest.total_score) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="rounded-2xl border border-indigo-100 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-indigo-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-sky-100 to-violet-100 text-violet-700">
              <UserCheck className="h-7 w-7" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-violet-700 tabular-nums">
                รหัสนักศึกษา {member.st_id}
              </p>
              <h1 className="mt-0.5 text-xl font-bold text-slate-900 sm:text-2xl">
                {member.prefix}
                {member.name} {member.lname}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogoutStudent}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
          >
            <LogOut className="h-4 w-4" />
            <span>ออกจากระบบนักศึกษา</span>
          </button>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">คำนำหน้าชื่อ</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {member.prefix}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">ชื่อ - นามสกุล</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {member.name} {member.lname}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              <span>อีเมล</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900 break-all">
              {member.email}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <BookOpen className="h-3.5 w-3.5" />
              <span>หลักสูตร / สาขาวิชา</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {member.course}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              วันเดือนปีเกิด (รหัสผ่าน 8 หลัก)
            </dt>
            <dd className="mt-1 flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {showDob ? member.dob : '••••••••'}
              </span>
              <button
                type="button"
                onClick={() => setShowDob((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
              >
                {showDob ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>ซ่อน</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>แสดง</span>
                  </>
                )}
              </button>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              จำนวนการประเมินทั้งหมด
            </dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {personalLogs.length} ครั้ง
            </dd>
          </div>
        </dl>

        {latest && latestResult && (
          <div
            className={`mt-6 rounded-xl border p-4 ${latestResult.bgClass} ${latestResult.borderClass}`}
          >
            <p className="text-xs font-medium text-slate-600">
              ผลประเมินครั้งล่าสุด ({latest.date_time})
            </p>
            <p className={`mt-1 text-sm font-bold ${latestResult.textClass}`}>
              {latestResult.emoji} {latest.total_score} / 28 คะแนน ·{' '}
              {latestResult.title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
