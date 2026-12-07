"""업무 말투 변환기 FastAPI 메인 애플리케이션."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from routers import convert

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"

app = FastAPI(
    title="업무 말투 변환기 API",
    description="입력한 문장을 수신 대상에 맞는 비즈니스 말투로 변환하는 API 서버입니다.",
    version="1.0.0",
)

ALLOWED_ORIGINS = [
    "https://biztalk-antigravity-nine.vercel.app",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(convert.router, prefix="/api")

# 프론트엔드 정적 리소스(css, js) 마운트
for sub_dir in ("css", "js"):
    static_path = FRONTEND_DIR / sub_dir
    if static_path.is_dir():
        app.mount(f"/{sub_dir}", StaticFiles(directory=static_path), name=sub_dir)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    """서버 상태 확인용 헬스 체크 엔드포인트."""
    return {"status": "ok"}


@app.get("/", include_in_schema=False)
async def serve_index():
    """루트 경로 접속 시 프론트엔드 index.html을 반환합니다."""
    index_file = FRONTEND_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return JSONResponse(
        {
            "message": "프론트엔드(frontend/index.html)가 아직 생성되지 않았습니다.",
            "docs_url": "/docs",
        }
    )
