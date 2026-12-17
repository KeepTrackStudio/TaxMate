/**
 * 매입세액 공제 / 불공제 자동 분류 규칙.
 *
 * 부가가치세법의 기본 원칙만 담았다.
 * - 접대비(기업업무추진비)는 매입세액 공제 대상이 아니다.
 * - 비영업용 소형승용차의 구입·임차·유지 비용도 공제되지 않는다.
 * - 여객운송업(택시·철도·고속버스 등) 이용 요금도 공제되지 않는다.
 * - 사업과 직접 관련 없는 지출(개인적 사용)은 공제되지 않는다.
 * - 적격증빙(세금계산서·현금영수증·신용카드)이 없으면 공제받기 어렵다.
 *
 * 세무 판단이 애매한 항목은 "검토 필요"로 두고, 사용자가 한 번에 뒤집을 수 있게 한다.
 */
import type { Classification, DeductStatus, LedgerRow } from "./types";
import type { Locale } from "./locale";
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
    code: "transport",
    label: "여객운송",
    status: "no",
    keywords: [
      "택시",
      "카카오택시",
      "우버",
      "KTX",
      "SRT",
      "코레일",
      "열차",
      "기차",
      "고속버스",
      "시외버스",
      "리무진버스",
      "여객운송",
    ],
    reason: "택시·철도·고속버스 등 여객운송업 이용 요금은 매입세액 공제 대상이 아닙니다.",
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

/**
 * 영어 화면(글로벌 프리랜서·소상공인)용 분류 규칙.
 * 특정 국가의 세법이 아니라, 널리 통용되는 "공제 가능/불가/확인 필요" 기준을 쓴다.
 */
export const PURCHASE_RULES_EN: RuleDefinition[] = [
  {
    code: "fines",
    label: "Fines, tax and finance",
    status: "no",
    keywords: [
      "fine",
      "penalty",
      "late fee",
      "interest",
      "bank fee",
      "income tax",
      "vat payment",
      "tax payment",
      "dividend",
      "loan repayment",
      "capital repayment",
    ],
    reason: "Fines, penalties, tax payments and loan principal are not deductible business expenses.",
  },
  {
    code: "entertainment",
    label: "Meals & entertainment",
    status: "check",
    keywords: [
      "restaurant",
      "cafe",
      "coffee",
      "bar",
      "pub",
      "brewery",
      "dinner",
      "lunch",
      "drinks",
      "takeaway",
      "takeout",
      "catering",
      "bistro",
      "steakhouse",
    ],
    reason:
      "Meals are only partly deductible in most countries, and client entertainment is often not deductible at all. Keep the receipt and the business reason.",
  },
  {
    code: "vehicle",
    label: "Vehicle & fuel",
    status: "check",
    keywords: [
      "fuel",
      "petrol",
      "gasoline",
      "gas station",
      "diesel",
      "parking",
      "toll",
      "car rental",
      "car lease",
      "vehicle",
      "mileage",
      "tyre",
      "tire",
      "car wash",
      "motor insurance",
    ],
    reason:
      "Vehicle costs are deductible only for the business share of use. Log the business kilometres or mark them non-deductible.",
  },
  {
    code: "travel",
    label: "Travel & accommodation",
    status: "check",
    keywords: [
      "airline",
      "airways",
      "flight",
      "hotel",
      "airbnb",
      "booking.com",
      "train",
      "railway",
      "taxi",
      "uber",
      "lyft",
      "hostel",
      "resort",
    ],
    reason:
      "Business travel is usually deductible, but the trip has to be for work. Attach the itinerary or the client meeting.",
  },
  {
    code: "personal",
    label: "Personal spending",
    status: "no",
    keywords: [
      "grocery",
      "groceries",
      "grocer",
      "supermarket",
      "convenience store",
      "pharmacy",
      "gym",
      "fitness",
      "salon",
      "barber",
      "spa",
      "clothing",
      "shoes",
      "netflix",
      "spotify",
      "streaming",
      "gaming",
      "holiday",
      "vacation",
      "gift shop",
      "pet shop",
    ],
    reason: "This looks like personal spending rather than a business cost. Mark it deductible only with business evidence.",
  },
  {
    code: "software",
    label: "Software & subscriptions",
    status: "ok",
    keywords: [
      "subscription",
      "saas",
      "software",
      "license",
      "licence",
      "cloud",
      "hosting",
      "domain",
      "adobe",
      "notion",
      "slack",
      "zoom",
      "figma",
      "github",
      "google workspace",
      "microsoft 365",
    ],
    reason: "Software and subscriptions used for the business are deductible.",
  },
  {
    code: "office",
    label: "Office & supplies",
    status: "ok",
    keywords: [
      "stationery",
      "office supplies",
      "printer",
      "toner",
      "ink",
      "paper",
      "desk",
      "chair",
      "furniture",
      "postage",
      "courier",
      "shipping supplies",
    ],
    reason: "Office supplies and small equipment used in the business are deductible.",
  },
  {
    code: "marketing",
    label: "Marketing & advertising",
    status: "ok",
    keywords: [
      "advertising",
      "google ads",
      "facebook ads",
      "meta ads",
      "campaign",
      "marketing",
      "promotion",
      "branding",
      "design fee",
      "printing",
      "web design",
      "seo",
    ],
    reason: "Advertising and marketing costs for the business are deductible.",
  },
  {
    code: "professional",
    label: "Professional fees",
    status: "ok",
    keywords: [
      "accountant",
      "accounting",
      "bookkeeping",
      "legal",
      "lawyer",
      "consulting",
      "consultant",
      "audit",
      "notary",
      "tax advisor",
    ],
    reason: "Fees paid to accountants, lawyers and consultants for the business are deductible.",
  },
  {
    code: "evidence",
    label: "No valid receipt",
    status: "check",
    keywords: [],
    reason: "Without an invoice, card or cash receipt there is usually nothing to deduct. Attach the document if it exists.",
  },
];

export function rulesFor(locale: Locale): RuleDefinition[] {
  return locale === "en" ? PURCHASE_RULES_EN : PURCHASE_RULES;
}

const RULE_BY_CODE = new Map(
  [...PURCHASE_RULES, ...PURCHASE_RULES_EN].map((rule) => [rule.code, rule])
);

export function getRule(code: string): RuleDefinition | undefined {
  return RULE_BY_CODE.get(code);
}

function tokenKey(word: string): string {
  let w = word.toLowerCase();
  if (w.length > 4) {
    if (w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
    else if (w.endsWith("es") && !w.endsWith("ses")) w = w.slice(0, -2);
    else if (w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  }
  return w;
}

/**
 * 영문 키워드는 단어 단위로 찾는다.
 * ("spa" 가 "supplies paper" 에 걸리거나 "subscription" 이 "subscriptions" 를 놓치는 문제 방지)
 */
function findKeyword(text: string, keywords: string[]): string | undefined {
  if (!text) return undefined;
  const normalized = normalizeHeader(text);
  const tokens = new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9']+/)
      .filter(Boolean)
      .map(tokenKey)
  );

  for (const keyword of keywords) {
    const needle = normalizeHeader(keyword);
    if (!needle) continue;
    if (/^[a-z0-9 &'.-]+$/.test(keyword.toLowerCase())) {
      if (keyword.includes(" ")) {
        if (normalized.includes(needle)) return keyword;
        continue;
      }
      if (tokens.has(tokenKey(keyword))) return keyword;
      continue;
    }
    if (normalized.includes(needle)) return keyword;
  }
  return undefined;
}

export type ClassifyInput = Pick<
  LedgerRow,
  "side" | "taxKind" | "evidence" | "item" | "vendor" | "tax" | "bizNo" | "date" | "supply"
>;

/** 한 건을 분류한다. 순수 함수라 테스트하기 쉽다. */
export function classify(row: ClassifyInput, locale: Locale = "ko"): Classification {
  return locale === "en" ? classifyEn(row) : classifyKo(row);
}

function warningFor(row: ClassifyInput, locale: Locale): string | undefined {
  const warnings: string[] = [];
  // 사업자번호 검증값은 한국 번호 전용이다. 영어 화면의 Tax ID 에는 적용하지 않는다.
  if (locale === "ko" && row.bizNo && !isValidBizNo(row.bizNo)) {
    warnings.push("사업자등록번호 검증값 불일치");
  }
  if (!row.date) warnings.push(locale === "en" ? "Missing date" : "거래일자 없음");
  return warnings.length > 0 ? warnings.join(" · ") : undefined;
}

function classifyKo(row: ClassifyInput): Classification {
  const warning = warningFor(row, "ko");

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
      reason:
        row.taxKind === "exempt"
          ? "면세 매입은 매입세액이 없습니다."
          : "세액이 0인 거래라 공제할 세액이 없습니다.",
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

function classifyEn(row: ClassifyInput): Classification {
  const warning = warningFor(row, "en");
  const withWarning = (result: Classification): Classification =>
    warning ? { ...result, warning } : result;

  if (row.side === "sales") {
    if (row.taxKind === "zero") {
      return withWarning({
        status: "na",
        code: "sales-zero",
        label: "Income · zero-rated",
        reason: "Zero-rated income carries no tax.",
        warning,
      });
    }
    if (row.taxKind === "exempt") {
      return withWarning({
        status: "na",
        code: "sales-exempt",
        label: "Income · exempt",
        reason: "Exempt income carries no tax.",
        warning,
      });
    }
    return withWarning({
      status: "na",
      code: "sales",
      label: "Income",
      reason: "Counted as income for the period.",
      warning,
    });
  }

  const haystack = `${row.item} ${row.vendor}`;
  for (const rule of PURCHASE_RULES_EN) {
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
    label: "General expense",
    reason: "An ordinary business expense, treated as deductible.",
    warning,
  });
}

/** 행의 실제 판정 (사용자가 바꾼 값이 있으면 그것을 따른다). */
export function effectiveStatus(row: LedgerRow): DeductStatus {
  return row.override ?? row.auto.status;
}

/** 분류를 적용해 새 행 배열을 만든다. */
export function classifyRows(rows: LedgerRow[], locale: Locale = "ko"): LedgerRow[] {
  return rows.map((row) => ({ ...row, auto: classify(row, locale) }));
}

/**
 * 같은 거래가 여러 파일에 겹쳐 들어온 경우를 표시한다.
 * (홈택스에서 기간을 겹쳐 내려받으면 실제로 자주 생긴다.)
 * 금액은 그대로 두고 경고만 붙인다 — 합계를 임의로 바꾸면 신고 금액이 틀어지기 때문.
 */
export function flagDuplicates(rows: LedgerRow[], locale: Locale = "ko"): LedgerRow[] {
  const seen = new Map<string, LedgerRow>();
  const label = locale === "en" ? "Possible duplicate (same entry twice)" : "중복 의심(같은 거래가 두 번 있음)";
  return rows.map((row) => {
    const key = [row.side, row.date, row.bizNo, row.vendor, row.total, row.tax].join("|");
    const first = seen.get(key);
    if (first && row.date) {
      const warning = [row.auto.warning, label].filter(Boolean).join(" · ");
      return { ...row, auto: { ...row.auto, warning } };
    }
    if (row.date) seen.set(key, row);
    return row;
  });
}
