# TaxMate — 홈택스 매입매출·부가세 정리기

홈택스에서 내려받은 **전자세금계산서 · 현금영수증 · 사업용 신용카드** 엑셀(.xlsx/.xls)·CSV를 올리면
열 이름을 스스로 찾아 읽고, **공제·불공제를 자동 분류**한 뒤 **예상 부가세**를 계산해 주는 브라우저 도구입니다.
정리 결과는 세무사 제출용 엑셀과 장부 정리용 CSV로 바로 내보낼 수 있습니다.

- **파일은 서버로 가지 않습니다.** 파싱·분류·계산·내보내기 전부 브라우저 안에서 끝납니다.
- 회원가입·로그인·설치가 없습니다.
- 운영: KeepTrackStudio · https://keeptrackstudio.github.io/
- 라이브: https://taxmate-jet.vercel.app (Vercel `taxmate` 프로젝트 · GitHub `KeepTrackStudio/TaxMate`)

## 핵심 기능

| 영역 | 내용 |
| --- | --- |
| 입력 | `.xlsx` `.xls` `.csv`(UTF-8 / EUC-KR), 여러 파일 동시 업로드, 드래그 앤 드롭, 1클릭 샘플 체험 |
| 열 자동 인식 | 거래일자·상호·사업자등록번호·품목·공급가액·세액·합계·과세/증빙 구분·비고 (표마다 다른 열 이름 대응) |
| 표 처리 | 위에 붙은 제목 줄 건너뛰기, 머리글 자동 탐색, 합계/빈 줄 제외, 시트 자동 선택 |
| 값 정리 | 날짜(2026-07-03 / 2026.7.3 / 20260703 / 엑셀 일련번호), 금액(쉼표·원·괄호 음수), 사업자번호 체크섬 · 앞자리 0 복구 |
| 분류 | 접대비·승용차·유류비·식대·개인적 사용 의심·적격증빙 여부 규칙 + 사용자 수동 토글 |
| 요약 | 매출세액, 공제/불공제/검토 필요 매입세액, 예상 납부·환급 세액, 검토 항목 반영 시 세액 |
| 경고 | 세액≠공급가액 10%, 사업자번호 검증 불일치, 거래일자 없음, 중복 의심 거래 |
| 내보내기 | `.xlsx` 3시트(요약·매입매출장·불공제-검토, 천 단위 서식·필터, 사업자번호는 텍스트 서식) / UTF-8 BOM `.csv` |

## 처리 흐름

```
업로드 (File)
  → src/lib/read-file.ts      파일 → 2차원 배열 표(시트 목록), CSV 인코딩 자동 감지
  → src/lib/normalize.ts      머리글 탐색, 열 매핑, 값 정리(날짜·금액·사업자번호)
  → src/lib/pipeline.ts       시트 선택, 매입/매출 방향, 파일 합치기
  → src/lib/classify.ts       공제·불공제 자동 분류, 중복 표시
  → src/lib/summary.ts        매출세액·매입세액·예상 세액 계산
  → src/lib/export-ledger.ts  xlsx·CSV 생성
```

모든 모듈은 화면과 분리된 순수 함수라 `tests/verify.ts`에서 그대로 검증합니다.

## 공제·불공제 규칙

`src/lib/classify.ts`의 `PURCHASE_RULES`가 화면의 기준표와 실제 분류에 함께 쓰입니다.

| 규칙 | 판정 | 근거(요약) |
| --- | --- | --- |
| 접대비·기업업무추진비·골프·유흥 | 불공제 | 부가가치세법 제39조 |
| 비영업용 소형승용차(구입·임차·유지) | 불공제 | 부가가치세법 제39조 |
| 유류비 | 검토 필요 | 영업용 차량이면 공제 |
| 식대·음료 | 검토 필요 | 복리후생비와 접대비 구분 |
| 개인적 사용 의심(마트·의류·여행 등) | 검토 필요 | 사업 관련 증빙 확인 |
| 적격증빙 아님 | 검토 필요 | 세금계산서·현금영수증·카드 외 |
| 일반 과세 매입 | 공제 | — |
| 면세·영세율 | 해당 없음 | 세액 없음 / 매출세액 0 |

`검토 필요`는 **보수적으로 불공제로 계산**하고, 요약 카드에서 “모두 공제로”를 누르면
예상 세액이 얼마로 바뀌는지 함께 보여 줍니다. 실제 판단은 사용자가 합니다.

## 시작하기

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # 프로덕션 빌드
npm start          # 빌드 결과 실행
npm test           # 단위 검증 58건 (tsx tests/verify.ts)
npm run samples    # public/samples/*.xlsx, *.csv 다시 만들기
```

요구 사항: Node 22 이상.

### 환경 변수

`.env.example` 참고.

```
NEXT_PUBLIC_ADSENSE_CLIENT=   # 없으면 광고 스크립트·광고 영역을 그리지 않음
NEXT_PUBLIC_SITE_URL=https://taxmate-jet.vercel.app
```

`public/ads.txt`에는 애드센스 게시자 ID가 들어 있습니다
(`google.com, pub-5313226781714329, DIRECT, f08c47fec0942fa0`).

## 테스트

`npm test`는 다음을 검사합니다.

1. 열 이름 자동 인식(다른 이름·괄호·제목 줄)과 매입/매출 추정
2. 값 정리: 금액·날짜·사업자등록번호(체크섬 포함, 엑셀에서 앞자리 0이 잘린 9자리는 10자리로 복구)
3. 샘플 xlsx·csv 파싱(매입 세금계산서 9건, 카드 6건, 매출 6건)
4. 공제·불공제 분류, 사용자 토글 우선순위
5. 부가세 합산(매출세액 720,000 / 공제 261,000 / 불공제 132,000 / 검토 66,700 / 납부 459,000)
6. xlsx·csv 왕복(시트 이름, 16개 열, 숫자 서식, BOM, 따옴표 이스케이프)
7. 중복 표시와 신고 기간(분기) 계산
8. 소스·샘플에 **한자·일본어 문자 0건**

브라우저 종단 검증(선택):

```bash
npx next start -p 3100 &
python3 scripts/e2e.py http://127.0.0.1:3100   # 업로드 → 요약 → xlsx/csv 내보내기까지 확인
python3 scripts/capture.py http://127.0.0.1:3100  # docs/preview-*.png 캡처
```

`scripts/e2e.py`, `scripts/capture.py`는 이 저장소 전용 headless Chromium(Playwright)을 씁니다.
공유 브라우저 프로필은 사용하지 않습니다. 컨테이너에서 시스템 라이브러리가 없을 때는
`LD_LIBRARY_PATH`에 준비된 sysroot 경로를 지정해 실행합니다.

## 폴더 구조

```
src/app/            layout · 랜딩(page) · privacy · terms · robots · sitemap · icon
src/components/     TaxMateApp(클라이언트) · LedgerTable · SummaryPanel · AdSlot · 헤더/푸터/로고
src/lib/            read-file · normalize · pipeline · classify · summary · export-ledger · sample · site
tests/verify.ts     단위 검증
scripts/            make-samples(ts) · capture.py · e2e.py · assets.py · og.html
public/             ads.txt · og.png · favicon.ico · samples/
docs/               preview-*.png (화면 검수용 캡처)
```

## 배포

1. GitHub에 올리고 Vercel에서 Import (프레임워크: Next.js, 빌드: `npm run build`).
2. 환경 변수에 `NEXT_PUBLIC_ADSENSE_CLIENT`, `NEXT_PUBLIC_SITE_URL` 지정.
3. 배포 후 `https://<도메인>/ads.txt`가 그대로 열리는지, `/privacy`·`/terms`·`/sitemap.xml`이
   응답하는지 확인.
4. 서치 콘솔에 사이트맵 제출.

## 한계와 면책

- 계산 결과는 입력한 장부에 따른 **참고 값**입니다. 신고 세액은 거래의 사실관계, 신고 유형
  (일반·간이·법인), 세법 개정에 따라 달라집니다.
- 자동 분류는 품목·상호의 단어를 기준으로 합니다. 같은 지출이라도 실제 용도에 따라 판정이 달라질 수
  있으므로 표에서 직접 바꿔 주세요.
- 간이과세자의 매입세액 공제(업종별 공제율)는 반영하지 않습니다.
- TaxMate는 국세청·홈택스와 제휴 관계가 없는 민간 도구입니다.
