/**
 * TaxMate 검증 스크립트
 *
 * 실행: npm test   (tsx tests/verify.ts)
 *
 * 1) 열 이름 자동 인식 (홈택스 자료마다 다른 이름, 위에 붙은 제목 줄)
 * 2) 값 정리 (날짜·금액·사업자등록번호)
 * 3) 샘플 파일 파싱 (xlsx / csv, 매입 / 매출 / 카드)
 * 4) 공제·불공제 분류 규칙과 사용자 토글
 * 5) 부가세 합산 (매출세액·공제·불공제·검토·납부/환급)
 * 6) xlsx / csv 왕복 내보내기
 * 7) 중복 거래 표시, 신고 기간 표시
 * 8) 소스에 한자·일본어 문자가 없는지
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import * as XLSX from "xlsx";

import { classify, effectiveStatus, flagDuplicates, PURCHASE_RULES, PURCHASE_RULES_EN } from "../src/lib/classify";
import {
  buildWorkbook,
  EXPORT_COLUMNS,
  EXPORT_COLUMNS_EN,
  ledgerToAoa,
  ledgerToCsv,
  ledgerToCsvBody,
  quoteCsvCell,
  safeFileName,
  summaryToAoa,
  workbookToArrayBuffer,
} from "../src/lib/export-ledger";
import {
  completeBizNo,
  detectColumnMap,
  detectHeaderRow,
  detectSide,
  formatBizNo,
  isValidBizNo,
  normalizeBizNo,
  parseAmount,
  parseDate,
  parseTable,
  restoreLeadingZeroBizNo,
} from "../src/lib/normalize";
import { analyzeFile, guessSide, mergeAnalyses, reanalyze } from "../src/lib/pipeline";
import { readTablesFromArrayBuffer, readTablesFromText } from "../src/lib/read-file";
import { SAMPLE_FILES } from "../src/lib/sample";
import { SAMPLE_FILES_EN } from "../src/lib/sample-en";
import { periodFromRows, summarize } from "../src/lib/summary";
import type { LedgerRow } from "../src/lib/types";

/* ---------------------------------------------------------------- */
/* 아주 작은 테스트 도구                                              */
/* ---------------------------------------------------------------- */

let passed = 0;
const failures: string[] = [];
let group = "";

function section(name: string): void {
  group = name;
  console.log(`\n■ ${name}`);
}

function check(name: string, run: () => void): void {
  try {
    run();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    failures.push(`[${group}] ${name}\n    ${message.replace(/\n/g, "\n    ")}`);
    console.log(`  ✗ ${name}`);
    console.log(`    ${message.split("\n")[0]}`);
  }
}

const won = (value: number) => value.toLocaleString("ko-KR");

/* ---------------------------------------------------------------- */
/* 1. 열 이름 자동 인식                                              */
/* ---------------------------------------------------------------- */

section("1. 열 이름 자동 인식");

check("전자세금계산서 머리글을 모두 찾는다", () => {
  const map = detectColumnMap(["작성일자", "상호", "사업자등록번호", "품목", "공급가액", "세액", "합계"]);
  assert.equal(map.date, 0);
  assert.equal(map.vendor, 1);
  assert.equal(map.bizNo, 2);
  assert.equal(map.item, 3);
  assert.equal(map.supply, 4);
  assert.equal(map.tax, 5);
  assert.equal(map.total, 6);
});

check("카드 사용내역의 다른 이름(승인일자·가맹점명·사용내역·부가세)을 알아본다", () => {
  const map = detectColumnMap(["승인일자", "가맹점명", "사업자등록번호", "사용내역", "공급가액", "부가세", "합계"]);
  assert.equal(map.date, 0);
  assert.equal(map.vendor, 1);
  assert.equal(map.item, 3);
  assert.equal(map.tax, 5);
});

check("공백·괄호가 섞인 머리글도 같은 열로 본다", () => {
  const map = detectColumnMap([" 거래 일자 ", "공급자(상호)", "사업자등록번호(공급자)", "공급가액(원)", "세액"]);
  assert.equal(map.date, 0);
  assert.equal(map.vendor, 1);
  assert.equal(map.bizNo, 2);
  assert.equal(map.supply, 3);
  assert.equal(map.tax, 4);
});

check("위에 제목 줄이 있어도 머리글 줄을 찾아낸다", () => {
  const rows = [
    ["전자세금계산서 매입 세금계산서 목록"],
    ["조회기간 : 2026-07-01 ~ 2026-09-30"],
    [],
    ["작성일자", "상호", "공급가액", "세액"],
    ["2026-07-03", "한빛", 1000, 100],
  ];
  assert.equal(detectHeaderRow(rows), 3);
});

check("머리글이 없으면 첫 줄을 머리글로 본다", () => {
  assert.equal(detectHeaderRow([["가", "나"], ["다", "라"]]), 0);
});

check("파일 이름으로 매입/매출을 구분한다", () => {
  assert.equal(guessSide("전자세금계산서_매입_2026.xlsx"), "purchase");
  assert.equal(guessSide("매출세금계산서_3분기.csv"), "sales");
  assert.equal(detectSide("매입"), "purchase");
  assert.equal(detectSide("매출"), "sales");
  assert.equal(detectSide("기타"), null);
});

/* ---------------------------------------------------------------- */
/* 2. 값 정리                                                        */
/* ---------------------------------------------------------------- */

section("2. 값 정리 (날짜·금액·사업자번호)");

check("금액: 쉼표·원·공백·괄호 음수를 처리한다", () => {
  assert.equal(parseAmount("1,234,000"), 1234000);
  assert.equal(parseAmount(" 12,000 원 "), 12000);
  assert.equal(parseAmount(45000), 45000);
  assert.equal(parseAmount("(12,000)"), -12000);
  assert.equal(parseAmount("-3,000"), -3000);
  assert.equal(parseAmount(""), null);
  assert.equal(parseAmount("금액없음"), null);
  assert.equal(parseAmount("1,200,000.4"), 1200000);
});

check("날짜: 여러 표기를 YYYY-MM-DD 로 바꾼다", () => {
  assert.equal(parseDate("2026-07-03"), "2026-07-03");
  assert.equal(parseDate("2026.7.3"), "2026-07-03");
  assert.equal(parseDate("2026/07/03 10:22:11"), "2026-07-03");
  assert.equal(parseDate("2026년 7월 3일"), "2026-07-03");
  assert.equal(parseDate("20260703"), "2026-07-03");
  assert.equal(parseDate(20260703), "2026-07-03");
  assert.equal(parseDate("26.07.03"), "2026-07-03");
  assert.equal(parseDate(new Date(2026, 6, 3)), "2026-07-03");
  assert.equal(parseDate(46206), "2026-07-03"); // 엑셀 일련번호
  assert.equal(parseDate("2026-13-03"), null);
  assert.equal(parseDate("메모"), null);
});

check("사업자등록번호: 숫자만 남기고 검증값을 확인한다", () => {
  const valid = completeBizNo("120451234");
  assert.equal(normalizeBizNo("120-45-12345"), "1204512345");
  assert.equal(formatBizNo(valid), `${valid.slice(0, 3)}-${valid.slice(3, 5)}-${valid.slice(5)}`);
  assert.equal(isValidBizNo(valid), true);
  assert.equal(isValidBizNo(`${valid.slice(0, 9)}${(Number(valid[9]) + 1) % 10}`), false);
  assert.equal(isValidBizNo("120451234"), false);
  assert.equal(isValidBizNo(""), false);
});

/* 앞자리 0이 든 사업자등록번호 (홈택스 엑셀에서 0이 날아가는 경우) */
// 완전한 10자리 번호와, 엑셀이 숫자로 읽어 앞의 0이 사라진 9자리 모습
const zeroBizNo = completeBizNo("012345678");
const zeroBizNoLost = zeroBizNo.slice(1);

check("사업자번호: 엑셀에서 앞자리 0이 잘린 9자리를 10자리로 되살린다", () => {
  assert.equal(zeroBizNo.length, 10);
  assert.equal(zeroBizNo[0], "0");
  assert.equal(zeroBizNoLost.length, 9);
  assert.equal(restoreLeadingZeroBizNo(zeroBizNoLost), zeroBizNo); // "123456783" (문자열)
  assert.equal(restoreLeadingZeroBizNo(Number(zeroBizNoLost)), zeroBizNo); // 엑셀 숫자 칸
  assert.equal(restoreLeadingZeroBizNo("012-34-56789"), "0123456789");
  assert.equal(restoreLeadingZeroBizNo("0123456789"), "0123456789");
  assert.equal(restoreLeadingZeroBizNo("1234567890"), "1234567890"); // 10자리는 그대로
  assert.equal(restoreLeadingZeroBizNo(""), "");
  assert.equal(restoreLeadingZeroBizNo(null), "");
});

check("사업자번호: 되살린 번호는 표시 형식과 검증값 검사도 통과한다", () => {
  assert.equal(formatBizNo(zeroBizNoLost), `${zeroBizNo.slice(0, 3)}-${zeroBizNo.slice(3, 5)}-${zeroBizNo.slice(5)}`);
  assert.equal(isValidBizNo(zeroBizNoLost), true);
  // 0을 되살렸을 때 검증값이 틀리는 번호는 여전히 걸러낸다
  const broken = `${zeroBizNo.slice(0, 9)}${(Number(zeroBizNo[9]) + 1) % 10}`;
  assert.equal(isValidBizNo(broken.slice(1)), false);
});

check("표 파싱: 숫자 칸으로 읽힌 사업자번호도 10자리로 들어온다", () => {
  const rows = [
    ["작성일자", "상호", "사업자등록번호", "공급가액", "세액"],
    ["2026-07-03", "(주)영번상사", zeroBizNoLost, 100000, 10000],
    ["2026-07-04", "(주)영번상사", Number(zeroBizNoLost), 200000, 20000],
    ["2026-07-05", "(주)영번상사", "012-34-56789", 300000, 30000],
    ["2026-07-06", "(주)영번상사", "0123456789", 400000, 40000],
  ];
  const result = parseTable(rows, { source: "홈택스.xlsx" });
  assert.equal(result.rows.length, 4);
  assert.deepEqual(
    result.rows.map((row) => row.bizNo),
    [zeroBizNo, zeroBizNo, "0123456789", "0123456789"],
  );
  // 0을 되살린 번호는 검증값도 맞아 경고가 붙지 않는다
  assert.equal(classify(result.rows[1]).warning?.includes("사업자등록번호") ?? false, false);
});

check("CSV 파싱: 0123456789 가 숫자로 읽혀도 0을 되살린다", () => {
  const csv = [
    "작성일자,상호,사업자등록번호,공급가액,세액",
    "2026-07-03,(주)영번상사,0123456789,100000,10000",
    "2026-07-04,(주)영번상사,012-34-56789,200000,20000",
  ].join("\r\n");
  const tables = readTablesFromText("홈택스.csv", csv);
  const analysis = analyzeFile("홈택스.csv", tables, "purchase");
  assert.equal(analysis.rows.length, 2);
  assert.ok(
    analysis.rows.every((row) => row.bizNo === "0123456789"),
    analysis.rows.map((row) => row.bizNo).join(" / "),
  );
});

/* ---------------------------------------------------------------- */
/* 3. 샘플 파일 파싱                                                 */
/* ---------------------------------------------------------------- */

section("3. 샘플 파일 파싱 (xlsx · csv)");

const invoiceTable = analyzeFile(SAMPLE_FILES[0].fileName, [
  { name: SAMPLE_FILES[0].sheet, rows: SAMPLE_FILES[0].rows },
  { name: "빈시트", rows: [] },
]);

check("매입 세금계산서: 제목 줄을 건너뛰고 9건을 읽는다", () => {
  assert.equal(invoiceTable.failed, false);
  assert.equal(invoiceTable.rows.length, 9);
  assert.equal(invoiceTable.headerRowNumber, 4);
  assert.equal(invoiceTable.sheetName, "전자세금계산서");
  assert.match(invoiceTable.detected, /거래일자/);
});

check("매입 세금계산서: 첫 거래의 값이 정확하다", () => {
  const row = invoiceTable.rows[0];
  assert.equal(row.date, "2026-07-03");
  assert.equal(row.vendor, "(주)한빛문구");
  assert.equal(row.item, "사무용품(복사용지 A4)");
  assert.equal(row.supply, 120000);
  assert.equal(row.tax, 12000);
  assert.equal(row.total, 132000);
  assert.equal(row.side, "purchase");
  assert.equal(row.evidence, "invoice");
  assert.equal(row.taxKind, "taxable");
});

check("매입 세금계산서: 쉼표가 들어간 금액 문자열도 숫자로 읽는다", () => {
  const row = invoiceTable.rows.find((item) => item.vendor === "(주)대성전자")!;
  assert.equal(row.supply, 1500000);
  assert.equal(row.tax, 150000);
  assert.equal(row.total, 1650000);
});

const cardTable = analyzeFile(SAMPLE_FILES[1].fileName, [
  { name: SAMPLE_FILES[1].sheet, rows: SAMPLE_FILES[1].rows },
]);

check("카드 사용내역: 머리글부터 시작하는 표를 6건 읽는다", () => {
  assert.equal(cardTable.rows.length, 6);
  assert.equal(cardTable.headerRowNumber, 1);
  assert.equal(cardTable.rows[0].vendor, "스타벅스 강남2호점");
  assert.equal(cardTable.rows[0].evidence, "card"); // 증빙 열이 없어 파일 이름(카드)으로 채운다
});

check("카드 사용내역: 면세 건은 세액 0으로 정리된다", () => {
  const taxi = cardTable.rows.find((row) => row.vendor === "개인택시")!;
  assert.equal(taxi.taxKind, "exempt");
  assert.equal(taxi.tax, 0);
  assert.equal(taxi.total, 24000);
});

check("엑셀 숫자 칸으로 저장된 사업자번호도 0을 되살려 읽는다", () => {
  const sheet = XLSX.utils.aoa_to_sheet([
    ["작성일자", "상호", "사업자등록번호", "공급가액", "세액"],
    ["2026-07-03", "(주)영번상사", Number(zeroBizNoLost), 100000, 10000],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "전자세금계산서");
  const buffer = XLSX.write(book, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  // 실제 홈택스 파일처럼 사업자번호가 숫자로 들어가 0이 떨어진 상태
  assert.equal((sheet["C2"] as XLSX.CellObject).t, "n");
  const tables = readTablesFromArrayBuffer("홈택스_매입.xlsx", buffer);
  const analysis = analyzeFile("홈택스_매입.xlsx", tables, "purchase");
  assert.equal(analysis.rows.length, 1);
  assert.equal(analysis.rows[0].bizNo, zeroBizNo);
});

const salesCsvText = ledgerToCsvBody([]); // 자리만 채우고 아래에서 실제 CSV 를 만든다
void salesCsvText;

const salesRawCsv = (() => {
  const rows = SAMPLE_FILES[2].rows;
  return rows.map((row) => row.map((cell) => quoteCsvCell(cell as string | number)).join(",")).join("\r\n");
})();
const salesTables = readTablesFromText(SAMPLE_FILES[2].fileName, salesRawCsv);
const salesTable = analyzeFile(SAMPLE_FILES[2].fileName, salesTables);

check("CSV 매출: 6건을 읽고 모두 매출로 본다", () => {
  assert.equal(salesTable.rows.length, 6);
  assert.ok(salesTable.rows.every((row) => row.side === "sales"));
  assert.equal(salesTable.rows[0].vendor, "(주)가온테크");
  assert.equal(salesTable.rows[0].supply, 3000000);
});

check("CSV 매출: 영세율 건은 세액 0, 구분은 영세율", () => {
  const zero = salesTable.rows.find((row) => row.vendor === "ABC Global Inc.")!;
  assert.equal(zero.taxKind, "zero");
  assert.equal(zero.tax, 0);
  assert.equal(zero.supply, 2000000);
});

check("여러 파일을 합치면 21건이 된다", () => {
  const merged = mergeAnalyses([invoiceTable, cardTable, salesTable]);
  assert.equal(merged.length, 21);
});

/* ---------------------------------------------------------------- */
/* 4. 공제 / 불공제 분류                                             */
/* ---------------------------------------------------------------- */

section("4. 공제 / 불공제 분류");

const merged = mergeAnalyses([invoiceTable, cardTable, salesTable]);
const byVendor = (vendor: string): LedgerRow => {
  const row = merged.find((item) => item.vendor.includes(vendor));
  assert.ok(row, `${vendor} 거래를 찾지 못했습니다`);
  return row!;
};

check("골프 연습장은 접대비로 보아 불공제", () => {
  const row = byVendor("골프존");
  assert.equal(row.auto.status, "no");
  assert.equal(row.auto.code, "entertainment");
  assert.match(row.auto.reason, /접대비/);
  assert.equal(row.auto.keyword, "골프");
});

check("렌터카 승용차 임차료는 불공제", () => {
  const row = byVendor("롯데렌터카");
  assert.equal(row.auto.status, "no");
  assert.equal(row.auto.code, "vehicle");
});

check("주유소 유류비는 검토 필요", () => {
  const row = byVendor("GS칼텍스");
  assert.equal(row.auto.status, "check");
  assert.equal(row.auto.code, "fuel");
});

check("커피·생필품은 개인적 사용 의심으로 검토 필요", () => {
  assert.equal(byVendor("스타벅스").auto.status, "check");
  assert.equal(byVendor("이마트").auto.status, "check");
  assert.equal(byVendor("이마트").auto.code, "personal");
});

check("노래방은 접대비로 보아 불공제", () => {
  const row = byVendor("서울노래방");
  assert.equal(row.auto.status, "no");
  assert.equal(row.auto.code, "entertainment");
});

check("택시(면세)는 공제 대상 아님", () => {
  const row = byVendor("개인택시");
  assert.equal(row.auto.status, "na");
  assert.equal(row.auto.code, "no-tax");
});

check("출장 항공권은 검토 필요", () => {
  const row = byVendor("하늘여행사");
  assert.equal(row.auto.status, "check");
  assert.equal(row.auto.code, "personal");
});

check("일반 사무용품·호스팅은 공제 대상", () => {
  assert.equal(byVendor("한빛문구").auto.status, "ok");
  assert.equal(byVendor("클라우드링크").auto.status, "ok");
});

check("매출 건은 공제 판정 대상이 아니다", () => {
  const row = byVendor("가온테크");
  assert.equal(row.auto.status, "na");
  assert.equal(row.auto.label, "매출 · 과세");
});

check("영세율 매출은 매출 · 영세율로 표시된다", () => {
  assert.equal(byVendor("ABC Global").auto.label, "매출 · 영세율");
});

check("적격증빙이 아닌 매입은 검토 필요", () => {
  const result = classify({
    side: "purchase",
    taxKind: "taxable",
    evidence: "other",
    item: "사무용 소모품",
    vendor: "동네문구점",
    tax: 1000,
    supply: 10000,
    bizNo: completeBizNo("123456789"),
    date: "2026-08-01",
  });
  assert.equal(result.status, "check");
  assert.equal(result.code, "evidence");
});

check("사업자등록번호가 틀리면 경고를 붙인다", () => {
  const result = classify({
    side: "purchase",
    taxKind: "taxable",
    evidence: "invoice",
    item: "노트북",
    vendor: "테크몰",
    tax: 10000,
    supply: 100000,
    bizNo: "1234567890",
    date: "2026-08-01",
  });
  assert.equal(result.status, "ok");
  assert.match(result.warning ?? "", /사업자등록번호/);
});

check("사용자가 바꾼 판정이 자동 판정을 이긴다", () => {
  const row = byVendor("GS칼텍스");
  assert.equal(effectiveStatus(row), "check");
  assert.equal(effectiveStatus({ ...row, override: "ok" }), "ok");
  assert.equal(effectiveStatus({ ...row, override: "no" }), "no");
});

/* ---------------------------------------------------------------- */
/* 5. 부가세 합산                                                    */
/* ---------------------------------------------------------------- */

section("5. 부가세 합산");

const summary = summarize(merged);

check("매출: 과세 공급가액과 매출세액", () => {
  assert.equal(won(summary.salesSupply), won(7200000));
  assert.equal(won(summary.salesTax), won(720000));
  assert.equal(summary.salesCount, 6);
});

check("영세율 매출은 따로 잡힌다", () => {
  assert.equal(won(summary.salesZeroSupply), won(2000000));
  assert.equal(summary.salesZeroCount, 1);
});

check("매입: 공급가액 합계와 매입세액 합계", () => {
  assert.equal(won(summary.purchaseSupply), won(4621000));
  assert.equal(won(summary.purchaseTax), won(459700));
  assert.equal(summary.purchaseCount, 15);
});

check("공제 / 불공제 / 검토 필요 세액이 나뉜다", () => {
  assert.equal(won(summary.deductibleTax), won(261000), `공제 ${won(summary.deductibleTax)}`);
  assert.equal(won(summary.nonDeductibleTax), won(132000), `불공제 ${won(summary.nonDeductibleTax)}`);
  assert.equal(won(summary.reviewTax), won(66700), `검토 ${won(summary.reviewTax)}`);
  assert.equal(summary.reviewCount, 5);
  assert.equal(summary.noTaxCount, 1);
});

check("세액이 공급가액의 10%와 어긋나는 건은 0건", () => {
  assert.equal(summary.taxMismatchCount, 0);
});

check("예상 납부세액 = 매출세액 - 공제 매입세액", () => {
  assert.equal(won(summary.expectedTax), won(459000));
  assert.equal(summary.expectedTax, summary.salesTax - summary.deductibleTax);
});

check("검토 항목을 모두 공제하면 예상 세액이 그만큼 줄어든다", () => {
  assert.equal(won(summary.expectedTaxIfReviewDeducted), won(392300));
});

check("검토 항목을 공제로 바꾸면 실제 합산이 바뀐다", () => {
  const flipped = merged.map((row) =>
    row.auto.code === "fuel" ? { ...row, override: "ok" as const } : row,
  );
  const next = summarize(flipped);
  assert.equal(won(next.deductibleTax), won(269000));
  assert.equal(won(next.expectedTax), won(451000));
  assert.equal(won(next.reviewTax), won(58700));
});

check("매입만 있으면 환급으로 계산된다", () => {
  const refund = summarize(merged.filter((row) => row.side === "purchase"));
  assert.ok(refund.expectedTax < 0);
  assert.equal(won(refund.expectedTax), won(-261000));
});

/* ---------------------------------------------------------------- */
/* 6. 내보내기                                                       */
/* ---------------------------------------------------------------- */

section("6. 내보내기 (xlsx · csv)");

check("매입매출장 머리글은 16개 열", () => {
  const aoa = ledgerToAoa(merged);
  assert.equal(aoa[0].length, EXPORT_COLUMNS.length);
  assert.equal(aoa[0][1], "거래일자");
  assert.equal(aoa[0][6], "공급가액");
  assert.equal(aoa.length, merged.length + 1);
});

check("공제여부 열은 공제/불공제/검토 필요/해당 없음으로 적힌다", () => {
  const aoa = ledgerToAoa(merged);
  const index = EXPORT_COLUMNS.findIndex((column) => column.key === "status");
  const values = new Set(aoa.slice(1).map((line) => line[index]));
  assert.deepEqual(
    [...values].sort(),
    ["공제", "검토 필요", "불공제", "해당 없음"].sort(),
  );
});

check("사업자등록번호는 000-00-00000 형식으로 나간다", () => {
  const aoa = ledgerToAoa(merged);
  const index = EXPORT_COLUMNS.findIndex((column) => column.key === "bizNo");
  const value = String(aoa[1][index]);
  assert.match(value, /^\d{3}-\d{2}-\d{5}$/);
});

check("xlsx 사업자등록번호 칸은 문자열(t: 's')·텍스트 서식(z: '@')으로 저장된다", () => {
  const zeroRow: LedgerRow = { ...merged[0], bizNo: "0123456789" };
  const book = buildWorkbook([zeroRow], summarize([zeroRow]));
  const sheet = book.Sheets["매입매출장"];
  const column = EXPORT_COLUMNS.findIndex((item) => item.key === "bizNo");
  const cell = sheet[XLSX.utils.encode_cell({ r: 1, c: column })] as XLSX.CellObject;
  assert.equal(cell.t, "s");
  assert.equal(cell.z, "@");
  assert.equal(cell.v, "012-34-56789");

  // 저장한 파일을 다시 열어도 글자 그대로 남는다
  const reopened = XLSX.read(new Uint8Array(workbookToArrayBuffer(book)), {
    type: "array",
    cellNF: true,
  });
  const again = reopened.Sheets["매입매출장"][XLSX.utils.encode_cell({ r: 1, c: column })] as XLSX.CellObject;
  assert.equal(again.t, "s");
  assert.equal(again.z, "@");
  assert.equal(again.v, "012-34-56789");
  const rowsBack = XLSX.utils.sheet_to_json<unknown[]>(reopened.Sheets["매입매출장"], { header: 1, raw: true });
  assert.equal(typeof rowsBack[1][column], "string");
  assert.equal(rowsBack[1][column], "012-34-56789");
});

check("xlsx 불공제-검토 시트의 사업자등록번호도 텍스트 서식이다", () => {
  const zeroRow: LedgerRow = {
    ...merged.find((row) => effectiveStatus(row) === "no")!,
    bizNo: "0123456789",
  };
  const book = buildWorkbook([zeroRow], summarize([zeroRow]));
  const sheet = book.Sheets["불공제-검토"];
  const column = EXPORT_COLUMNS.findIndex((item) => item.key === "bizNo");
  const cell = sheet[XLSX.utils.encode_cell({ r: 1, c: column })] as XLSX.CellObject;
  assert.ok(cell, "불공제-검토 시트에 사업자등록번호 칸이 없습니다");
  assert.equal(cell.t, "s");
  assert.equal(cell.z, "@");
  assert.equal(cell.v, "012-34-56789");
});

check("CSV 에서도 사업자등록번호 앞자리 0 이 남는다", () => {
  const zeroRow: LedgerRow = { ...merged[0], bizNo: "0123456789" };
  const body = ledgerToCsvBody([zeroRow]);
  assert.ok(body.includes("012-34-56789"), body.split("\r\n")[1]);
  assert.ok(!/,123456789,/.test(body));
  // 내보낸 CSV 를 다시 읽어도 같은 번호
  const again = analyzeFile("zero.csv", readTablesFromText("zero.csv", body), "purchase");
  assert.equal(again.rows.length, 1);
  assert.equal(again.rows[0].bizNo, "0123456789");
});

check("xlsx 를 만들고 다시 읽어 값·시트·서식을 확인한다", () => {
  const book = buildWorkbook(merged, summary, {
    generatedAt: new Date(2026, 11, 16, 10, 30),
    period: { from: "2026-07-01", to: "2026-09-30", label: "2026년 3분기" },
  });
  assert.deepEqual(book.SheetNames, ["요약", "매입매출장", "불공제-검토"]);

  const buffer = workbookToArrayBuffer(book);
  const reopened = XLSX.read(new Uint8Array(buffer), { type: "array" });

  const ledger = XLSX.utils.sheet_to_json<unknown[]>(reopened.Sheets["매입매출장"], { header: 1 });
  assert.equal(ledger.length, merged.length + 1);
  assert.equal(ledger[0][1], "거래일자");
  assert.equal(ledger[1][6], 120000);
  assert.equal(ledger[1][12], "일반 매입");

  const summarySheet = XLSX.utils.sheet_to_json<unknown[]>(reopened.Sheets["요약"], { header: 1 });
  const flat = JSON.stringify(summarySheet);
  assert.match(flat, /예상 납부세액/);
  assert.match(flat, /459,000|459000/);

  const excluded = XLSX.utils.sheet_to_json<unknown[]>(reopened.Sheets["불공제-검토"], { header: 1 });
  assert.equal(excluded.length, 1 + summary.nonDeductibleCount + summary.reviewCount);
});

check("xlsx 숫자 칸에는 천 단위 서식이 들어간다", () => {
  const book = buildWorkbook(merged, summary);
  const sheet = book.Sheets["매입매출장"];
  const range = XLSX.utils.decode_range(sheet["!ref"]!);
  let formatted = 0;
  for (let c = range.s.c; c <= range.e.c; c += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: 1, c })] as XLSX.CellObject | undefined;
    if (cell && cell.t === "n" && cell.z === "#,##0") formatted += 1;
  }
  assert.ok(formatted >= 3, `숫자 서식 칸 ${formatted}개`);
  assert.ok(sheet["!cols"] && sheet["!cols"].length === EXPORT_COLUMNS.length);
});

check("CSV 는 UTF-8 BOM 으로 시작하고 줄바꿈은 CRLF", () => {
  const csv = ledgerToCsv(merged);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.match(csv, /\r\n/);
  const body = ledgerToCsvBody(merged);
  assert.equal(body.split("\r\n").length, merged.length + 1);
});

check("CSV 따옴표·쉼표가 든 값은 감싸서 내보낸다", () => {
  const row: LedgerRow = {
    ...merged[0],
    memo: '거래처 담당자 "김" 과 상담, 2차 협의',
  };
  const csv = ledgerToCsvBody([row]);
  assert.match(csv, /"거래처 담당자 ""김"" 과 상담, 2차 협의"/);
  const reparsed = readTablesFromText("check.csv", csv);
  const last = reparsed[0].rows[1];
  assert.equal(last[last.length - 1], '거래처 담당자 "김" 과 상담, 2차 협의');
});

check("CSV 왕복: 내보낸 파일 다시 읽으면 같은 건수", () => {
  const csv = ledgerToCsvBody(merged);
  const tables = readTablesFromText("roundtrip.csv", csv);
  const again = analyzeFile("roundtrip.csv", tables, "purchase");
  assert.equal(again.rows.length, merged.length);
  assert.equal(again.rows[0].date, merged[0].date);
});

check("요약 시트에는 신고 기간과 납부세액이 들어간다", () => {
  const aoa = summaryToAoa(summary, {
    period: { from: "2026-07-01", to: "2026-09-30", label: "2026년 3분기" },
    generatedAt: new Date(2026, 11, 16, 9, 5),
  });
  const text = JSON.stringify(aoa);
  assert.match(text, /2026년 3분기/);
  assert.match(text, /예상 납부세액/);
});

check("파일 이름은 위험한 문자를 걷어 낸다", () => {
  assert.equal(safeFileName("매입매출장 2026/3분기", "xlsx"), "매입매출장-2026-3분기.xlsx");
  assert.equal(safeFileName("tax:mate*", ".csv"), "tax-mate.csv");
  assert.equal(safeFileName("", "csv"), "taxmate.csv");
});

/* ---------------------------------------------------------------- */
/* 7. 중복 표시와 기간                                               */
/* ---------------------------------------------------------------- */

section("7. 중복 표시와 기간");

check("같은 거래가 두 번 들어오면 두 번째에 중복 표시", () => {
  const once = merged[0];
  const twice = flagDuplicates([once, { ...once }]);
  assert.equal(twice[0].auto.warning, undefined);
  assert.match(twice[1].auto.warning ?? "", /중복/);
});

check("분기 안의 거래는 분기 이름으로 표시된다", () => {
  const period = periodFromRows(merged);
  assert.equal(period.from, "2026-07-03");
  assert.equal(period.to, "2026-09-30");
  assert.equal(period.label, "2026년 3분기");
});

check("거래일자가 없으면 기간 미확인", () => {
  const period = periodFromRows([]);
  assert.equal(period.label, "기간 미확인");
});

check("시트를 바꾸거나 방향을 바꾸면 다시 읽는다", () => {
  const swapped = reanalyze(invoiceTable, { side: "sales" });
  assert.equal(swapped.rows[0].side, "sales");
  assert.equal(swapped.side, "sales");
  const sheetZero = reanalyze(invoiceTable, { sheetIndex: 0 });
  assert.equal(sheetZero.rows.length, 9);
});

/* ---------------------------------------------------------------- */
/* 8. 공개 샘플 파일                                                 */
/* ---------------------------------------------------------------- */

section("8. 공개 샘플 파일 (public/samples)");

const sampleDir = join(process.cwd(), "public", "samples");
const sampleExpectations: { file: string; count: number }[] = [
  { file: "sample-purchase-invoices.xlsx", count: 9 },
  { file: "sample-purchase-card.xlsx", count: 6 },
  { file: "sample-sales-invoices.csv", count: 6 },
];

for (const expectation of sampleExpectations) {
  const path = join(sampleDir, expectation.file);
  check(`${expectation.file} 를 읽어 ${expectation.count}건`, () => {
    assert.ok(existsSync(path), `${path} 가 없습니다. npm run samples 로 만드세요.`);
    const buffer = readFileSync(path);
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    const tables = expectation.file.endsWith(".csv")
      ? readTablesFromText(expectation.file, new TextDecoder("utf-8").decode(arrayBuffer).replace(/^\ufeff/, ""))
      : readTablesFromArrayBuffer(expectation.file, arrayBuffer);
    const analysis = analyzeFile(expectation.file, tables);
    assert.equal(analysis.rows.length, expectation.count);
  });
}

/* ---------------------------------------------------------------- */
/* 9. 한자·일본어 문자 0건                                           */
/* ---------------------------------------------------------------- */

section("9. 소스에 한자·일본어 문자 0건");

/** 한자, 가나, 반각 가나, 한자 부수·호환 영역 */
const FORBIDDEN = /[\u2E80-\u2EFF\u3005\u3006\u303B\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF66-\uFF9F]/;

function collectFiles(root: string, extensions: string[], skip: string[] = []): string[] {
  const result: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (skip.includes(entry)) continue;
      const stats = statSync(full);
      if (stats.isDirectory()) walk(full);
      else if (extensions.some((extension) => full.endsWith(extension))) result.push(full);
    }
  };
  walk(root);
  return result;
}

const sourceFiles = [
  ...collectFiles(join(process.cwd(), "src"), [".ts", ".tsx", ".css"]),
  ...collectFiles(join(process.cwd(), "tests"), [".ts"]),
  ...collectFiles(join(process.cwd(), "scripts"), [".ts", ".mjs", ".py", ".html"]),
  ...collectFiles(join(process.cwd(), "public"), [".txt", ".xml"], ["samples"]),
  join(process.cwd(), "README.md"),
].filter((file) => existsSync(file));

check(`검사 대상 ${sourceFiles.length}개 파일에 한자·일본어가 없다`, () => {
  const offenders: string[] = [];
  for (const file of sourceFiles) {
    const text = readFileSync(file, "utf8");
    text.split("\n").forEach((line, index) => {
      if (FORBIDDEN.test(line)) {
        const found = line.match(FORBIDDEN);
        offenders.push(`${relative(process.cwd(), file)}:${index + 1}  "${line.trim()}"  (${found?.[0]})`);
      }
    });
  }
  assert.deepEqual(offenders, []);
});

check("샘플 파일 안에도 한자·일본어가 없다", () => {
  const files = collectFiles(sampleDir, [".csv"]);
  const offenders: string[] = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    if (FORBIDDEN.test(text)) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});

/* ---------------------------------------------------------------- */
/* 10. 영어 화면 (/en)                                               */
/* ---------------------------------------------------------------- */

section("10. 영어 화면 (/en) - 프리랜서 지출 분류");

const enAnalyses = SAMPLE_FILES_EN.map((sample) =>
  analyzeFile(sample.fileName, [{ name: sample.sheet, rows: sample.rows }], sample.side, "en"),
);
const enMerged = mergeAnalyses(enAnalyses, "en");
const enSummary = summarize(enMerged);

check("영문 샘플 3개 파일을 25건으로 읽는다", () => {
  assert.deepEqual(
    enAnalyses.map((analysis) => analysis.rows.length),
    [13, 6, 6],
  );
  assert.equal(enMerged.length, 25);
});

check("제목 줄이 붙은 영문 지출 장부도 머리글을 찾는다", () => {
  assert.equal(enAnalyses[0].headerRowNumber, 4);
  assert.equal(enAnalyses[0].rows[0].vendor, "Google Ads");
  assert.equal(enAnalyses[0].rows[0].supply, 820);
  // Tax ID 는 원문 그대로 남기고, 한국 사업자번호 검증대상으로 보지 않는다
  assert.equal(enAnalyses[0].rows[0].bizNo, "US-84-2938104");
  assert.ok(!(enAnalyses[0].rows[0].auto.warning ?? "").includes("checksum"));
});

check("영문 화면의 Tax ID 는 앞에 0을 붙이지 않고 원문 그대로 둔다", () => {
  const rows = [
    ["Date", "Vendor", "Tax ID", "Net amount"],
    ["2026-07-03", "Acme LLC", 123456789, 100],
    ["2026-07-04", "Beta Inc", "0123456789", 200],
  ];
  const result = parseTable(rows, {
    source: "en.csv",
    taxIdFormat: "text",
    taxRate: null,
    amountDecimals: 2,
  });
  assert.equal(result.rows[0].bizNo, "123456789");
  assert.equal(result.rows[1].bizNo, "0123456789");
});

check("세액 없는 카드 명세서는 세율을 지어내지 않는다", () => {
  const card = enAnalyses[1];
  assert.equal(card.rows[0].tax, 0);
  assert.equal(card.rows[0].total, card.rows[0].supply);
});

check("가맹점·설명으로 공제·불공제·검토를 나눈다", () => {
  const byVendor = (name: string) => enMerged.find((row) => row.vendor === name)!;
  assert.equal(effectiveStatus(byVendor("Google Ads")), "ok");
  assert.equal(byVendor("Google Ads").auto.label, "Marketing & advertising");
  assert.equal(effectiveStatus(byVendor("Notion Labs")), "ok");
  assert.equal(effectiveStatus(byVendor("Blue Bottle Coffee")), "check");
  assert.equal(effectiveStatus(byVendor("Whole Foods Market")), "no");
  assert.equal(effectiveStatus(byVendor("Netflix")), "no");
  assert.equal(effectiveStatus(byVendor("City of Austin")), "no");
  assert.equal(effectiveStatus(byVendor("Delta Air Lines")), "check");
});

check("수입 건은 공제 판정 대상이 아니고 라벨이 영어다", () => {
  const income = enMerged.filter((row) => row.side === "sales");
  assert.equal(income.length, 6);
  assert.ok(income.every((row) => effectiveStatus(row) === "na"));
  assert.ok(income.every((row) => !/[\uac00-\ud7a3]/.test(row.auto.label + row.auto.reason)));
});

check("영문 요약은 수입·지출·공제 금액으로 계산된다", () => {
  assert.equal(enSummary.incomeSupply, 18400);
  assert.ok(Math.abs(enSummary.purchaseSupply - 4873.47) < 0.01, String(enSummary.purchaseSupply));
  assert.ok(enSummary.deductibleSupply > 0);
  assert.ok(enSummary.nonDeductibleRows >= 3);
  assert.equal(
    enSummary.taxableProfit,
    Math.round((enSummary.incomeSupply - enSummary.deductibleSupply) * 100) / 100,
  );
  assert.equal(
    enSummary.netProfit,
    Math.round((enSummary.incomeSupply - enSummary.purchaseSupply) * 100) / 100,
  );
  // 공제 + 불공제 + 검토가 전체 지출과 같다
  const split = enSummary.deductibleSupply + enSummary.nonDeductibleSupply + enSummary.reviewSupply;
  assert.ok(Math.abs(split - enSummary.purchaseSupply) < 0.05, `${split} vs ${enSummary.purchaseSupply}`);
});

check("영문 기간 표기는 분기로 줄여 쓴다", () => {
  assert.equal(periodFromRows(enMerged, "en").label, "2026 Q3");
  assert.equal(periodFromRows([], "en").label, "Period unknown");
});

check("영문 내보내기는 영어 시트·열·서식으로 만들어진다", () => {
  assert.equal(EXPORT_COLUMNS_EN.length, 16);
  assert.deepEqual(
    EXPORT_COLUMNS_EN.slice(0, 4).map((column) => column.label),
    ["No", "Date", "Type", "Vendor"],
  );
  const book = buildWorkbook(enMerged, enSummary, {
    period: periodFromRows(enMerged, "en"),
    generatedAt: new Date("2026-12-16T00:00:00Z"),
    locale: "en",
  });
  const buffer = workbookToArrayBuffer(book);
  const readBack = XLSX.read(buffer, { type: "array" });
  assert.deepEqual(readBack.SheetNames, ["Summary", "Ledger", "Not deductible - review"]);
  const ledger = XLSX.utils.sheet_to_json<unknown[]>(readBack.Sheets["Ledger"], { header: 1 });
  assert.deepEqual(ledger[0], EXPORT_COLUMNS_EN.map((column) => column.label));
  assert.equal(ledger.length, enMerged.length + 1);
  const summarySheet = XLSX.utils.sheet_to_json<unknown[]>(readBack.Sheets["Summary"], { header: 1 });
  const flat = JSON.stringify(summarySheet);
  assert.ok(flat.includes("TaxMate expense & deductible summary"));
  assert.ok(flat.includes("Estimated taxable profit"));
  assert.ok(!/[\uac00-\ud7a3]/.test(flat), flat.slice(0, 200));
});

check("영문 CSV 는 UTF-8 BOM 과 영어 머리글로 나간다", () => {
  const csv = ledgerToCsv(enMerged, "en");
  assert.ok(csv.startsWith("\ufeff"));
  const header = ledgerToCsvBody(enMerged, "en").split("\r\n")[0];
  assert.ok(header.startsWith("No,Date,Type,Vendor"), header);
  assert.ok(!/[\uac00-\ud7a3]/.test(header), header);
});

check("영문 중복 표시도 영어로 붙는다", () => {
  const once = enMerged[0];
  const twice = flagDuplicates([once, { ...once }], "en");
  assert.match(twice[1].auto.warning ?? "", /duplicate|Duplicate/);
});

check("영문 규칙 목록은 10개이며 모두 영어 라벨이다", () => {
  assert.equal(PURCHASE_RULES_EN.length, 10);
  assert.ok(PURCHASE_RULES_EN.every((rule) => !/[\uac00-\ud7a3]/.test(rule.label + rule.reason)));
});

check("공개 영문 샘플 파일을 읽는다", () => {
  const expectations: { file: string; count: number }[] = [
    { file: "en-sample-expenses.xlsx", count: 13 },
    { file: "en-sample-card-statement.csv", count: 6 },
    { file: "en-sample-income.csv", count: 6 },
  ];
  for (const expectation of expectations) {
    const path = join(sampleDir, expectation.file);
    assert.ok(existsSync(path), `${path} 가 없습니다. npm run samples 로 만드세요.`);
    const buffer = readFileSync(path);
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    const tables = expectation.file.endsWith(".csv")
      ? readTablesFromText(expectation.file, new TextDecoder("utf-8").decode(arrayBuffer).replace(/^\ufeff/, ""))
      : readTablesFromArrayBuffer(expectation.file, arrayBuffer);
    const analysis = analyzeFile(expectation.file, tables, undefined, "en");
    assert.equal(analysis.rows.length, expectation.count, expectation.file);
  }
});

/* ---------------------------------------------------------------- */
/* 11. 합계 열만 있는 자료·음수 거래·여객운송                        */
/* ---------------------------------------------------------------- */

section("11. 합계 열만 있는 자료·음수 거래·여객운송");

check("합계 열만 있는 과세 자료는 부가세 포함 금액에서 공급가액·세액을 역산한다", () => {
  const rows = [
    ["승인일자", "가맹점명", "승인금액"],
    ["2026-07-03", "한빛상사", 110000],
  ];
  const result = parseTable(rows, { source: "카드승인.xlsx", defaultEvidence: "card" });
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].total, 110000);
  assert.equal(result.rows[0].supply, 100000);
  assert.equal(result.rows[0].tax, 10000);
  // 합계가 공급가액 110,000 으로 부풀지 않는다
  assert.notEqual(result.rows[0].supply, 110000);
});

check("면세·영세율 합계 열만 있는 자료는 합계를 공급가액으로 본다", () => {
  const rows = [
    ["승인일자", "가맹점명", "승인금액", "과세구분"],
    ["2026-07-03", "개인택시", 24000, "면세"],
    ["2026-07-04", "수출거래처", 88000, "영세율"],
  ];
  const result = parseTable(rows, { source: "카드.xlsx", defaultEvidence: "card" });
  assert.equal(result.rows[0].supply, 24000);
  assert.equal(result.rows[0].tax, 0);
  assert.equal(result.rows[0].taxKind, "exempt");
  assert.equal(result.rows[1].supply, 88000);
  assert.equal(result.rows[1].tax, 0);
});

check("마이너스 세금계산서(공급가액 -50,000 · 세액 -5,000)가 0으로 잘리지 않는다", () => {
  const rows = [
    ["작성일자", "상호", "공급가액", "세액", "합계"],
    ["2026-07-10", "(주)한빛문구", -50000, -5000, -55000],
  ];
  const result = parseTable(rows, { source: "수정세금계산서.xlsx" });
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].supply, -50000);
  assert.equal(result.rows[0].tax, -5000);
  assert.equal(result.rows[0].total, -55000);
});

check("합계 열만 있는 카드 취소(-55,000)도 음수 그대로 역산된다", () => {
  const rows = [
    ["승인일자", "가맹점명", "승인금액"],
    ["2026-07-10", "한빛상사", -55000],
  ];
  const result = parseTable(rows, { source: "카드취소.xlsx", defaultEvidence: "card" });
  assert.equal(result.rows[0].total, -55000);
  assert.equal(result.rows[0].supply, -50000);
  assert.equal(result.rows[0].tax, -5000);
});

check("세액 열만 있고 공급가액이 빈 음수 거래도 잘리지 않는다", () => {
  const rows = [
    ["승인일자", "가맹점명", "합계", "세액"],
    ["2026-07-10", "한빛상사", -55000, -5000],
  ];
  const result = parseTable(rows, { source: "카드취소.xlsx", defaultEvidence: "card" });
  assert.equal(result.rows[0].supply, -50000);
  assert.equal(result.rows[0].tax, -5000);
});

check("합계·세액 없이 공급가액만 있는 음수 거래도 마이너스 세액으로 계산한다", () => {
  const rows = [
    ["작성일자", "상호", "공급가액"],
    ["2026-07-10", "(주)한빛문구", -100000],
  ];
  const result = parseTable(rows, { source: "장부.xlsx" });
  assert.equal(result.rows[0].supply, -100000);
  assert.equal(result.rows[0].tax, -10000);
  assert.equal(result.rows[0].total, -110000);
});

check("음수 매입은 0으로 잘리지 않고 합계에서 차감된다", () => {
  const rows = [
    ["승인일자", "가맹점명", "승인금액"],
    ["2026-07-03", "한빛상사", 110000],
    ["2026-07-10", "한빛상사", -55000],
  ];
  const analysis = analyzeFile("카드승인.xlsx", [{ name: "카드", rows }], "purchase");
  const mergedRows = mergeAnalyses([analysis]);
  const total = summarize(mergedRows);
  assert.equal(total.purchaseTax, 5000);
  assert.equal(total.deductibleTax, 5000);
  assert.equal(total.purchaseSupply, 50000);
  assert.equal(total.expectedTax, -5000);
});

check("영어 화면(소수 2자리)에서도 합계만 있는 과세 자료를 역산한다", () => {
  const rows = [
    ["Date", "Vendor", "Total"],
    ["2026-07-03", "Acme LLC", 110.55],
  ];
  const result = parseTable(rows, { source: "en.csv", taxIdFormat: "text", amountDecimals: 2 });
  assert.equal(result.rows[0].total, 110.55);
  assert.equal(result.rows[0].supply, 100.5);
  assert.equal(result.rows[0].tax, 10.05);
});

check("여객운송 규칙이 불공제로 들어 있다", () => {
  const rule = PURCHASE_RULES.find((item) => item.code === "transport");
  assert.ok(rule, "여객운송 규칙이 없습니다");
  assert.equal(rule!.label, "여객운송");
  assert.equal(rule!.status, "no");
  for (const keyword of ["택시", "카카오택시", "KTX", "코레일", "고속버스"]) {
    assert.ok(rule!.keywords.includes(keyword), keyword);
  }
  assert.match(rule!.reason, /여객운송/);
  // 영문 규칙에는 넣지 않는다
  assert.equal(PURCHASE_RULES_EN.some((item) => item.code === "transport"), false);
});

check("택시·KTX 매입은 여객운송 불공제로 분류된다", () => {
  const taxi = classify({
    side: "purchase",
    taxKind: "taxable",
    evidence: "card",
    item: "택시비",
    vendor: "카카오택시",
    tax: 500,
    supply: 5000,
    bizNo: "",
    date: "2026-08-01",
  });
  assert.equal(taxi.status, "no");
  assert.equal(taxi.code, "transport");
  assert.equal(taxi.label, "여객운송");

  const ktx = classify({
    side: "purchase",
    taxKind: "taxable",
    evidence: "card",
    item: "KTX 서울-부산",
    vendor: "코레일",
    tax: 5000,
    supply: 50000,
    bizNo: "",
    date: "2026-08-02",
  });
  assert.equal(ktx.status, "no");
  assert.equal(ktx.code, "transport");
});

check("여객운송 불공제 매입세액은 공제에서 빠진다", () => {
  const rows = [
    ["작성일자", "상호", "품목", "공급가액", "세액"],
    ["2026-08-01", "카카오택시", "택시비", 5000, 500],
    ["2026-08-02", "코레일", "KTX 서울-부산", 50000, 5000],
  ];
  const analysis = analyzeFile("매입.xlsx", [{ name: "매입", rows }], "purchase");
  const total = summarize(mergeAnalyses([analysis]));
  assert.equal(total.purchaseTax, 5500);
  assert.equal(total.deductibleTax, 0);
  assert.equal(total.nonDeductibleTax, 5500);
});

/* ---------------------------------------------------------------- */

console.log(`\n${"-".repeat(56)}`);
if (failures.length === 0) {
  console.log(`전체 ${passed}개 검사 통과`);
} else {
  console.log(`통과 ${passed}개 · 실패 ${failures.length}개\n`);
  failures.forEach((failure) => console.log(`• ${failure}\n`));
  process.exitCode = 1;
}
