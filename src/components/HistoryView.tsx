import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ClipboardPlus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react';
import { AssessmentLog, Member, SeverityLevel } from '../types';
import {
  ISI_QUESTIONS,
  getSeverityLevelFromScore,
  interpretScore,
} from '../data/isiAssessment';

interface HistoryViewProps {
  member: Member;
  assessments: AssessmentLog[];
  isLoading: boolean;
  onRefresh: () => void;
  onStartAssessment: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  member,
  assessments,
  isLoading,
  onRefresh,
  onStartAssessment,
}) => {
  const [filterLevel, setFilterLevel] = useState<'all' | SeverityLevel>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const personalLogs = useMemo(() => {
    return assessments
      .filter((a) => a.st_id.trim() === member.st_id.trim())
      .sort((a, b) => b.date_time.localeCompare(a.date_time));
  }, [assessments, member.st_id]);

  const filteredLogs = useMemo(() => {
    if (filterLevel === 'all') return personalLogs;
    return personalLogs.filter(
      (log) => getSeverityLevelFromScore(log.total_score) === filterLevel
    );
  }, [personalLogs, filterLevel]);

  const chronologicalLogs = useMemo(() => {
    return [...personalLogs].reverse();
  }, [personalLogs]);

  const stats = useMemo(() => {
    if (personalLogs.length === 0) {
      return { count: 0, latest: null, average: 0, delta: null };
    }
    const latest = personalLogs[0];
    const sum = personalLogs.reduce((acc, item) => acc + item.total_score, 0);
    const average = sum / personalLogs.length;
    const delta =
      personalLogs.length >= 2
        ? latest.total_score - personalLogs[1].total_score
        : null;
    return { count: personalLogs.length, latest, average, delta };
  }, [personalLogs]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            ประวัติการประเมินรายบุคคล · {member.prefix}
            {member.name} {member.lname} · {member.st_id}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            ประวัติการทำแบบประเมินของฉัน
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span>รีเฟรชข้อมูล</span>
          </button>
          <button
            type="button"
            onClick={onStartAssessment}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:from-sky-600 hover:to-violet-700"
          >
            <ClipboardPlus className="h-4 w-4" />
            <span>ทำแบบประเมินใหม่</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">จำนวนครั้งที่ประเมิน</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.count} <span className="text-sm font-normal text-slate-500">ครั้ง</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">คะแนนครั้งล่าสุด</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.latest ? `${stats.latest.total_score} / 28` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">คะแนนเฉลี่ยส่วนตัว</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.count > 0 ? stats.average.toFixed(1) : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">เทียบกับครั้งก่อนหน้า</p>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold tabular-nums">
            {stats.delta === null ? (
              <span className="text-slate-400">—</span>
            ) : stats.delta < 0 ? (
              <span className="flex items-center gap-1 text-emerald-700">
                <TrendingDown className="h-4 w-4" />
                {stats.delta} (ดีขึ้น)
              </span>
            ) : stats.delta > 0 ? (
              <span className="flex items-center gap-1 text-rose-700">
                <TrendingUp className="h-4 w-4" />+{stats.delta} (เพิ่มขึ้น)
              </span>
            ) : (
              <span className="flex items-center gap-1 text-slate-600">
                <Minus className="h-4 w-4" />0 (คงที่)
              </span>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
          <div className="h-40 w-full animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : personalLogs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-4xl" aria-hidden="true">
            🌙
          </p>
          <h2 className="mt-3 text-lg font-semibold text-slate-900">
            ยังไม่มีประวัติการทำแบบประเมิน
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            เมื่อคุณทำแบบประเมินปัญหาการนอนหลับครั้งแรกแล้ว
            ผลคะแนนและแนวโน้มการเปลี่ยนแปลงจะแสดงที่นี่โดยอัตโนมัติ
          </p>
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:from-sky-600 hover:to-violet-700"
          >
            <ClipboardPlus className="h-4 w-4" />
            <span>เริ่มทำแบบประเมินครั้งแรก</span>
          </button>
        </div>
      ) : (
        <>
          {/* Trend Chart */}
          {chronologicalLogs.length >= 1 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    กราฟแนวโน้มคะแนนการนอนหลับ
                  </h2>
                  <p className="text-xs text-slate-500">
                    แสดงการเปลี่ยนแปลงของคะแนนรวม (0–28) ตามลำดับเวลา
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  คะแนนต่ำ = สุขภาพการนอนดีกว่า
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <TrendLineSvg logs={chronologicalLogs} />
              </div>
            </div>
          )}

          {/* Filter & History Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                รายการประวัติทั้งหมด ({filteredLogs.length})
              </h2>
              <div
                className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1"
                role="group"
                aria-label="กรองตามระดับความรุนแรง"
              >
                {(
                  [
                    { key: 'all', label: 'ทั้งหมด' },
                    { key: 'normal', label: 'ปกติ' },
                    { key: 'mild', label: 'เล็กน้อย' },
                    { key: 'moderate', label: 'ปานกลาง' },
                    { key: 'severe', label: 'รุนแรง' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterLevel(tab.key)}
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      filterLevel === tab.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  ไม่พบประวัติการประเมินในระดับที่เลือก
                </p>
              ) : (
                filteredLogs.map((log) => {
                  const res = interpretScore(log.total_score);
                  const isExpanded = expandedId === log.log_id;
                  return (
                    <div key={log.log_id} className="py-4 first:pt-2 last:pb-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : log.log_id)
                        }
                        className="flex w-full flex-col gap-3 text-left sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3.5">
                          <span
                            className="mt-0.5 text-2xl leading-none"
                            aria-hidden="true"
                          >
                            {res.emoji}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {log.result_text || res.title}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                              {log.date_time} · {log.log_id}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <span
                            className={`text-sm font-bold font-mono tabular-nums ${res.textClass}`}
                          >
                            {log.total_score} / 28 คะแนน
                          </span>
                          <span className="rounded-md border border-slate-200 p-1.5 text-slate-500">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {ISI_QUESTIONS.map((q) => (
                              <div
                                key={q.key}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="text-slate-600">
                                  {q.number}. {q.text}
                                </span>
                                <span className="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">
                                  {log[q.key]} / 4
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-3 border-t border-slate-200 pt-3 text-xs text-slate-700">
                            <span className="font-semibold">คำแนะนำ: </span>
                            {res.actionNote}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const TrendLineSvg: React.FC<{ logs: AssessmentLog[] }> = ({ logs }) => {
  const width = 680;
  const height = 210;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 16;
  const padBottom = 34;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const yForScore = (score: number) =>
    padTop + innerH - (Math.min(28, Math.max(0, score)) / 28) * innerH;

  const xForIndex = (i: number) => {
    if (logs.length === 1) return padLeft + innerW / 2;
    return padLeft + (i / (logs.length - 1)) * innerW;
  };

  const points = logs.map((log, i) => ({
    x: xForIndex(i),
    y: yForScore(log.total_score),
    log,
  }));

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-52 w-full min-w-[420px]"
      role="img"
      aria-label="กราฟแสดงแนวโน้มคะแนนการนอนหลับ"
    >
      {/* Severity Zone Background Bands */}
      <rect
        x={padLeft}
        y={yForScore(28)}
        width={innerW}
        height={yForScore(21.5) - yForScore(28)}
        fill="#fef2f2"
      />
      <rect
        x={padLeft}
        y={yForScore(21.5)}
        width={innerW}
        height={yForScore(14.5) - yForScore(21.5)}
        fill="#fff7ed"
      />
      <rect
        x={padLeft}
        y={yForScore(14.5)}
        width={innerW}
        height={yForScore(7.5) - yForScore(14.5)}
        fill="#fffbeb"
      />
      <rect
        x={padLeft}
        y={yForScore(7.5)}
        width={innerW}
        height={yForScore(0) - yForScore(7.5)}
        fill="#ecfdf5"
      />

      {/* Horizontal Grid Lines */}
      {[0, 7, 14, 21, 28].map((tick) => {
        const y = yForScore(tick);
        return (
          <g key={tick}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#cbd5e1"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={padLeft - 8}
              y={y + 4}
              textAnchor="end"
              className="fill-slate-500 font-mono text-[10px]"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* Trend Line */}
      {points.length > 1 && (
        <polyline
          fill="none"
          stroke="#7c3aed"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polylinePoints}
        />
      )}

      {/* Data Points */}
      {points.map((p, idx) => {
        const res = interpretScore(p.log.total_score);
        return (
          <g key={p.log.log_id}>
            <circle
              cx={p.x}
              cy={p.y}
              r={5}
              fill={res.colorHex}
              stroke="#ffffff"
              strokeWidth={2}
            />
            <text
              x={p.x}
              y={p.y - 10}
              textAnchor="middle"
              className="fill-slate-900 font-mono text-[11px] font-semibold"
            >
              {p.log.total_score}
            </text>
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px]"
            >
              #{idx + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
