# STEP 2. 백엔드 구현 실행 계획

> 원칙 2(조사 먼저, 구현 나중)에 따라 코드 작성 전 Upstage Solar-Pro4 연동 방식과 설치된 패키지(`langchain-upstage==0.7.7`) 명세를 먼저 조사하고 구현 계획을 수립합니다.

---

## 1. Upstage Solar-Pro4 연동 방식 조사 결과

### 1.1 패키지 및 클래스 명세 (`.venv` 설치 버전 검증 완료)
- **패키지**: `langchain-upstage==0.7.7`, `langchain==1.5.2`, `langchain-core==1.8.5`
- **핵심 클래스**: `from langchain_upstage import ChatUpstage`
- **주요 파라미터 및 동작 (`chat_models.py` 직접 확인)**:
  - `model` (내부 필드 `model_name`): 기본값은 `"solar-mini"`이므로 **반드시 Solar-Pro4 모델명을 명시**해야 합니다.
  - `api_key` (내부 필드 `upstage_api_key`): 생략 시 환경 변수 `UPSTAGE_API_KEY`를 자동 로드합니다.
  - `base_url` (내부 필드 `upstage_api_base`): 기본값 `"https://api.upstage.ai/v1/solar"` (환경 변수 `UPSTAGE_API_BASE`로 재정의 가능).
  - 비동기 호출: 내부적으로 `openai.AsyncOpenAI`를 사용하므로 FastAPI 비동기 엔드포인트에서 `await llm.ainvoke(...)`로 블로킹 없이 호출할 수 있습니다.
- **프롬프트 체인 구성**:
  - `langchain_core.prompts.ChatPromptTemplate` + `ChatUpstage` + `StrOutputParser` (LCEL 파이프라인) 또는 `[SystemMessage, HumanMessage]` 호출

### 1.2 모델 ID 확인 (문서 간 차이 해소)
- `개요서_업무말투변환기.md`에는 `Solar-Pro3`와 `Solar-Pro4`가 혼재되어 있고, `PRD_업무말투변환기.md`에는 `model="solar-Pro4"`(대문자 `P`)가 예시로 적혀 있습니다.
- Upstage Console 공식 문서 확인 결과:
  - **Solar Pro 3** (`solar-pro3` 계열)는 **Deprecated(지원 종료)** 처리되었습니다.
  - **Solar Pro 4**의 공식 대소문자 구분 모델 ID는 소문자 **`solar-pro4`** 또는 **`solar-pro-4`**입니다.
- 따라서 구현 시에는 공식 별칭인 **`solar-pro4`** (또는 `solar-pro-4`)를 사용하는 것이 안전합니다.

---

## 2. 구현 파일 및 순서 (`PRD` 8장 기준)

1. **`backend/models/schemas.py`**
   - `ConvertRequest`:
     - `text: str` (`min_length=1`, 공백만 입력 시 유효성 오류 처리)
     - `target_audience: Literal["boss", "colleague", "client", "team"]`
   - `ConvertResponse`:
     - `converted_text: str`
     - `target_audience: str`
     - `original_text: str`
2. **`backend/prompts/templates.py`**
   - 수신 대상 4종(`boss`, `colleague`, `client`, `team`)별 시스템 프롬프트 딕셔너리 `PROMPTS` 정의 (PRD 5장 기준, 불필요한 부연 설명 없이 변환된 메시지만 출력하도록 지침 정교화)
3. **`backend/services/tone_converter.py`**
   - `load_dotenv(find_dotenv())`로 프로젝트 루트 `.env`의 `UPSTAGE_API_KEY` 로드 (`cd backend` 실행 시에도 루트 `.env` 탐색 보장)
   - `ChatUpstage(model="solar-pro4")` + `ChatPromptTemplate` + `StrOutputParser`로 비동기 변환 함수 `convert_tone(text, target_audience)` 구현
4. **`backend/routers/convert.py`**
   - `APIRouter()` 생성 및 `POST /convert` (`main.py`에서 `/api` prefix 연결 → `POST /api/convert`) 구현
   - Pydantic 검증 오류는 FastAPI 기본 `422`, LLM 호출 예외는 `HTTPException(status_code=500, detail="LLM API 호출 중 오류가 발생했습니다.")` 반환
5. **`backend/main.py`**
   - `FastAPI` 앱 생성 (제목/설명 메타데이터 포함 → Swagger UI `/docs` 제공)
   - `CORSMiddleware` 설정 (`allow_origins=["*"]`, `allow_methods=["*"]`, `allow_headers=["*"]` — STEP 4 배포 시 실제 도메인으로 제한)
   - `GET /health` → `{"status": "ok"}`
   - `convert.router`를 `prefix="/api"`로 등록
   - 정적 파일(`frontend/index.html`, `css/`, `js/`) 라우팅:
     - `GET /` 요청 시 `../frontend/index.html`이 존재하면 `FileResponse` 반환 (STEP 3 구현 전에도 서버 기동이 실패하지 않도록 존재 여부 확인 후 서빙)
     - `../frontend/css`, `../frontend/js` 등 정적 리소스 마운트/서빙

---

## 3. 사용자 확인 필요 사항

구현 시작 전 아래 사항을 확인해 주세요:
1. **모델명**: PRD 예시의 `"solar-Pro4"` 대신 Upstage 공식 소문자 별칭 **`"solar-pro4"`**로 적용할까요?
2. **프론트엔드 정적 서빙 방식**: `backend/main.py`에서 `GET /`로 `frontend/index.html`을 서빙하고 `/css`, `/js` 정적 경로를 함께 연결해도 될까요? (STEP 3에서 `index.html` 작성 시 `http://localhost:8000`에서 바로 열리도록 구성)
3. **`.env` 키 준비 여부**: `POST /api/convert` 실제 동작 테스트를 위해 루트 `.env`에 유효한 `UPSTAGE_API_KEY`가 설정되어 있는지 확인 부탁드립니다.

---

## 4. 검증 결과 (완료)

1. **서버 기동 및 기본 엔드포인트**: `uvicorn main:app --host 127.0.0.1 --port 8000`
   - `GET /health` → `200 OK` (`{"status": "ok"}`)
   - `GET /docs` → `200 OK` (Swagger UI 확인)
   - `GET /` → `200 OK` (STEP 3 `index.html` 구현 전 안내 JSON 응답, 생성 후 자동 `FileResponse` 반환)
   - `OPTIONS /api/convert` → `200 OK`, `Access-Control-Allow-Origin: *`
2. **유효성 검증 (`422`)**:
   - 공백 텍스트 입력 → `422`
   - 허용되지 않은 `target_audience` 입력 → `422`
3. **실제 Solar-Pro4 (`solar-pro4`) 변환 호출 (`200`)**:
   - `boss`, `colleague`, `client`, `team` 4종 모두 `200 OK` 및 대상별 어조 변환 확인
4. **문서 업데이트**:
   - `PRD_업무말투변환기.md` 백엔드 체크리스트 9개 항목 및 `STEP 2. 백엔드 구현` 완료(`[x]`) 표시
   - `AGENTS.md` 확정 모델명(`solar-pro4`) 반영
