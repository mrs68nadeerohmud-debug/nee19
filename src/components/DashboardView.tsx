import React, { useMemo } from 'react';
import { RefreshCw, Users, ClipboardList, Activity, AlertTriangle } from 'lucide-react';
import { AssessmentLog, Member, SeverityLevel } from '../types';
import {
  ISI_QUESTIONS,
  getSeverityLevelFromScore,
  interpretScore,
} from '../data/isiAssessment';

interface DashboardViewProps {
  members: Member[];
  assessments: AssessmentLog[];
  isLoading: boolean;
  onRefresh: () => void;
}

function maskStudentId(stId: string): string {
  const s = stId.trim();
  if (s.length <= 5) return s;
  return `${s.slice(0, 4)}***${s.slice(-3)}`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  members,
  assessments,
  isLoading,
  onRefresh,
}) => {
  const summary = useMemo(() => {
    const totalAssessments = assessments.length;
    const totalMembers = members.length;

    const avgScore =
      totalAssessments > 0
        ? assessments.reduce((sum, a) => sum + a.total_score, 0) /
          totalAssessments
        : 0;

    const counts: Record<SeverityLevel, number> = {
      normal: 0,
      mild: 0,
      moderate: 0,
      severe: 0,
    };

    assessments.forEach((a) => {
      const level = getSeverityLevelFromScore(a.total_score);
      counts[level] += 1;
    });

    const consultCount = counts.moderate + counts.severe;
    const consultPct =
      totalAssessments > 0 ? (consultCount / totalAssessments) * 100 : 0;

    const questionAverages = ISI_QUESTIONS.map((q) => {
      const avg =
        totalAssessments > 0
          ? assessments.reduce((sum, a) => sum + a[q.key], 0) / totalAssessments
          : 0;
      return {
        ...q,
        avg,
      };
    });

    const memberCourseMap = new Map<string, string>();
    members.forEach((m) => {
      memberCourseMap.set(m.st_id.trim(), m.course.trim() || 'ไม่ระบุสาขา');
    });

    const courseStatsMap = new Map<
      string,
      { course: string; count: number; totalScore: number }
    >();
    assessments.forEach((a) => {
      const courseName =
        memberCourseMap.get(a.st_id.trim()) || 'ไม่ระบุสาขาวิชา';
      const existing = courseStatsMap.get(courseName) || {
        course: courseName,
        count: 0,
        totalScore: 0,
      };
      existing.count += 1;
      existing.totalScore += a.total_score;
      courseStatsMap.set(courseName, existing);
    });

    const courseStats = Array.from(courseStatsMap.values())
      .map((item) => ({
        course: item.course,
        count: item.count,
        avgScore: item.totalScore / item.count,
      }))
      .sort((a, b) => b.count - a.count);

    const recentLogs = [...assessments]
      .sort((a, b) => b.date_time.localeCompare(a.date_time))
      .slice(0, 8)
      .map((a) => ({
        ...a,
        course: memberCourseMap.get(a.st_id.trim()) || '—',
      }));

    return {
      totalMembers,
      totalAssessments,
      avgScore,
      counts,
      consultCount,
      consultPct,
      questionAverages,
      courseStats,
      recentLogs,
    };
  }, [members, assessments]);

  const distributionItems: Array<{
    level: SeverityLevel;
    label: string;
    emoji: string;
    barColor: string;
    textColor: string;
    count: number;
  }> = [
    {
      level: 'normal',
      label: 'ปกติ (0–7 คะแนน)',
      emoji: '😴',
      barColor: 'bg-emerald-500',
      textColor: 'text-emerald-800',
      count: summary.counts.normal,
    },
    {
      level: 'mild',
      label: 'เล็กน้อย (8–14 คะแนน)',
      emoji: '🥱',
      barColor: 'bg-amber-400',
      textColor: 'text-amber-800',
      count: summary.counts.mild,
    },
    {
      level: 'moderate',
      label: 'ปานกลาง (15–21 คะแนน)',
      emoji: '😵‍💫',
      barColor: 'bg-orange-500',
      textColor: 'text-orange-800',
      count: summary.counts.moderate,
    },
    {
      level: 'severe',
      label: 'รุนแรง (22–28 คะแนน)',
      emoji: '🚨',
      barColor: 'bg-rose-600',
      textColor: 'text-rose-800',
      count: summary.counts.severe,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            สถิติภาพรวมจากฐานข้อมูล Google Sheets
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            แดชบอร์ดสถิติการเข้าประเมินปัญหาการนอนหลับ
          </h1>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex min-h-[40px] items-center gap-2 self-start whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>อัปเดตข้อมูลล่าสุด</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>สมาชิกที่ลงทะเบียน</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {isLoading ? '...' : summary.totalMembers}
          </p>
          <p className="mt-1 text-xs text-slate-500">นักศึกษาในระบบ (MEMBER)</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>จำนวนการประเมินทั้งหมด</span>
            <ClipboardList className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {isLoading ? '...' : summary.totalAssessments}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            บันทึกใน ASSESSMENT_LOG
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>คะแนนเฉลี่ยรวม</span>
            <Activity className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {isLoading
              ? '...'
              : summary.totalAssessments > 0
                ? summary.avgScore.toFixed(1)
                : '0.0'}
            <span className="text-base font-normal text-slate-400"> / 28</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalAssessments > 0
              ? interpretScore(Math.round(summary.avgScore)).shortLabel
              : 'ยังไม่มีข้อมูล'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>กลุ่มที่ควรปรึกษาแพทย์</span>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-orange-700 tabular-nums">
            {isLoading ? '...' : summary.consultCount}
            <span className="ml-2 text-sm font-semibold text-slate-500">
              ({summary.consultPct.toFixed(0)}%)
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            คะแนน 15–28 (ปานกลาง–รุนแรง)
          </p>
        </div>
      </div>

      {/* Distribution & Symptom Profile */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Severity Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            สัดส่วนผลการประเมินตามระดับความรุนแรง
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            จำแนกตามเกณฑ์คะแนนมาตรฐาน 4 ระดับ
          </p>

          {summary.totalAssessments === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              ยังไม่มีข้อมูลผลการประเมินในระบบ
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Stacked bar */}
              <div className="flex h-4 w-full overflow-hidden rounded-lg bg-slate-100">
                {distributionItems.map((item) => {
                  const pct = (item.count / summary.totalAssessments) * 100;
                  if (pct === 0) return null;
                  return (
                    <div
                      key={item.level}
                      className={item.barColor}
                      style={{ width: `${pct}%` }}
                      title={`${item.label}: ${item.count} ครั้ง`}
                    />
                  );
                })}
              </div>

              {/* Rows */}
              <div className="space-y-3">
                {distributionItems.map((item) => {
                  const pct = (item.count / summary.totalAssessments) * 100;
                  return (
                    <div key={item.level} className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className={`font-medium ${item.textColor}`}>
                          {item.emoji} {item.label}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {item.count} ครั้ง ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-md bg-slate-100">
                        <div
                          className={`h-full rounded-md ${item.barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Per-question Symptom Averages */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">
            ค่าเฉลี่ยคะแนนรายข้อ (Q1 – Q7)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            วิเคราะห์อาการปัญหาการนอนหลับที่พบบ่อยที่สุด (คะแนนเต็มข้อละ 4.00)
          </p>

          {summary.totalAssessments === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              ยังไม่มีข้อมูลผลการประเมินในระบบ
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {summary.questionAverages.map((q) => {
                const widthPct = (q.avg / 4) * 100;
                return (
                  <div key={q.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-4 text-xs sm:text-sm">
                      <span className="truncate text-slate-700">
                        <span className="font-mono font-semibold text-slate-500 tabular-nums">
                          ข้อ {q.number}
                        </span>{' '}
                        {q.text}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">
                        {q.avg.toFixed(2)} / 4.00
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-md bg-indigo-50">
                      <div
                        className="h-full rounded-md bg-gradient-to-r from-sky-500 to-violet-600"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Course breakdown & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Course Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            สถิติแยกตามหลักสูตร / สาขาวิชา
          </h2>
          {summary.courseStats.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ยังไม่มีข้อมูล
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-medium">หลักสูตร / สาขา</th>
                    <th className="py-2 text-right font-medium">จำนวน</th>
                    <th className="py-2 text-right font-medium">เฉลี่ย</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.courseStats.map((row) => (
                    <tr key={row.course} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-medium text-slate-800">
                        {row.course}
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums">
                        {row.count}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-violet-700 tabular-nums">
                        {row.avgScore.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Assessment Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">
            รายการประเมินล่าสุดในระบบ
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            แสดงรหัสนักศึกษาแบบปกปิดเพื่อคุ้มครองข้อมูลส่วนบุคคล
          </p>

          {summary.recentLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ยังไม่มีประวัติการประเมิน
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-medium">รหัสนักศึกษา</th>
                    <th className="py-2 font-medium">สาขาวิชา</th>
                    <th className="py-2 font-medium">วัน-เวลา</th>
                    <th className="py-2 text-right font-medium">คะแนน</th>
                    <th className="py-2 pl-3 font-medium">ผลการแปร</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.recentLogs.map((log) => {
                    const res = interpretScore(log.total_score);
                    return (
                      <tr key={log.log_id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-2 font-mono text-slate-800 tabular-nums">
                          {maskStudentId(log.st_id)}
                        </td>
                        <td className="max-w-[140px] truncate py-2.5 pr-2 text-slate-600">
                          {log.course}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-2 font-mono text-xs text-slate-500 tabular-nums">
                          {log.date_time}
                        </td>
                        <td className="whitespace-nowrap py-2.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {log.total_score}
                        </td>
                        <td
                          className={`whitespace-nowrap py-2.5 pl-3 text-xs font-semibold ${res.textClass}`}
                        >
                          {res.emoji} {res.shortLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
