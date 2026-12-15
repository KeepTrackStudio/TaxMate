/**
 * public/samples/*.xlsx, *.csv 를 샘플 데이터(sample.ts)에서 만든다.
 * 실행: npm run samples
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as XLSX from "xlsx";

import { quoteCsvCell } from "../src/lib/export-ledger";
import { SAMPLE_FILES } from "../src/lib/sample";
import { SAMPLE_FILES_EN } from "../src/lib/sample-en";

const outDir = join(process.cwd(), "public", "samples");
mkdirSync(outDir, { recursive: true });

for (const sample of [...SAMPLE_FILES, ...SAMPLE_FILES_EN]) {
  const path = join(outDir, sample.fileName);

  if (sample.mode === "csv") {
    const body = sample.rows
      .map((row) => row.map((cell) => quoteCsvCell(cell as string | number)).join(","))
      .join("\r\n");
    writeFileSync(path, `\ufeff${body}\r\n`, "utf8");
    console.log(`만듦 ${path}`);
    continue;
  }

  const sheet = XLSX.utils.aoa_to_sheet(sample.rows);
  sheet["!cols"] = [{ wch: 12 }, { wch: 24 }, { wch: 16 }, { wch: 26 }, { wch: 13 }, { wch: 11 }, { wch: 13 }, { wch: 14 }, { wch: 14 }];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, sample.sheet);
  const buffer = XLSX.write(book, { bookType: "xlsx", type: "buffer" }) as Buffer;
  writeFileSync(path, buffer);
  console.log(`만듦 ${path}`);
}
