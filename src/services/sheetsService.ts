import { AssessmentLog, Member, SheetSchemaInfo } from '../types';

export const SPREADSHEET_ID = '1Fg-IkIfElGwTjCwgIk5iqbcZpMenNDU_cVmkPO8IW38';

export const MEMBER_HEADERS = [
  'st_id',
  'prefix',
  'name',
  'lname',
  'dob',
  'email',
  'course',
];

export const ASSESSMENT_HEADERS = [
  'log_id',
  'st_id',
  'date_time',
  'q1',
  'q2',
  'q3',
  'q4',
  'q5',
  'q6',
  'q7',
  'total_score',
  'result_text',
];

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

function quoteSheetName(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

async function sheetsFetch(url: string, token: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheets';
    try {
      const errBody = await res.json();
      if (res.status === 401) {
        message = 'เซสชันการเชื่อมต่อ Google หมดอายุ กรุณาเชื่อมต่อบัญชี Google ใหม่อีกครั้ง';
      } else if (res.status === 403) {
        message =
          'บัญชี Google นี้ไม่มีสิทธิ์เข้าถึงหรือแก้ไขไฟล์ Google Sheets (ID: 1Fg-IkIfElGwTjCwgIk5iqbcZpMenNDU_cVmkPO8IW38) กรุณาตรวจสอบสิทธิ์การแชร์ไฟล์เป็น Editor';
      } else if (res.status === 404) {
        message =
          'ไม่พบไฟล์ Google Sheets ที่ระบุ หรือยังไม่ได้เปิดสิทธิ์การเข้าถึง';
      } else if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // keep default Thai message
    }
    throw new SheetsApiError(message, res.status);
  }

  return res.json();
}

export async function checkSpreadsheetSchema(
  token: string
): Promise<SheetSchemaInfo> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}?fields=properties.title,sheets.properties.title`;
  const data = await sheetsFetch(url, token);

  const titles: string[] = (data.sheets || [])
    .map((s: { properties?: { title?: string } }) => s.properties?.title || '')
    .filter(Boolean);

  const memberSheet =
    titles.find((t) => t.toLowerCase() === 'member') ||
    titles.find((t) => t.toLowerCase() === 'members') ||
    null;

  const assessmentSheet =
    titles.find((t) => t.toLowerCase() === 'assessment_log') ||
    titles.find((t) => t.toLowerCase() === 'assessment') ||
    null;

  return {
    spreadsheetTitle: data.properties?.title || 'Google Sheets',
    memberSheetTitle: memberSheet,
    assessmentSheetTitle: assessmentSheet,
    allSheetTitles: titles,
  };
}

export async function initializeMissingSheets(
  token: string,
  schema: SheetSchemaInfo
): Promise<SheetSchemaInfo> {
  const requests: Array<{ addSheet: { properties: { title: string } } }> = [];

  let memberTitle = schema.memberSheetTitle;
  let assessmentTitle = schema.assessmentSheetTitle;

  if (!memberTitle) {
    memberTitle = 'MEMBER';
    requests.push({ addSheet: { properties: { title: memberTitle } } });
  }

  if (!assessmentTitle) {
    assessmentTitle = 'ASSESSMENT_LOG';
    requests.push({ addSheet: { properties: { title: assessmentTitle } } });
  }

  if (requests.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }

  // Ensure header rows exist on newly created sheets (or empty sheets)
  if (!schema.memberSheetTitle && memberTitle) {
    await ensureHeaderRow(token, memberTitle, MEMBER_HEADERS);
  }
  if (!schema.assessmentSheetTitle && assessmentTitle) {
    await ensureHeaderRow(token, assessmentTitle, ASSESSMENT_HEADERS);
  }

  return checkSpreadsheetSchema(token);
}

async function ensureHeaderRow(
  token: string,
  sheetTitle: string,
  headers: string[]
): Promise<void> {
  const range = encodeURIComponent(`${quoteSheetName(sheetTitle)}!A1:Z1`);
  const existing = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}`,
    token
  );

  if (!existing.values || existing.values.length === 0 || existing.values[0].length === 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}?valueInputOption=RAW`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({
          values: [headers],
        }),
      }
    );
  }
}

export async function fetchMembers(
  token: string,
  sheetTitle: string
): Promise<Member[]> {
  const range = encodeURIComponent(`${quoteSheetName(sheetTitle)}!A:G`);
  const data = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}`,
    token
  );

  const rows: string[][] = data.values || [];
  if (rows.length === 0) return [];

  const firstRowLower = rows[0].map((c) => String(c || '').trim().toLowerCase());
  const hasHeader = firstRowLower.includes('st_id');

  const dataRows = hasHeader ? rows.slice(1) : rows;
  const idxMap = hasHeader
    ? {
        st_id: firstRowLower.indexOf('st_id'),
        prefix: firstRowLower.indexOf('prefix'),
        name: firstRowLower.indexOf('name'),
        lname: firstRowLower.indexOf('lname'),
        dob: firstRowLower.indexOf('dob'),
        email: firstRowLower.indexOf('email'),
        course: firstRowLower.indexOf('course'),
      }
    : {
        st_id: 0,
        prefix: 1,
        name: 2,
        lname: 3,
        dob: 4,
        email: 5,
        course: 6,
      };

  const getCol = (row: string[], idx: number, fallbackIdx: number) => {
    const i = idx >= 0 ? idx : fallbackIdx;
    return String(row[i] ?? '').trim();
  };

  return dataRows
    .filter((row) => row.length > 0 && getCol(row, idxMap.st_id, 0) !== '')
    .map((row) => ({
      st_id: getCol(row, idxMap.st_id, 0),
      prefix: getCol(row, idxMap.prefix, 1),
      name: getCol(row, idxMap.name, 2),
      lname: getCol(row, idxMap.lname, 3),
      dob: getCol(row, idxMap.dob, 4),
      email: getCol(row, idxMap.email, 5),
      course: getCol(row, idxMap.course, 6),
    }));
}

export async function registerMember(
  token: string,
  sheetTitle: string,
  member: Member
): Promise<void> {
  await ensureHeaderRow(token, sheetTitle, MEMBER_HEADERS);

  const existing = await fetchMembers(token, sheetTitle);
  const duplicate = existing.find(
    (m) => m.st_id.trim() === member.st_id.trim()
  );
  if (duplicate) {
    throw new Error(
      `รหัสนักศึกษา "${member.st_id}" มีอยู่ในระบบแล้ว กรุณาเข้าสู่ระบบหรือตรวจสอบรหัสอีกครั้ง`
    );
  }

  const range = encodeURIComponent(`${quoteSheetName(sheetTitle)}!A:G`);
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            member.st_id.trim(),
            member.prefix.trim(),
            member.name.trim(),
            member.lname.trim(),
            member.dob.trim(),
            member.email.trim(),
            member.course.trim(),
          ],
        ],
      }),
    }
  );
}

export async function fetchAssessments(
  token: string,
  sheetTitle: string
): Promise<AssessmentLog[]> {
  const range = encodeURIComponent(`${quoteSheetName(sheetTitle)}!A:L`);
  const data = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}`,
    token
  );

  const rows: string[][] = data.values || [];
  if (rows.length === 0) return [];

  const firstRowLower = rows[0].map((c) => String(c || '').trim().toLowerCase());
  const hasHeader =
    firstRowLower.includes('log_id') || firstRowLower.includes('st_id');
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const col = (name: string, fallback: number) => {
    if (!hasHeader) return fallback;
    const i = firstRowLower.indexOf(name);
    return i >= 0 ? i : fallback;
  };

  const idx = {
    log_id: col('log_id', 0),
    st_id: col('st_id', 1),
    date_time: col('date_time', 2),
    q1: col('q1', 3),
    q2: col('q2', 4),
    q3: col('q3', 5),
    q4: col('q4', 6),
    q5: col('q5', 7),
    q6: col('q6', 8),
    q7: col('q7', 9),
    total_score: col('total_score', 10),
    result_text: col('result_text', 11),
  };

  const toNum = (row: string[], i: number) => {
    const n = Number(row[i]);
    return Number.isFinite(n) ? n : 0;
  };

  return dataRows
    .filter(
      (row) =>
        row.length > 0 &&
        String(row[idx.st_id] ?? '').trim() !== '' &&
        String(row[idx.log_id] ?? '').trim() !== ''
    )
    .map((row) => ({
      log_id: String(row[idx.log_id] ?? '').trim(),
      st_id: String(row[idx.st_id] ?? '').trim(),
      date_time: String(row[idx.date_time] ?? '').trim(),
      q1: toNum(row, idx.q1),
      q2: toNum(row, idx.q2),
      q3: toNum(row, idx.q3),
      q4: toNum(row, idx.q4),
      q5: toNum(row, idx.q5),
      q6: toNum(row, idx.q6),
      q7: toNum(row, idx.q7),
      total_score: toNum(row, idx.total_score),
      result_text: String(row[idx.result_text] ?? '').trim(),
    }));
}

export async function saveAssessment(
  token: string,
  sheetTitle: string,
  log: AssessmentLog
): Promise<void> {
  await ensureHeaderRow(token, sheetTitle, ASSESSMENT_HEADERS);

  const range = encodeURIComponent(`${quoteSheetName(sheetTitle)}!A:L`);
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            log.log_id,
            log.st_id,
            log.date_time,
            log.q1,
            log.q2,
            log.q3,
            log.q4,
            log.q5,
            log.q6,
            log.q7,
            log.total_score,
            log.result_text,
          ],
        ],
      }),
    }
  );
}
