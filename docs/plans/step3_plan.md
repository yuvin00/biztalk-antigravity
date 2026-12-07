# STEP 3. 프론트엔드 구현 실행 계획

> 사용자가 제시한 **Frontend Design Plan ("The Professional Desk Tool")**과 `PRD_업무말투변환기.md` 완료 기준을 결합하여 프론트엔드 구현을 진행합니다.

---

## 1. 사전 확인 결과 (백엔드 연동 사양)

`backend/main.py`, `backend/models/schemas.py`, `backend/routers/convert.py` 확인 결과:
- **정적 파일 서빙**: `GET /` → `frontend/index.html`, `/css` → `frontend/css`, `/js` → `frontend/js`
- **변환 API (`POST /api/convert`)**:
  - **요청 JSON**: `{"text": "<1자 이상, 공백 제외 문자열>", "target_audience": "boss" | "colleague" | "client" | "team"}`
  - **성공 응답 (`200 OK`)**: `{"converted_text": "...", "target_audience": "...", "original_text": "..."}`
  - **오류 응답**: `422` (입력 유효성 오류), `500` (`{"detail": "LLM API 호출 중 오류가 발생했습니다."}`)

---

## 2. 디자인 시스템 및 레이아웃 명세 (사용자 디자인 계획 반영)

### 2.1 컬러 시스템
- **Deep Ground**: `#0F172A` (미드나이트 네이비 — 메인 배경)
- **Elevated Desk**: `#1E293B` (슬레이트 그레이 — 입·출력 패널 배경, 글래스모피즘 + `1px solid rgba(255,255,255,0.08)` 마이크로 보더)
- **Smart Light (Primary)**: `#6366F1` (인디고 블루 — 메인 변환 버튼, 선택된 수신 대상 강조)
- **Success Mint (Accent)**: `#10B981` (에메랄드 민트 — 복사 버튼 강조 및 복사 완료 피드백)
- **Sharp White**: `#F1F5F9` (라이트 본 슬레이트 — 메인 텍스트 및 레이블)
- **Sub Gray**: `#64748B` (뮤티드 슬레이트 — 부가 설명 및 플레이스홀더)

### 2.2 타이포그래피
- **Display Font**: `Outfit` (Google Fonts)
- **Body Font**: `Pretendard` / `Inter` (+ 시스템 산세리프 폴백)
- **Scale**:
  - `h1`: `1.875rem` (`30px`), semi-bold, `letter-spacing: -0.02em`
  - `Label/Eyebrow`: `0.875rem` (`14px`), bold, `letter-spacing: 0.05em`, uppercase
  - `Textarea Body`: `1rem` (`16px`), regular, `line-height: 1.6`

### 2.3 레이아웃 및 시그니처 인터랙션
- **좌우 대칭 2단 스플릿 패널**:
  - 좌측(`INPUT AREA`): 원문 입력창(`#inputText`), 수신 대상 4종 버튼(`.target-btn[data-target]`), 선택 대상 어조 마이크로 가이드라인(타이핑 표시), `[변환하기]` 버튼(`#convertBtn`)
  - 우측(`CONVERTED RESULT`): 변환 결과 출력창(`#outputText`), 에디터풍 블록 커서(`█`) 깜빡임 로딩 표시 + 완료 시 부드러운 텍스트 등장 효과, `[결과 복사하기]` 버튼(`#copyBtn`)
  - 모바일(`<= 840px`)에서는 상하 1단 스택으로 반응형 전환

---

## 3. 구현 파일 및 순서

1. **`frontend/index.html`**: 시맨틱 마크업, 구글 폰트(`Outfit`) 및 `Pretendard`/`Inter` CDN 연결, 2단 스플릿 구조 및 접근성 속성(`aria-pressed`, `aria-live`, `aria-busy`) 구성
2. **`frontend/css/style.css`**: 디자인 토큰, 글래스모피즘/마이크로 보더, 수신 대상 `.active` 글로우 보더, 블록 커서(`█`) 깜빡임 로딩 및 텍스트 전환 애니메이션, 반응형 레이아웃
3. **`frontend/js/app.js`**:
   - 수신 대상 4종 단일 선택 토글 + 하단 어조 가이드라인 타이핑 효과
   - `convertTone()`: 입력/대상 검증 → 블록 커서 로딩 ON → `POST ${API_BASE}/api/convert` 호출 → 결과 출력 및 전환 효과 → 로딩 OFF
   - `copyResult()`: 클립보드 복사(폴백 포함) 및 에메랄드 민트 `"복사 완료"` 피드백

---

## 4. 검증 결과 (완료)
- **정적 서빙 및 렌더링 (`http://127.0.0.1:8000/`)**:
  - `frontend/index.html`, `frontend/css/style.css`, `frontend/js/app.js` 정상 로드 및 콘솔 에러 0건 확인
  - 데스크톱(`1280x840`) 2단 스플릿 레이아웃 및 모바일(`390x844`) 반응형 스택 레이아웃 확인
- **핵심 기능 E2E 검증 (Playwright)**:
  - 원문 입력(`#inputText`) 및 수신 대상 4종(`.target-btn`) 단일 선택 토글 + 하단 어조 가이드라인 표시 확인
  - `[변환하기]` 클릭 시 로딩 표시(`#loadingIndicator`) 작동 및 `POST /api/convert` 호출 후 변환 결과(`#outputText`) 출력 확인 (`boss`, `client`, `team` 테스트)
  - `[결과 복사하기]` 클릭 시 클립보드 복사(Clipboard API 실패 시 `execCommand` 폴백 포함) 및 `"복사 완료 ✓"` 피드백 확인
- **문서 최신화**:
  - `PRD_업무말투변환기.md` 프론트엔드 완료 체크리스트 6개 항목 및 `STEP 3. 프론트엔드 구현` 완료(`[x]`) 반영
