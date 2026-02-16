"""
DeepSeek LLM adapter.
Supports both normal chat and thinking (reasoning) mode via streaming.
"""
from typing import AsyncGenerator
from openai import OpenAI

from app.core.config import settings


def _get_client() -> OpenAI:
    return OpenAI(api_key=settings.DEEPSEEK_API_KEY, base_url=settings.DEEPSEEK_BASE_URL)


def stream_chat(
    messages: list[dict],
    thinking_enabled: bool = False,
) -> AsyncGenerator[dict, None]:
    """
    Call DeepSeek streaming API synchronously (OpenAI SDK is sync).
    Yields dicts: {"type": "thinking"|"content"|"done", "delta": str, "usage": dict|None}
    """
    client = _get_client()

    kwargs = dict(
        model=settings.DEEPSEEK_MODEL,
        messages=messages,
        stream=True,
    )
    if thinking_enabled:
        kwargs["extra_body"] = {"thinking": {"type": "enabled"}}

    response = client.chat.completions.create(**kwargs)

    for chunk in response:
        if not chunk.choices:
            continue

        choice = chunk.choices[0]
        delta = choice.delta

        reasoning_delta = getattr(delta, "reasoning_content", None)
        content_delta = delta.content

        if reasoning_delta:
            yield {"type": "thinking", "delta": reasoning_delta}

        if content_delta:
            yield {"type": "content", "delta": content_delta}

        if choice.finish_reason:
            usage = None
            if chunk.usage:
                usage = {
                    "completion_tokens": chunk.usage.completion_tokens,
                    "prompt_tokens": chunk.usage.prompt_tokens,
                    "total_tokens": chunk.usage.total_tokens,
                }
            yield {"type": "done", "delta": "", "usage": usage}
