# STEP 1. 환경 준비 실행 계획

## 1. 사전 점검 결과
- **Python**: `3.12.10` 설치 확인 (`uv` 미설치 상태이므로 표준 `python -m venv .venv` 사용 예정)
- **Git**: `2.56.0` 설치 확인, 원격 저장소 `origin` (`https://github.com/yuvin00/biztalk-antigravity.git`) 연결 및 `main` 브랜치 추적 중
- **`.env`**: 루트 디렉토리에 존재 확인 (보안 규칙에 따라 파일 내용은 열람/출력하지 않음)
- **`.gitignore`**: 현재 `.env`만 등록되어 있어 추가 항목 보완 필요

> **참고**: 현재 세션에는 `context7` MCP 도구가 직접 바인딩되어 있지 않아, 웹 검색으로 PyPI 최신 릴리스 버전을 사전 조사했습니다. 패키지 설치 단계에서 `langchain`과 `langchain-upstage` 간 의존성 호환성을 실제로 검증합니다.

---

## 2. 작업 단계

1. **디렉토리 구조 생성**
   - `backend/models/`, `backend/prompts/`, `backend/services/`, `backend/routers/`
   - `frontend/css/`, `frontend/js/`
2. **`.gitignore` 보완**
   - 기존 `.env` 유지 + `.venv/`, `__pycache__/`, `*.pyc`, `.DS_Store`, `node_modules/` 추가
3. **`backend/requirements.txt` 작성**
   - PyPI 기준 최신 버전 명시:
     - `fastapi==0.165.0`
     - `uvicorn==0.55.0`
     - `langchain==1.5.2`
     - `langchain-upstage==0.7.7`
     - `python-dotenv==1.2.4`
     - `pydantic==2.14.4`
4. **가상환경(`.venv`) 생성 및 의존성 설치 (사용자 승인 후 실행)**
   - `python -m venv .venv`
   - `.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt`
   - *(만약 `langchain==1.5.2`와 `langchain-upstage==0.7.7` 사이에 `langchain-core` 버전 충돌이 발생할 경우, 원인을 먼저 분석·보고하고 호환 버전을 합의한 뒤 조정합니다.)*
5. **설치 검증 및 문서 업데이트**
   - `.venv` 내 주요 패키지 임포트 및 버전 확인 (`pip list`)
   - `PRD_업무말투변환기.md` 내 `2. 완료 체크리스트` 해당 항목 및 `8. 단계별 구현 순서` STEP 1 체크 표시 업데이트
   - 필요 시 `AGENTS.md` 환경 설정 안내(`docs/plans/` 계획서 경로, `uv` 미설치 등) 최신화

---

## 3. 영향 범위
- 신규 생성: `backend/` 하위 디렉토리 및 `backend/requirements.txt`, `frontend/` 하위 디렉토리, `.venv/`
- 수정: `.gitignore`, `PRD_업무말투변환기.md` (체크리스트 및 단계 완료 표시)
- 미변경: `.env` (기존 파일 유지, 열람하지 않음)
