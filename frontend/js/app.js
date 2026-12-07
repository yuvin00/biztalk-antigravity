const API_BASE = window.location.protocol === "file:" ? "http://localhost:8000" : "";

const AUDIENCE_GUIDES = {
  boss: "상사 / 임원 · 격식 있는 경어체로 공손하고 간결하게 조율합니다.",
  colleague: "타팀 동료 · 정중하면서도 협조적인 업무 어조로 다듬습니다.",
  client: "고객 / 외부 · 친절하고 신뢰감을 주는 서비스 어조로 변환합니다.",
  team: "팀 내 동료 · 핵심을 빠르게 전달하는 간결한 실무 어조로 바꿉니다.",
};

const inputTextEl = document.getElementById("inputText");
const outputTextEl = document.getElementById("outputText");
const convertBtn = document.getElementById("convertBtn");
const copyBtn = document.getElementById("copyBtn");
const loadingIndicator = document.getElementById("loadingIndicator");
const outputStage = document.getElementById("outputStage");
const audienceGuideEl = document.getElementById("audienceGuide");
const inputErrorEl = document.getElementById("inputError");
const outputStatusEl = document.getElementById("outputStatus");
const targetButtons = document.querySelectorAll(".target-btn");

let guideTimer = null;
let copyResetTimer = null;

/**
 * 선택된 수신 대상에 맞는 어조 가이드를 하단에 타이핑 효과로 표시합니다.
 */
function renderAudienceGuide(target) {
  const guideText = AUDIENCE_GUIDES[target];
  if (!guideText) return;

  if (guideTimer) {
    clearInterval(guideTimer);
    guideTimer = null;
  }

  audienceGuideEl.classList.add("is-active");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) {
    audienceGuideEl.textContent = guideText;
    return;
  }

  audienceGuideEl.textContent = "";
  let index = 0;
  guideTimer = setInterval(() => {
    index += 1;
    audienceGuideEl.textContent = guideText.slice(0, index);
    if (index >= guideText.length) {
      clearInterval(guideTimer);
      guideTimer = null;
    }
  }, 16);
}

/**
 * 오류/안내 피드백을 지정된 요소에 표시하거나 숨깁니다.
 */
function setFeedback(el, message = "", isError = false) {
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    el.classList.remove("is-error");
    return;
  }
  el.textContent = message;
  el.classList.toggle("is-error", isError);
  el.hidden = false;
}

/**
 * 수신 대상 버튼 단일 선택을 처리합니다.
 */
function selectAudience(selectedBtn) {
  targetButtons.forEach((btn) => {
    const isSelected = btn === selectedBtn;
    btn.classList.toggle("active", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
  });

  setFeedback(inputErrorEl, "");
  renderAudienceGuide(selectedBtn.dataset.target);
}

/**
 * API 호출 중 로딩 UI 상태를 제어합니다.
 */
function setLoading(isLoading) {
  convertBtn.disabled = isLoading;
  convertBtn.textContent = isLoading ? "변환 중..." : "변환하기";
  loadingIndicator.hidden = !isLoading;
  outputStage.setAttribute("aria-busy", String(isLoading));
}

/**
 * 입력 텍스트와 수신 대상을 검증한 뒤 말투 변환 API를 호출합니다.
 */
async function convertTone() {
  const rawText = inputTextEl.value;
  const trimmedText = rawText.trim();
  const activeTarget = document.querySelector(".target-btn.active")?.dataset.target;

  setFeedback(inputErrorEl, "");
  setFeedback(outputStatusEl, "");

  if (!trimmedText) {
    setFeedback(inputErrorEl, "변환할 원문을 입력해 주세요.", true);
    inputTextEl.focus();
    return;
  }

  if (!activeTarget) {
    setFeedback(inputErrorEl, "수신 대상을 하나 선택해 주세요.", true);
    return;
  }

  setLoading(true);
  outputTextEl.classList.remove("is-revealed");

  try {
    const response = await fetch(`${API_BASE}/api/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: rawText,
        target_audience: activeTarget,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const detail = typeof data.detail === "string"
        ? data.detail
        : "입력 내용을 확인한 뒤 다시 시도해 주세요.";
      throw new Error(detail);
    }

    outputTextEl.value = data.converted_text ?? "";
    void outputTextEl.offsetWidth;
    outputTextEl.classList.add("is-revealed");
  } catch (error) {
    const message = error instanceof Error && error.message
      ? error.message
      : "변환 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
    setFeedback(outputStatusEl, message, true);
  } finally {
    setLoading(false);
  }
}

/**
 * fallback: textarea 선택 후 execCommand로 복사를 시도합니다.
 */
function fallbackCopyText(textareaEl) {
  textareaEl.focus();
  textareaEl.select();
  textareaEl.setSelectionRange(0, textareaEl.value.length);
  const copied = document.execCommand("copy");
  window.getSelection()?.removeAllRanges();
  if (!copied) {
    throw new Error("클립보드 복사에 실패했습니다.");
  }
}

/**
 * 변환된 결과를 클립보드에 복사하고 완료 피드백을 표시합니다.
 */
async function copyResult() {
  const resultText = outputTextEl.value.trim();

  if (!resultText) {
    setFeedback(outputStatusEl, "복사할 변환 결과가 없습니다. 먼저 말투를 변환해 주세요.", true);
    return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(outputTextEl.value);
      } catch {
        fallbackCopyText(outputTextEl);
      }
    } else {
      fallbackCopyText(outputTextEl);
    }

    if (copyResetTimer) {
      clearTimeout(copyResetTimer);
    }

    copyBtn.classList.add("is-copied");
    copyBtn.textContent = "복사 완료 ✓";
    setFeedback(outputStatusEl, "변환된 메시지가 클립보드에 복사되었습니다.", false);

    copyResetTimer = setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      copyBtn.textContent = "결과 복사하기";
    }, 2000);
  } catch {
    setFeedback(outputStatusEl, "클립보드 복사에 실패했습니다. 직접 선택해 복사해 주세요.", true);
  }
}

targetButtons.forEach((btn) => {
  btn.addEventListener("click", () => selectAudience(btn));
});

inputTextEl.addEventListener("input", () => {
  if (!inputErrorEl.hidden && inputTextEl.value.trim()) {
    setFeedback(inputErrorEl, "");
  }
});

convertBtn.addEventListener("click", convertTone);
copyBtn.addEventListener("click", copyResult);
