/** 업로드한 파일(xlsx · xls · csv)을 2차원 배열 표로 읽는다. 모든 처리는 브라우저 안에서만 한다. */
import * as XLSX from "xlsx";

export interface SheetTable {
  name: string;
  rows: unknown[][];
}

function isZip(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 4));
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

/** CSV 인코딩이 UTF-8 이 아니면(엑셀 기본 저장) EUC-KR 로 다시 읽는다. */
export function decodeText(buffer: ArrayBuffer): string {
  try {
    const utf8 = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return utf8.replace(/^\ufeff/, "");
  } catch {
    try {
      return new TextDecoder("euc-kr").decode(buffer).replace(/^\ufeff/, "");
    } catch {
      return new TextDecoder("utf-8").decode(buffer).replace(/^\ufeff/, "");
    }
  }
}

function sheetToRows(sheet: XLSX.WorkSheet): unknown[][] {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: true,
  });
  // 완전히 빈 꼬리 줄은 잘라 낸다.
  let last = rows.length - 1;
  while (last >= 0 && (rows[last] ?? []).every((cell) => cell === null || String(cell).trim() === "")) {
    last -= 1;
  }
  return rows.slice(0, last + 1).map((row) => (Array.isArray(row) ? row : []));
}

export function readTablesFromArrayBuffer(fileName: string, buffer: ArrayBuffer): SheetTable[] {
  const book = XLSX.read(new Uint8Array(buffer), { type: "array", cellDates: false, raw: true });
  return book.SheetNames.map((name) => ({
    name,
    rows: sheetToRows(book.Sheets[name]),
  }));
}

export function readTablesFromText(fileName: string, text: string): SheetTable[] {
  const book = XLSX.read(text, { type: "string", raw: true });
  return book.SheetNames.map((name) => ({
    name: name === "Sheet1" ? fileName.replace(/\.[^.]+$/, "") : name,
    rows: sheetToRows(book.Sheets[name]),
  }));
}

/** 파일 하나를 표 목록으로 읽는다. */
export async function readFileTables(file: File): Promise<SheetTable[]> {
  const buffer = await file.arrayBuffer();
  const lower = file.name.toLowerCase();
  const looksCsv = lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".tsv");

  if (looksCsv && !isZip(buffer)) {
    return readTablesFromText(file.name, decodeText(buffer));
  }
  return readTablesFromArrayBuffer(file.name, buffer);
}

/** 표 목록 중 거래 줄이 가장 많이 잡히는 시트를 고른다. */
export function pickBestSheet(
  tables: SheetTable[],
  parse: (rows: unknown[][], name: string) => { rows: unknown[]; failed: boolean },
): number {
  let bestIndex = 0;
  let bestCount = -1;
  tables.forEach((table, index) => {
    const result = parse(table.rows, table.name);
    const score = result.failed ? -1 : result.rows.length;
    if (score > bestCount) {
      bestCount = score;
      bestIndex = index;
    }
  });
  return bestIndex;
}
