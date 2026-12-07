"""LangChain과 Upstage Solar-Pro4를 이용한 말투 변환 서비스 모듈."""

import os
from functools import lru_cache

from dotenv import find_dotenv, load_dotenv
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_upstage import ChatUpstage

from models.schemas import TargetAudience
from prompts.templates import PROMPTS

# 프로젝트 루트의 .env 파일을 탐색해 환경 변수 로드
load_dotenv(find_dotenv())

MODEL_NAME = "solar-pro4"

_PROMPT_TEMPLATE = ChatPromptTemplate.from_messages(
    [
        ("system", "{system_prompt}"),
        ("human", "{text}"),
    ]
)


@lru_cache(maxsize=1)
def _get_chain():
    """Upstage ChatUpstage 기반 LCEL 변환 체인을 생성해 반환합니다."""
    if not os.getenv("UPSTAGE_API_KEY"):
        raise RuntimeError("UPSTAGE_API_KEY 환경 변수가 설정되어 있지 않습니다.")

    llm = ChatUpstage(model=MODEL_NAME)
    return _PROMPT_TEMPLATE | llm | StrOutputParser()


async def convert_tone(text: str, target_audience: TargetAudience) -> str:
    """원문 텍스트를 지정된 수신 대상의 업무 말투로 변환합니다."""
    system_prompt = PROMPTS[target_audience]
    chain = _get_chain()
    result = await chain.ainvoke({"system_prompt": system_prompt, "text": text})
    return result.strip()
