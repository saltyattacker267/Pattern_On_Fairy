"""agy용 작업 지시서(docs/art_prompts/batch_*.md)를 Gemini API로 이어서 생성한다.

사용법:
  py -V:3.13 gemini_api_batch.py docs/art_prompts/batch_spider_fix.md [최대 장수]

- 진행표에서 `미생성`인 항목을 위에서부터 1장씩 생성하고, 저장할 때마다 `완료`로 바꾼다.
- 프롬프트는 지시서 3장의 전문을 그대로 쓴다. 진행표 이름에 '16:9'가 있으면 가로 16:9, '9:16'이면 세로 9:16, 아니면 1:1.
- 이름에 '배경 유지'가 있으면 배경을 지우지 않는다. 프롬프트 바로 위에 '첨부: `경로`, `경로`' 줄이 있으면 그 그림을 함께 보낸다.
- API 키는 환경 변수 GEMINI_API_KEY 또는 저장소의 .env에서 읽는다 (출력하지 않음).
- 이미지 없는 응답과 서버 오류는 2번까지 다시 호출하고, 할당량 초과 등 다른 오류는 바로 멈춘다.
"""
import datetime
import json
import os
import re
import sys


def load_key():
    if os.environ.get("GEMINI_API_KEY") or not os.path.exists(".env"):
        return
    with open(".env", encoding="utf-8-sig") as f:
        for line in f:
            name, sep, value = line.strip().partition("=")
            if sep and name.strip() == "GEMINI_API_KEY":
                os.environ["GEMINI_API_KEY"] = value.strip().strip("\"'")


def main():
    path = sys.argv[1]
    limit = int(sys.argv[2]) if len(sys.argv) > 2 else 999
    load_key()
    if not os.environ.get("GEMINI_API_KEY"):
        sys.exit("[ERROR] GEMINI_API_KEY가 없습니다.")
    import gemini_api_bridge as bridge
    from google import genai
    from rembg import remove

    client = genai.Client()
    row_re = re.compile(r"^\| (\d+) \| (.+?) \| `(.+?)` \| `(.+?)` \| 미생성 \|$", re.M)
    for _ in range(limit):
        with open(path, encoding="utf-8") as f:
            doc = f.read()
        row = row_re.search(doc)
        if not row:
            print("[DONE] 미생성 항목이 없습니다.")
            return
        num, title, target, raw_name = row.groups()
        head, prompt = re.search(r"^### %s\. (.*?)\n```\n(.*?)\n```" % num, doc, re.S | re.M).groups()
        attach = re.findall(r"`(.+?)`", head.split("첨부:", 1)[1]) if "첨부:" in head else None
        aspect = "16:9" if "16:9" in title else "9:16" if "9:16" in title else "1:1"
        print(f"\n[GEN] {num}. {title} ({aspect})", flush=True)
        for attempt in range(3):
            try:
                model, img = bridge.generate(client, prompt, attach, aspect)
                break
            except Exception as e:
                # 이미지 없는 응답과 서버 오류만 2번까지 다시 호출한다 (지시서의 중단 규칙)
                retry = "이미지 없음" in str(e) or getattr(e, "code", 0) in (500, 502, 503, 504)
                if not retry or attempt == 2:
                    sys.exit(f"[STOP] {num}번 실패: {str(e)[:600]}")
        raw_path = os.path.join(bridge.RAW_DIR, raw_name)
        img.save(raw_path)
        os.makedirs(os.path.dirname(target), exist_ok=True)
        (img if "배경 유지" in title else remove(img)).save(target)
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            f.write(doc.replace(row.group(0), row.group(0).replace("미생성", "완료")))
        stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        with open(os.path.join(bridge.RAW_DIR, "generation_log.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps({"name": raw_name, "time": stamp, "model": model, "attach": attach, "raw": raw_path,
                                "target": target, "prompt": prompt}, ensure_ascii=False) + "\n")
        print(f"[SUCCESS] {target} ({img.size[0]}x{img.size[1]}, {model})", flush=True)


if __name__ == "__main__":
    main()
