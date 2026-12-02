import React from 'react';
import { GraduationCap, MoonStar } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-sky-200/80 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MoonStar className="h-4 w-4 text-sky-500" />
              <span>SleepCare ISI · ระบบแบบประเมินปัญหาการนอนหลับ</span>
            </div>
            <p className="text-xs text-slate-500">
              ประยุกต์ใช้เกณฑ์ Insomnia Severity Index (7 ข้อ · คะแนนเต็ม 28 คะแนน)
            </p>
          </div>

          <div className="rounded-xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-purple-50 px-5 py-4 shadow-sm shadow-sky-200/30">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-700">
              <GraduationCap className="h-4 w-4 text-sky-500" />
              <span>พัฒนาโดย</span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 sm:gap-6">
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-mono text-xs font-semibold text-sky-600 tabular-nums">
                  68208103019
                </span>
                <span className="font-medium text-slate-900">
                  นะดีเราะฮ์ มูดอ
                </span>
              </div>
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-mono text-xs font-semibold text-purple-600 tabular-nums">
                  68208103022
                </span>
                <span className="font-medium text-slate-900">
                  นุสรา รัศมีศาสน์
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
