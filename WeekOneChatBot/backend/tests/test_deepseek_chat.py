"""
Test 1: DeepSeek deepseek-chat normal mode (no thinking) - streaming
"""
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

import json
from openai import OpenAI

API_KEY = "sk-93d3a0a152a64c07b7894ce4784d43c4"
BASE_URL = "https://api.deepseek.com"

client = OpenAI(api_key=API_KEY, base_url=BASE_URL)

messages = [{"role": "user", "content": "用一句话介绍你自己"}]

print("=" * 60)
print("TEST: deepseek-chat 普通模式（无思考）流式输出")
print("=" * 60)

response = client.chat.completions.create(
    model="deepseek-chat",
    messages=messages,
    stream=True,
)

content = ""
chunk_count = 0

for chunk in response:
    chunk_count += 1

    # 记录前 3 个和最后 1 个 chunk 的完整结构
    if chunk_count <= 3:
        print(f"\n--- Chunk #{chunk_count} raw fields ---")
        print(f"  id: {chunk.id}")
        print(f"  model: {chunk.model}")
        print(f"  object: {chunk.object}")
        print(f"  created: {chunk.created}")

        choice = chunk.choices[0] if chunk.choices else None
        if choice:
            print(f"  choice.index: {choice.index}")
            print(f"  choice.finish_reason: {choice.finish_reason}")
            delta = choice.delta
            print(f"  delta.role: {delta.role}")
            print(f"  delta.content: {repr(delta.content)}")
            # 检查是否有 reasoning_content 字段
            reasoning = getattr(delta, "reasoning_content", "NOT_PRESENT")
            print(f"  delta.reasoning_content: {repr(reasoning)}")
        print(f"  usage: {chunk.usage}")

    # 收集完整内容
    if chunk.choices:
        delta = chunk.choices[0].delta
        if delta.content:
            content += delta.content

    # 最后一个 chunk（finish_reason 不为 None）
    if chunk.choices and chunk.choices[0].finish_reason:
        print(f"\n--- Final Chunk #{chunk_count} ---")
        print(f"  finish_reason: {chunk.choices[0].finish_reason}")
        print(f"  usage: {chunk.usage}")

print(f"\n{'=' * 60}")
print(f"Total chunks: {chunk_count}")
print(f"Final content: {content}")
print(f"{'=' * 60}")
