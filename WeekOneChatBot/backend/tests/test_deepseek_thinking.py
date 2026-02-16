"""
Test 2: DeepSeek deepseek-chat thinking mode - streaming
"""
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

import json
from openai import OpenAI

API_KEY = "sk-93d3a0a152a64c07b7894ce4784d43c4"
BASE_URL = "https://api.deepseek.com"

client = OpenAI(api_key=API_KEY, base_url=BASE_URL)

messages = [{"role": "user", "content": "9.11 和 9.8 哪个大？请详细解释。"}]

print("=" * 60)
print("TEST: deepseek-chat 思考模式流式输出")
print("=" * 60)

response = client.chat.completions.create(
    model="deepseek-chat",
    messages=messages,
    stream=True,
    extra_body={"thinking": {"type": "enabled"}},
)

reasoning_content = ""
content = ""
chunk_count = 0
first_reasoning_chunk_logged = False
first_content_chunk_logged = False
phase = "unknown"  # track whether we're in reasoning or content phase

for chunk in response:
    chunk_count += 1
    choice = chunk.choices[0] if chunk.choices else None

    if not choice:
        continue

    delta = choice.delta
    reasoning_delta = getattr(delta, "reasoning_content", None)
    content_delta = delta.content

    # Log the very first reasoning chunk in detail
    if reasoning_delta and not first_reasoning_chunk_logged:
        first_reasoning_chunk_logged = True
        print(f"\n--- First REASONING Chunk #{chunk_count} ---")
        print(f"  id: {chunk.id}")
        print(f"  model: {chunk.model}")
        print(f"  delta.role: {delta.role}")
        print(f"  delta.reasoning_content: {repr(reasoning_delta)}")
        print(f"  delta.content: {repr(content_delta)}")
        print(f"  finish_reason: {choice.finish_reason}")
        phase = "reasoning"

    # Log the very first content chunk in detail (transition from reasoning to content)
    if content_delta and not first_content_chunk_logged:
        first_content_chunk_logged = True
        print(f"\n--- First CONTENT Chunk #{chunk_count} ---")
        print(f"  id: {chunk.id}")
        print(f"  model: {chunk.model}")
        print(f"  delta.role: {delta.role}")
        print(f"  delta.reasoning_content: {repr(reasoning_delta)}")
        print(f"  delta.content: {repr(content_delta)}")
        print(f"  finish_reason: {choice.finish_reason}")
        phase = "content"

    # Collect content
    if reasoning_delta:
        reasoning_content += reasoning_delta
    if content_delta:
        content += content_delta

    # Final chunk
    if choice.finish_reason:
        print(f"\n--- Final Chunk #{chunk_count} ---")
        print(f"  finish_reason: {choice.finish_reason}")
        print(f"  usage: {chunk.usage}")

print(f"\n{'=' * 60}")
print(f"Total chunks: {chunk_count}")
print(f"\nReasoning content ({len(reasoning_content)} chars):")
print(reasoning_content[:500] + ("..." if len(reasoning_content) > 500 else ""))
print(f"\nFinal content ({len(content)} chars):")
print(content[:500] + ("..." if len(content) > 500 else ""))
print(f"{'=' * 60}")
