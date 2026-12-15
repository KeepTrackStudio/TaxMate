/**
 * 영어 화면(글로벌 프리랜서·소상공인)용 샘플.
 *
 * 실제 회계·은행 도구에서 내려받은 장부처럼 머리글과 금액 표기가 제각각인 표를 흉내 낸다.
 * scripts/make-samples.ts 가 이 데이터로 public/samples/en-*.xlsx, *.csv 를 만든다.
 */
import { SAMPLE_FILES } from "./sample";
import type { TradeSide } from "./types";

export interface SampleFile {
  /** 내려받기 파일 이름 */
  fileName: string;
  /** 시트 이름 */
  sheet: string;
  side: TradeSide;
  mode: "xlsx" | "csv";
  rows: (string | number)[][];
}

/** 1) 회계 프로그램에서 내려받은 지출 장부 (제목 줄 + 머리글 + 거래) */
const EXPENSES: SampleFile = {
  fileName: "en-sample-expenses.xlsx",
  sheet: "Expenses",
  side: "purchase",
  mode: "xlsx",
  rows: [
    ["Expense report 2026 - all categories"],
    ["Exported from the bookkeeping app on 2026-10-01"],
    [],
    ["Date", "Vendor", "Tax ID", "Description", "Category", "Net Amount", "Tax", "Total", "Receipt"],
    ["2026-07-04", "Google Ads", "US-84-2938104", "Search campaign - July", "Marketing", 820, 0, 820, "Invoice"],
    ["2026-07-08", "Adobe Systems", "US-12-4403981", "Creative Cloud subscription", "Software", 59.99, 0, 59.99, "Card"],
    ["2026-07-15", "Blue Bottle Coffee", "", "Coffee with client", "Meals", 24.5, 2.45, 26.95, "Card"],
    ["2026-07-22", "Staples", "US-04-2837119", "Office supplies - paper, toner", "Office", 138.4, 11.07, 149.47, "Card"],
    ["2026-08-02", "Delta Air Lines", "US-58-1002391", "Flight to client workshop", "Travel", 486.2, 0, 486.2, "Invoice"],
    ["2026-08-09", "Uber", "", "Ride to client meeting", "Travel", 32.8, 2.62, 35.42, "Card"],
    ["2026-08-14", "Whole Foods Market", "", "Groceries for the week", "Personal", 86.35, 0, 86.35, "Card"],
    ["2026-08-21", "Shell", "", "Fuel for the company car", "Vehicle", 64.1, 5.13, 69.23, "Card"],
    ["2026-09-03", "Upwork", "US-26-4821007", "Freelance designer - retainer", "Subcontractor", 1200, 0, 1200, "Invoice"],
    ["2026-09-11", "Notion Labs", "", "Team workspace subscription", "Software", 96, 0, 96, "Card"],
    ["2026-09-17", "City of Austin", "", "Parking fine", "Fines", 75, 0, 75, "Other"],
    ["2026-09-26", "Pike & Lane Accounting", "US-47-1092834", "Quarterly bookkeeping", "Professional", 640, 0, 640, "Invoice"],
    ["2026-09-30", "Home Depot", "", "Desk and chair for the studio", "Office", 419.99, 35.02, 455.01, "Card"],
  ],
};

/** 2) 은행 카드 명세서 (머리글부터 시작, 세액 없음) */
const CARD_STATEMENT: SampleFile = {
  fileName: "en-sample-card-statement.csv",
  sheet: "Card statement",
  side: "purchase",
  mode: "csv",
  rows: [
    ["Transaction Date", "Merchant", "Description", "Amount", "Receipt Type", "Notes"],
    ["2026-07-11", "Figma", "Design tool subscription", "15.00", "Card", "monthly"],
    ["2026-07-19", "Hertz", "Car rental - client visit", "214.75", "Card", ""],
    ["2026-08-06", "Netflix", "Monthly plan", "22.99", "Card", "personal?"],
    ["2026-08-25", "Mailchimp", "Email marketing plan", "49.00", "Card", ""],
    ["2026-09-08", "Lumen Legal", "Contract review", "350.00", "Invoice", "SOW 14"],
    ["2026-09-21", "Amazon", "USB-C cables and webcam", "78.40", "Card", "studio gear"],
  ],
};

/** 3) 청구서(수입) 목록 */
const INCOME: SampleFile = {
  fileName: "en-sample-income.csv",
  sheet: "Income",
  side: "sales",
  mode: "csv",
  rows: [
    ["Issue Date", "Client", "Tax ID", "Description", "Net Amount", "Tax", "Total", "Receipt Type"],
    ["2026-07-06", "Northwind Studio LLC", "US-31-8842019", "Website redesign - phase 1", 4200, 0, 4200, "Invoice"],
    ["2026-07-28", "Cedar & Co", "US-19-5523011", "Brand identity package", 2600, 0, 2600, "Invoice"],
    ["2026-08-12", "Mira Okafor", "", "Logo design", 900, 0, 900, "Cash receipt"],
    ["2026-08-30", "Northwind Studio LLC", "US-31-8842019", "Website redesign - phase 2", 3800, 0, 3800, "Invoice"],
    ["2026-09-14", "Kite Analytics GmbH", "DE-318204991", "Dashboard development (export)", 5100, 0, 5100, "Invoice"],
    ["2026-09-29", "Cedar & Co", "US-19-5523011", "Retainer - September", 1800, 0, 1800, "Invoice"],
  ],
};

export const SAMPLE_FILES_EN: SampleFile[] = [EXPENSES, CARD_STATEMENT, INCOME];

export function sampleFiles(locale: "ko" | "en"): SampleFile[] {
  return locale === "en" ? SAMPLE_FILES_EN : SAMPLE_FILES;
}
