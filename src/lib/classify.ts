/**
 * 매입세액 공제 / 불공제 자동 분류 규칙.
 *
 * 부가가치세법의 기본 원칙만 담았다.
 * - 접대비(기업업무추진비)는 매입세액 공제 대상이 아니다.
 * - 비영업용 소형승용차의 구입·임차·유지 비용도 공제되지 않는다.
 * - 사업과 직접 관련 없는 지출(개인적 사용)은 공제되지 않는다.
 * - 적격증빙(세금계산서·현금영수증·신용카드)이 없으면 공제받기 어렵다.
 *
 * 세무 판단이 애매한 항목은 "검토 필요"로 두고, 사용자가 한 번에 뒤집을 수 있게 한다.
 */
import type { Classification, DeductStatus, LedgerRow } from "./types";
import { isValidBizNo, normalizeHeader } from "./normalize";

export interface RuleDefinition {
  code: string;
  label: string;
  status: DeductStatus;
  /** 이 규칙에 걸리는 단어 (품목 + 상호에서 찾는다) */
  keywords: string[];
  reason: string;
}

/** 화면의 규칙 안내표와 실제 분류가 같은 표를 쓴다. */
export const PURCHASE_RULES: RuleDefinition[] = [
  {
    code: "entertainment",
    label: "접대비",
    status: "no",
    keywords: [
      "접대",
      "기업업무추진비",
      "업무추진비",
      "골프",
      "골프장",
      "노래방",
      "유흥",
      "주점",
      "호프",
      "술집",
      "주류",
      "와인",
      "한정식",
      "고깃집",
      "오마카세",
      "룸살롱",
    ],
    reason: "접대비·기업업무추진비는 매입세액 공제 대상이 아닙니다.",
  },
  {
    code: "vehicle",
    label: "승용차",
    status: "no",
    keywords: [
      "승용차",
      "소형승용",
      "렌터카",
      "렌트카",
      "자동차리스",
      "리스료",
      "차량리스",
      "세차",
      "타이어",
      "자동차정비",
      "차량정비",
      "자동차보험",
      "자동차세",
    ],
    reason: "비영업용 소형승용차의 구입·임차·유지 비용은 공제되지 않습니다.",
  },
  {
    code: "fuel",
    label: "유류비",
    status: "check",
    keywords: ["주유", "주유소", "휘발유", "경유", "등유", "충전소", "충전료", "LPG"],
    reason: "비영업용 소형승용차의 유류비는 불공제입니다. 영업용 차량이면 공제로 바꿔 주세요.",
  },
  {
    code: "meal",
    label: "식대",
    status: "check",
    keywords: [
      "식대",
      "식사",
      "점심",
      "저녁",
      "김밥",
      "분식",
      "중식",
      "한식",
      "양식",
      "일식",
      "커피",
      "카페",
      "음료",
      "디저트",
      "베이커리",
      "치킨",
      "피자",
      "배달",
    ],
    reason: "식대·음료는 복리후생비(공제)와 접대비(불공제) 구분이 필요합니다.",
  },
  {
    code: "personal",
    label: "개인적 사용 의심",
    status: "check",
    keywords: [
      "마트",
      "편의점",
      "백화점",
      "아울렛",
      "미용실",
      "헤어",
      "네일",
      "피부과",
      "성형",
      "헬스",
      "필라테스",
      "요가",
      "수영",
      "영화",
      "PC방",
      "게임",
      "여행",
      "항공",
      "숙박",
      "호텔",
      "리조트",
      "의류",
      "신발",
      "화장품",
      "가방",
      "건강식품",
      "홍삼",
      "반려동물",
      "꽃집",
      "생필품",
      "장보기",
    ],
    reason: "업종과 무관한 지출이라 개인적 사용이 의심됩니다. 사업 관련 증빙이 있으면 공제로 바꿔 주세요.",
  },
  {
    code: "evidence",
    label: "적격증빙 아님",
    status: "check",
    keywords: [],
    reason: "세금계산서·현금영수증·신용카드가 아닌 증빙은 매입세액 공제를 받기 어렵습니다.",
  },
];

const RULE_BY_CODE = new Map(PURCHASE_RULES.map((rule) => [rule.code, rule]));

export function getRule(code: string): RuleDefinition | undefined {
  return RULE_BY_CODE.get(code);
}

function findKeyword(text: string, keywords: string[]): string | undefined {
  if (!text) return undefined;
  const normalized = normalizeHeader(text);
  for (const keyword of keywords) {
    const needle = normalizeHeader(keyword);
    if (needle && normalized.includes(needle)) return keyword;
  }
  return undefined;
}

export type ClassifyInput = Pick<LedgerRow, "side" | "taxKind" | "evidence" | "item" | "vendor" | "tax" | "bizNo" | "date" | "supply">;

/** 한 건을 분류한다. 순수 함수라 테스트하기 쉽다. */
export function classify(row: ClassifyInput): Classification {
  const warnings: string[] = [];
  if (row.bizNo && !isValidBizNo(row.bizNo)) warnings.push("사업자등록번호 검증값 불일치");
  if (!row.date) warnings.push("거래일자 없음");
  const warning = warnings.length > 0 ? warnings.join(" · ") : undefined;

  const withWarning = (result: Classification): Classification =>
    warning ? { ...result, warning } : result;

  if (row.side === "sales") {
    if (row.taxKind === "zero") {
      return withWarning({
        status: "na",
        code: "sales-zero",
        label: "매출 · 영세율",
        reason: "영세율 매출은 매출세액이 0으로 계산됩니다.",
        warning,
      });
    }
    if (row.taxKind === "exempt") {
      return withWarning({
        status: "na",
        code: "sales-exempt",
        label: "매출 · 면세",
        reason: "면세 매출은 매출세액이 없습니다.",
        warning,
      });
    }
    return withWarning({
      status: "na",
      code: "sales",
      label: "매출 · 과세",
      reason: "매출세액으로 합산됩니다.",
      warning,
    });
  }

  if (row.taxKind === "exempt" || row.tax === 0) {
    return withWarning({
      status: "na",
      code: "no-tax",
      label: "매입 · 세액 없음",
      reason: row.taxKind === "exempt" ? "면세 매입은 매입세액이 없습니다." : "세액이 0인 거래라 공제할 세액이 없습니다.",
      warning,
    });
  }

  const haystack = `${row.item} ${row.vendor}`;
  for (const rule of PURCHASE_RULES) {
    if (rule.keywords.length === 0) continue;
    const keyword = findKeyword(haystack, rule.keywords);
    if (keyword) {
      return withWarning({
        status: rule.status,
        code: rule.code,
        label: rule.label,
        reason: rule.reason,
        keyword,
        warning,
      });
    }
  }

  if (row.evidence === "other") {
    const rule = getRule("evidence")!;
    return withWarning({
      status: rule.status,
      code: rule.code,
      label: rule.label,
      reason: rule.reason,
      warning,
    });
  }

  return withWarning({
    status: "ok",
    code: "default",
    label: "일반 매입",
    reason: "과세 매입으로 공제 대상입니다.",
    warning,
  });
}

/** 행의 실제 판정 (사용자가 바꾼 값이 있으면 그것을 따른다). */
export function effectiveStatus(row: LedgerRow): DeductStatus {
  return row.override ?? row.auto.status;
}

/** 분류를 적용해 새 행 배열을 만든다. */
export function classifyRows(rows: LedgerRow[]): LedgerRow[] {
  return rows.map((row) => ({ ...row, auto: classify(row) }));
}

/**
 * 같은 거래가 여러 파일에 겹쳐 들어온 경우를 표시한다.
 * (홈택스에서 기간을 겹쳐 내려받으면 실제로 자주 생긴다.)
 * 금액은 그대로 두고 경고만 붙인다 — 합계를 임의로 바꾸면 신고 금액이 틀어지기 때문.
 */
export function flagDuplicates(rows: LedgerRow[]): LedgerRow[] {
  const seen = new Map<string, LedgerRow>();
  return rows.map((row) => {
    const key = [row.side, row.date, row.bizNo, row.vendor, row.total, row.tax].join("|");
    const first = seen.get(key);
    if (first && row.date) {
      const warning = [row.auto.warning, "중복 의심(같은 거래가 두 번 있음)"].filter(Boolean).join(" · ");
      return { ...row, auto: { ...row.auto, warning } };
    }
    if (row.date) seen.set(key, row);
    return row;
  });
}
