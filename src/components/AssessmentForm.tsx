import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  History,
  BarChart3,
} from 'lucide-react';
import {
  AssessmentLog,
  AssessmentScores,
  Member,
} from '../types';
import {
  ISI_QUESTIONS,
  calculateTotalScore,
  interpretScore,
} from '../data/isiAssessment';
import { ConfirmModal } from './ConfirmModal';

interface AssessmentFormProps {
  member: Member;
  onSaveAssessment: (log: AssessmentLog) => Promise<void>;
  onNavigateHistory: () => void;
  onNavigateDashboard: () => void;
}

type PartialScores = Partial<Record<keyof AssessmentScores, number>>;

function formatDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

function generateLogId(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ISI-${stamp}-${rand}`;
}

export const AssessmentForm: React.FC<AssessmentFormProps> = ({
  member,
  onSaveAssessment,
  onNavigateHistory,
  onNavigateDashboard,
}) => {
  const [answers, setAnswers] = useState<PartialScores>({});
  const [missingKeys, setMissingKeys] = useState<(keyof AssessmentScores)[]>(
    []
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [completedLog, setCompletedLog] = useState<AssessmentLog | null>(null);

  const answeredCount = Object.keys(answers).length;

  const handleSelectOption = (key: keyof AssessmentScores, value: number) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setMissingKeys((prev) => prev.filter((k) => k !== key));
    setValidationError(null);
  };

  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    const missing = ISI_QUESTIONS.filter(
      (q) => answers[q.key] === undefined
    ).map((q) => q.key);

    if (missing.length > 0) {
      setMissingKeys(missing);
      setValidationError(
        `กรุณาตอบแบบประเมินให้ครบทั้ง 7 ข้อ (ยังขาดอีก ${missing.length} ข้อ)`
      );
      const el = document.getElementById(`question-${missing[0]}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmSave = async () => {
    const scores: AssessmentScores = {
      q1: answers.q1 ?? 0,
      q2: answers.q2 ?? 0,
      q3: answers.q3 ?? 0,
      q4: answers.q4 ?? 0,
      q5: answers.q5 ?? 0,
      q6: answers.q6 ?? 0,
      q7: answers.q7 ?? 0,
    };

    const total = calculateTotalScore(scores);
    const interpretation = interpretScore(total);
    const now = new Date();

    const log: AssessmentLog = {
      log_id: generateLogId(now),
      st_id: member.st_id,
      date_time: formatDateTime(now),
      ...scores,
      total_score: total,
      result_text: interpretation.title,
    };

    setIsSaving(true);
    setSubmitError(null);
    try {
      await onSaveAssessment(log);
      setShowConfirmModal(false);
      setCompletedLog(log);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'เกิดข้อผิดพลาดในการบันทึกผลลง Google Sheets กรุณาลองใหม่'
      );
      setShowConfirmModal(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForm = () => {
    setAnswers({});
    setMissingKeys([]);
    setValidationError(null);
    setSubmitError(null);
    setCompletedLog(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (completedLog) {
    const result = interpretScore(completedLog.total_score);
    const percentage = Math.min(
      100,
      Math.max(0, (completedLog.total_score / 28) * 100)
    );

    return (
      <div className="mx-auto max-w-4xl space-y-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span className="font-medium">
              บันทึกผลการประเมินลง Google Sheets เรียบร้อยแล้ว
            </span>
          </div>
          <span className="font-mono text-xs text-emerald-700 tabular-nums">
            {completedLog.log_id} · {completedLog.date_time}
          </span>
        </div>

        {/* Visual Result Hero Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-5">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border text-5xl ${result.bgClass} ${result.borderClass}`}
                aria-hidden="true"
              >
                {result.emoji}
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500">
                  ผลการแปรคะแนนอัตโนมัติ · {member.prefix}
                  {member.name} {member.lname}
                </p>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl [text-wrap:balance]">
                  {result.title}
                </h2>
                <p className={`text-sm font-semibold ${result.textClass}`}>
                  เกณฑ์ระดับ: {result.rangeLabel}
                </p>
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-6 py-4 text-center sm:min-w-[160px]">
              <p className="text-xs font-medium text-slate-500">คะแนนรวม</p>
              <p className="mt-1 font-mono text-4xl font-bold text-slate-900 tabular-nums">
                {completedLog.total_score}
                <span className="text-lg font-medium text-slate-400"> / 28</span>
              </p>
            </div>
          </div>

          {/* 4-Zone Visual Meter */}
          <div className="mt-8 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>ระดับความรุนแรงของปัญหาการนอนหลับ</span>
              <span className="font-mono tabular-nums">
                {completedLog.total_score} / 28 คะแนน
              </span>
            </div>
            <div className="relative pt-3">
              <div
                className="absolute top-0 -translate-x-1/2 transition-all duration-300"
                style={{ left: `${percentage}%` }}
              >
                <div className="h-3 w-3 rotate-45 border-r-2 border-b-2 border-slate-900 bg-slate-900" />
              </div>
              <div className="grid h-3.5 grid-cols-4 overflow-hidden rounded-lg border border-slate-200">
                <div className="bg-emerald-500" title="0-7 ปกติ" />
                <div className="bg-amber-400" title="8-14 เล็กน้อย" />
                <div className="bg-orange-500" title="15-21 ปานกลาง" />
                <div className="bg-rose-600" title="22-28 รุนแรง" />
              </div>
              <div className="mt-1.5 grid grid-cols-4 text-[11px] font-medium text-slate-500 tabular-nums">
                <span>0–7 ปกติ</span>
                <span className="text-center">8–14 เล็กน้อย</span>
                <span className="text-center">15–21 ปานกลาง</span>
                <span className="text-right">22–28 รุนแรง</span>
              </div>
            </div>
          </div>

          {/* Advice Section */}
          <div
            className={`mt-8 rounded-xl border p-5 sm:p-6 ${result.bgClass} ${result.borderClass}`}
          >
            <h3 className={`text-base font-bold ${result.textClass}`}>
              {result.adviceTitle}
            </h3>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {result.actionNote}
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-800">
              {result.advice.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-700" />
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Per-question Breakdown */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              สรุปคะแนนรายข้อ (ข้อ 1 – ข้อ 7)
            </h3>
            <div className="mt-4 space-y-3">
              {ISI_QUESTIONS.map((q) => {
                const score = completedLog[q.key];
                const barWidth = (score / 4) * 100;
                return (
                  <div key={q.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-4 text-xs sm:text-sm">
                      <span className="text-slate-700">
                        <span className="font-mono font-semibold text-slate-500 tabular-nums">
                          {q.number}.
                        </span>{' '}
                        {q.text}
                      </span>
                      <span className="shrink-0 font-mono font-semibold text-slate-900 tabular-nums">
                        {score} / 4
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-md bg-sky-100">
                      <div
                        className="h-full rounded-md bg-gradient-to-r from-sky-400 via-blue-500 to-purple-500 transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-sky-100 pt-6">
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-400 via-blue-500 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sky-500/25 transition-all hover:from-sky-500 hover:via-blue-600 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              <RotateCcw className="h-4 w-4" />
              <span>ทำแบบประเมินอีกครั้ง</span>
            </button>
            <button
              type="button"
              onClick={onNavigateHistory}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <History className="h-4 w-4" />
              <span>ดูประวัติรายบุคคล</span>
            </button>
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <BarChart3 className="h-4 w-4" />
              <span>แดชบอร์ดสถิติ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4">
      {/* Header Summary Bar */}
      <div className="rounded-2xl border border-sky-200 bg-white/95 p-6 shadow-sm shadow-sky-200/40">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-purple-700">
              ผู้ทำแบบประเมิน · {member.prefix}
              {member.name} {member.lname} · รหัส {member.st_id}
            </p>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              แบบประเมินปัญหาการนอนหลับ (7 ข้อ)
            </h1>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              โปรดเลือกคำตอบที่ตรงกับอาการของคุณมากที่สุดในช่วง 2 สัปดาห์ที่ผ่านมา
              (0 = ไม่มีปัญหา / พอใจมาก, 4 = รุนแรงมาก)
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-sky-200 bg-gradient-to-br from-sky-100/80 to-purple-100/80 px-5 py-3 text-left sm:text-right">
            <p className="text-xs font-medium text-slate-600">ความคืบหน้า</p>
            <p className="mt-0.5 font-mono text-xl font-bold text-purple-700 tabular-nums">
              {answeredCount} / 7 ข้อ
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-md bg-sky-100">
          <div
            className="h-full rounded-md bg-gradient-to-r from-sky-400 via-blue-500 to-purple-500 transition-all duration-200"
            style={{ width: `${(answeredCount / 7) * 100}%` }}
          />
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handlePreSubmit} className="space-y-4">
        {ISI_QUESTIONS.map((question) => {
          const selectedValue = answers[question.key];
          const isMissing = missingKeys.includes(question.key);

          return (
            <div
              key={question.key}
              id={`question-${question.key}`}
              className={`rounded-2xl border bg-gradient-to-br from-sky-50 via-white to-purple-50/90 p-5 shadow-sm shadow-sky-200/40 transition-all sm:p-6 ${
                isMissing
                  ? 'border-rose-400 ring-2 ring-rose-500/20'
                  : 'border-sky-200/90'
              }`}
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                  <span className="mr-2 font-mono text-sky-600 tabular-nums">
                    {question.number}.
                  </span>
                  {question.text}
                </h2>
                {isMissing && (
                  <span className="text-xs font-semibold text-rose-600">
                    กรุณาเลือกคำตอบข้อนี้
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                {question.helper}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
                {question.options.map((opt) => {
                  const isSelected = selectedValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        handleSelectOption(question.key, opt.value)
                      }
                      aria-pressed={isSelected}
                      className={`flex min-h-[48px] flex-row items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all sm:flex-col sm:justify-center sm:text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                        isSelected
                          ? 'border-transparent bg-gradient-to-r from-sky-500 via-blue-500 to-purple-600 text-white shadow-md shadow-sky-500/25 ring-2 ring-purple-300'
                          : 'border-sky-200 bg-white/95 text-slate-700 hover:border-purple-300 hover:bg-purple-50/60'
                      }`}
                    >
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          isSelected ? 'text-sky-100' : 'text-sky-600'
                        }`}
                      >
                        ระดับ {opt.value}
                      </span>
                      <span className="text-xs font-medium leading-tight">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="flex flex-col-reverse gap-3 rounded-2xl border border-sky-200 bg-white/95 p-5 shadow-sm shadow-sky-200/40 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-sky-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            <RotateCcw className="h-4 w-4 text-sky-600" />
            <span>ล้างคำตอบทั้งหมด</span>
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-sky-400 via-blue-500 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sky-500/30 transition-all hover:from-sky-500 hover:via-blue-600 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>คำนวณผลและบันทึกข้อมูล ({answeredCount}/7)</span>
          </button>
        </div>
      </form>

      <ConfirmModal
        open={showConfirmModal}
        title="ยืนยันการส่งแบบประเมินและบันทึกลง Google Sheets"
        description="ระบบจะคำนวณคะแนนรวม แปลผลอัตโนมัติ และบันทึกประวัติการประเมินครั้งนี้ลงในตาราง ASSESSMENT_LOG ของ Google Sheets"
        details={[
          `รหัสนักศึกษา: ${member.st_id}`,
          `ผู้ทำแบบประเมิน: ${member.prefix}${member.name} ${member.lname}`,
          `จำนวนข้อที่ตอบแล้ว: ${answeredCount} จาก 7 ข้อ`,
        ]}
        confirmLabel="ยืนยันและดูผลการประเมิน"
        isLoading={isSaving}
        onConfirm={handleConfirmSave}
        onCancel={() => setShowConfirmModal(false)}
      />
    </div>
  );
};
