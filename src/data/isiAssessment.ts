import { AssessmentScores, InterpretationResult, SeverityLevel } from '../types';

export interface IsiQuestion {
  key: keyof AssessmentScores;
  number: number;
  text: string;
  helper: string;
  options: {
    value: number;
    label: string;
  }[];
}

export const ISI_QUESTIONS: IsiQuestion[] = [
  {
    key: 'q1',
    number: 1,
    text: 'คุณหลับยากหรือไม่',
    helper: 'ประเมินความยากลำบากในการเริ่มต้นนอนหลับในช่วง 2 สัปดาห์ที่ผ่านมา',
    options: [
      { value: 0, label: 'ไม่มีปัญหา' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
  {
    key: 'q2',
    number: 2,
    text: 'นอนหลับ ๆ ตื่น ๆ หรือไม่',
    helper: 'ประเมินการตื่นกลางดึกหรือการนอนหลับไม่ต่อเนื่องตลอดคืน',
    options: [
      { value: 0, label: 'ไม่มีปัญหา' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
  {
    key: 'q3',
    number: 3,
    text: 'คุณตื่นเช้ากว่าที่ต้องการไหม',
    helper: 'ตื่นเร็วกว่าเวลาที่ตั้งใจไว้แล้วไม่สามารถกลับไปนอนหลับต่อได้',
    options: [
      { value: 0, label: 'ไม่มีปัญหา' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
  {
    key: 'q4',
    number: 4,
    text: 'คุณพอใจการนอนหลับของคุณมากแค่ไหน',
    helper: 'ระดับ 0 หมายถึง พอใจมาก และระดับ 4 หมายถึง ไม่พอใจมาก (รุนแรงมาก)',
    options: [
      { value: 0, label: 'พอใจมาก' },
      { value: 1, label: 'พอใจเล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'ไม่พอใจ (รุนแรง)' },
      { value: 4, label: 'ไม่พอใจมาก (รุนแรงมาก)' },
    ],
  },
  {
    key: 'q5',
    number: 5,
    text: 'คิดว่าคนอื่นสังเกตเห็นไหมว่าคุณมีปัญหาการนอน',
    helper: 'เช่น ดูอ่อนเพลีย ง่วงซึม หรือมีผลต่ออารมณ์และคุณภาพชีวิตในสายตาคนรอบข้าง',
    options: [
      { value: 0, label: 'ไม่เห็นเลย' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
  {
    key: 'q6',
    number: 6,
    text: 'คุณกังวลเรื่องการนอนมากแค่ไหน',
    helper: 'ความเครียดหรือความวิตกกังวลเกี่ยวกับรูปแบบการนอนหลับของตนเอง',
    options: [
      { value: 0, label: 'ไม่กังวลเลย' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
  {
    key: 'q7',
    number: 7,
    text: 'คุณรู้สึกว่าปัญหาการนอนกระทบต่อชีวิตประจำวันมากแค่ไหน',
    helper: 'ผลกระทบต่อความง่วงตอนกลางวัน สมาธิ การเรียน การทำงาน หรืออารมณ์',
    options: [
      { value: 0, label: 'ไม่กระทบเลย' },
      { value: 1, label: 'เล็กน้อย' },
      { value: 2, label: 'ปานกลาง' },
      { value: 3, label: 'รุนแรง' },
      { value: 4, label: 'รุนแรงมาก' },
    ],
  },
];

export function calculateTotalScore(scores: AssessmentScores): number {
  return (
    scores.q1 +
    scores.q2 +
    scores.q3 +
    scores.q4 +
    scores.q5 +
    scores.q6 +
    scores.q7
  );
}

export function interpretScore(totalScore: number): InterpretationResult {
  if (totalScore <= 7) {
    return {
      level: 'normal',
      title: 'ไม่มีความผิดปกติของการนอนหลับ (ระดับปกติ)',
      shortLabel: 'ปกติ (0–7)',
      rangeLabel: '0 - 7 คะแนน',
      emoji: '😴',
      adviceTitle: 'คำแนะนำในการดูแลสุขภาพการนอน',
      advice: [
        'รักษาวินัยเวลาเข้านอนและตื่นนอนให้ตรงเวลาทุกวัน รวมถึงวันหยุด',
        'จัดห้องนอนให้มืด เงียบ และมีอุณหภูมิที่เหมาะสมต่อการพักผ่อน',
        'หลีกเลี่ยงเครื่องดื่มที่มีคาเฟอีนหรือมื้อหนักก่อนเข้านอนอย่างน้อย 4–6 ชั่วโมง',
      ],
      actionNote: 'สุขภาพการนอนของคุณอยู่ในเกณฑ์ดี ควรดูแลพฤติกรรมการพักผ่อนให้สม่ำเสมอต่อไป',
      colorHex: '#16A34A',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-800',
      borderClass: 'border-emerald-200',
    };
  }

  if (totalScore <= 14) {
    return {
      level: 'mild',
      title: 'มีความผิดปกติของการนอนหลับเล็กน้อย',
      shortLabel: 'เล็กน้อย (8–14)',
      rangeLabel: '8 - 14 คะแนน',
      emoji: '🥱',
      adviceTitle: 'คำแนะนำเบื้องต้นเพื่อปรับสมดุลการนอน',
      advice: [
        'งดใช้อุปกรณ์หน้าจอ (มือถือ คอมพิวเตอร์) อย่างน้อย 30–60 นาทีก่อนเข้านอน',
        'ฝึกผ่อนคลายร่างกายและจิตใจก่อนนอน เช่น หายใจเข้าออกช้า ๆ หรือฟังเสียงธรรมชาติ',
        'หากนอนไม่หลับเกิน 20 นาที ให้ลุกจากเตียงทำกิจกรรมเบา ๆ แล้วกลับมานอนเมื่อเริ่มง่วง',
      ],
      actionNote: 'แนะนำให้ปรับสุขอนามัยการนอน (Sleep Hygiene) และกลับมาประเมินติดตามผลอีกครั้งใน 2 สัปดาห์',
      colorHex: '#D97706',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-800',
      borderClass: 'border-amber-200',
    };
  }

  if (totalScore <= 21) {
    return {
      level: 'moderate',
      title: 'มีความผิดปกติของการนอนหลับระดับปานกลาง ควรปรึกษาแพทย์',
      shortLabel: 'ปานกลาง (15–21)',
      rangeLabel: '15 - 21 คะแนน',
      emoji: '😵‍💫',
      adviceTitle: 'แนวทางปฏิบัติและการปรึกษาผู้เชี่ยวชาญ',
      advice: [
        'จดบันทึกเวลานอน เวลาตื่น และสิ่งกระตุ้นที่ทำให้นอนไม่หลับในแต่ละวัน (Sleep Diary)',
        'หลีกเลี่ยงการงีบหลับระหว่างวันเกิน 20 นาที และออกกำลังกายเบา ๆ ในช่วงเช้าหรือบ่าย',
        'ควรปรึกษาแพทย์หรือหน่วยบริการสุขภาพนักศึกษา เพื่อรับคำแนะนำและประเมินสาเหตุอย่างเหมาะสม',
      ],
      actionNote: 'ปัญหาการนอนระดับปานกลางอาจส่งผลต่อสมาธิและการเรียน ควรนัดหมายปรึกษาแพทย์',
      colorHex: '#EA580C',
      bgClass: 'bg-orange-50',
      textClass: 'text-orange-800',
      borderClass: 'border-orange-200',
    };
  }

  return {
    level: 'severe',
    title: 'มีความผิดปกติของการนอนหลับระดับรุนแรง ควรพบแพทย์เพื่อรับการรักษา',
    shortLabel: 'รุนแรง (22–28)',
    rangeLabel: '22 - 28 คะแนน',
    emoji: '🚨',
    adviceTitle: 'ข้อแนะนำเร่งด่วนด้านสุขภาพ',
    advice: [
      'ควรเข้าพบแพทย์โดยเร็วเพื่อรับการตรวจวินิจฉัยและวางแผนการรักษาอย่างตรงจุด',
      'ไม่ควรซื้อยานอนหลับหรือยาคลายกังวลมารับประทานเองโดยไม่ได้รับคำแนะนำจากแพทย์',
      'แจ้งอาจารย์ที่ปรึกษาหรือคนใกล้ชิดหากอาการนอนไม่หลับกระทบต่อการใช้ชีวิตประจำวันหรือความปลอดภัย',
    ],
    actionNote: 'พบภาวะรบกวนการนอนหลับระดับรุนแรง แนะนำให้พบแพทย์เพื่อรับการรักษาทันที',
    colorHex: '#DC2626',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-800',
    borderClass: 'border-rose-200',
  };
}

export function getSeverityLevelFromScore(score: number): SeverityLevel {
  if (score <= 7) return 'normal';
  if (score <= 14) return 'mild';
  if (score <= 21) return 'moderate';
  return 'severe';
}
