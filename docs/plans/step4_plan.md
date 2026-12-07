# STEP 4. 배포 실행 계획

> `PRD_업무말투변환기.md`의 STEP 4 배포 및 `https://biztalk-antigravity-nine.vercel.app`의 `{"detail":"Not Found"}` 오류 해결을 위한 실행 계획입니다.

---

## 1. 문제 원인 분석 결과

배포 URL(`https://biztalk-antigravity-nine.vercel.app`) 진단 결과:
- `GET /`, `GET /health`, `GET /docs`, `GET /openapi.json`, `GET /api/index`, `POST /api/convert` 모두 `404 {"detail":"Not Found"}` 응답 반환.
- `Origin` 헤더 포함 요청 시 `Access-Control-Allow-Origin: *` 헤더가 반환되어, `api/index.py` → `backend/main.py`의 FastAPI `app` 자체는 정상 실행됨을 확인.
- **근본 원인**: `vercel.json`의 `"rewrites": [{"source": "/(.*)", "destination": "/api/index"}]` 규칙이 모든 요청 경로를 `/api/index`로 치환하면서 FastAPI에 원본 URI 경로가 전달되지 않아 모든 라우트 매칭이 실패함.

---

## 2. 수정 내용

1. **Vercel FastAPI Zero-Config 전환 (`vercel.json`, `pyproject.toml`)**
   - `vercel.json`: 기존 `functions."api/index.py".includeFiles` (`"{backend,frontend}/**"`) 설정은 그대로 보존해 `backend/`와 `frontend/` 정적 파일 번들링을 유지하고, 경로 치환을 일으키는 `"rewrites"` 블록만 제거합니다.
   - `pyproject.toml`: `[tool.vercel]` `entrypoint = "api.index:app"`를 명시해 Vercel이 프로젝트 전체 트래픽을 `api/index.py`의 FastAPI `app`으로 직접 연결하도록 구성합니다.
2. **CORS 허용 출처 제한 (`backend/main.py`)**
   - 배포 환경(`https://biztalk-antigravity-nine.vercel.app`) 및 로컬(`http://localhost:8000`)에서는 프론트엔드(`API_BASE = ""`)와 API가 동일 출처(Same-Origin)이므로 별도 CORS 허용이 불필요합니다.
   - 다만 PRD 체크리스트 및 로컬 개발 주소 호출을 위해 와일드카드(`"*"`)를 제거하고 아래 출처만 명시적으로 허용합니다:
     - `https://biztalk-antigravity-nine.vercel.app`
     - `http://localhost:8000`
     - `http://127.0.0.1:8000`

---

## 3. 검증 계획

1. **로컬 검증**:
   - `uvicorn` 로컬 서버 기동 (또는 FastAPI `TestClient`)으로 `api.index:app` 기준 아래 항목 검증:
     - `GET /` → `200 OK`, `frontend/index.html` HTML 반환
     - `GET /css/style.css`, `GET /js/app.js` → `200 OK`
     - `GET /health` → `200 OK` (`{"status": "ok"}`)
     - `GET /docs` → `200 OK` (Swagger UI)
     - `POST /api/convert` → `200 OK` (실제 Upstage Solar-Pro4 변환 응답 확인)
     - `Origin` 헤더별 CORS 검증 (허용 도메인 포함 / 미허용 도메인 제외)
2. **GitHub 푸시 및 Vercel 재배포**:
   - 사용자 확인 후 변경 사항 커밋 및 `origin/main` 푸시 → Vercel 자동 재배포.
3. **실제 배포 URL 검증 (`https://biztalk-antigravity-nine.vercel.app`)**:
   - `GET /` 프론트엔드 HTML 및 `/css/style.css`, `/js/app.js` 접속 확인
   - `GET /health`, `GET /docs` 응답 확인
   - `POST /api/convert` 실제 변환 API 동작 확인 (및 브라우저 E2E 확인)
4. **문서 최신화**:
   - `PRD_업무말투변환기.md`의 배포 체크리스트 및 `STEP 4. 배포`, 부록 `vercel.json`/`pyproject.toml` 반영
   - `AGENTS.md` 프로젝트 구조 최신화
