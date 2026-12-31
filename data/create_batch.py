
from openai import OpenAI
from pathlib import Path

client = OpenAI()

# 確認輸入檔案存在
input_path = Path("translation_batch.jsonl")

if not input_path.exists():
    raise FileNotFoundError(f"找不到檔案：{input_path}")

# 上傳 JSONL
with input_path.open("rb") as f:
    batch_file = client.files.create(
        file=f,
        purpose="batch"
    )

print("Uploaded File ID:", batch_file.id)

# 建立 Batch
batch = client.batches.create(
    input_file_id=batch_file.id,
    endpoint="/v1/responses",
    completion_window="24h"
)

print("Batch ID:", batch.id)
print("Status:", batch.status)

# 儲存 Batch ID，供後續查詢使用
Path("batch_id.txt").write_text(batch.id, encoding="utf-8")

print("Batch ID 已儲存至 batch_id.txt")
