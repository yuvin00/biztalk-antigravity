# Swagger UI & 백엔드 API 테스트 결과

- **테스트 일시**: 2026-12-04 17:45~17:48 (KST)
- **대상 서버**: `http://127.0.0.1:8000` (`http://localhost:8000/docs`)
- **실행 환경**: `uvicorn main:app --host 127.0.0.1 --port 8000` (Python 3.12.10, `.venv`)

---

## 1. Playwright MCP Swagger UI 테스트 결과

### 1.1 Swagger UI 접속 (`GET /docs`)
- **상태**: 통과 (`200 OK`)
- **확인 내용**: `업무 말투 변환기 API` (`1.0.0`, OAS 3.1), `POST /api/convert`, `GET /health` 및 스키마(`ConvertRequest`, `ConvertResponse`) 정상 렌더링 확인

### 1.2 `GET /health` 실행 결과
- **HTTP 상태 코드**: `200`
- **응답 본문**:
  ```json
  {
    "status": "ok"
  }
  ```
- **화면 캡처**: `get_health_swagger-2026-12-04T08-47-22-595Z.png`

### 1.3 `POST /api/convert` 실행 결과
- **요청 본문**:
  ```json
  {
    "text": "내일까지 보고서 제출 어려울 것 같음",
    "target_audience": "boss"
  }
  ```
- **HTTP 상태 코드**: `200`
- **응답 본문**:
  ```json
  {
    "converted_text": "죄송합니다만, 현재 진행 상황을 고려해 볼 때 보고서 제출이 내일까지 어려울 것 같습니다.",
    "target_audience": "boss",
    "original_text": "내일까지 보고서 제출 어려울 것 같음"
  }
  ```
- **응답 헤더**: `access-control-allow-origin: *`, `content-type: application/json`
- **화면 캡처**: `post_convert_swagger-2026-12-04T08-48-03-580Z.png`

---

## 2. 추가 엔드포인트 및 유효성 검증 결과 (`httpx`)

| 테스트 항목 | 요청 | 상태 코드 | 결과 |
|---|---|---|---|
| 정적 페이지 루트 (`GET /`) | - | `200` | `{"message": "프론트엔드(frontend/index.html)가 아직 생성되지 않았습니다.", "docs_url": "/docs"}` (STEP 3 미구현 상태 정상 안내) |
| 공백 입력 검증 (`POST /api/convert`) | `{"text": " ", "target_audience": "boss"}` | `422` | Pydantic 유효성 오류 정상 반환 |
| 미허용 수신 대상 검증 (`POST /api/convert`) | `{"text": "테스트", "target_audience": "unknown"}` | `422` | `Literal["boss", "colleague", "client", "team"]` 검증 오류 정상 반환 |
