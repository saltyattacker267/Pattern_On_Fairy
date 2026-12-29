"""Gemini API 이미지 생성 브릿지 (asset_bridge.py의 API 버전).

사용법:
  py -V:3.13 gemini_api_bridge.py <작업 이름> [<작업 이름> ...]
  (작업 이름: JOBS 키. 1장씩 순차 생성한다.)

- API 키는 환경 변수 GEMINI_API_KEY에서 읽는다 (코드에 넣지 않음).
- 원본은 raw_dir에, 배경 제거(rembg) 결과는 target 경로에 저장한다.
- 프롬프트는 docs/art_style_guide.md 블록 + docs/art_prompts/bosses.md 블록을 문서 순서대로 조합한다.
- 생성 도구 자체 재시도 없음: 작업당 API 호출 1회 (모델 접근 오류일 때만 대체 모델로 1회).
"""
import io
import os
import sys
import json
import datetime

from google import genai
from google.genai import types
from PIL import Image

MODELS = ["gemini-3-pro-image", "gemini-3.1-flash-image"]
RAW_DIR = os.path.join("assets", "_raw")

# ---- art_style_guide.md 공통 블록 ----
STYLE_BASE = ("Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings "
              "(American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, "
              "combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro "
              "lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading.")
STYLE_BASE_UI = ("Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), "
                 "combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro "
                 "lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading.")
LAYER_SPRITE_HEAD_SQUARE = ("Full body character illustration, square 1:1 composition, entire figure inside the frame from head to feet, "
                            "centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects.")
LAYER_SPRITE_TAIL = "isolated on solid white background"
VIEW_MONSTER = "Orthographic 2D front view, facing the viewer directly, symmetrical framing."
LAYER_STRUCT_JOINT_HEAD = ("Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about "
                           "sixty percent of the width, nearly symmetrical so it reads the same from every direction, flat orthographic "
                           "front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects.")
LAYER_STRUCT_SEGMENT_HEAD = ("Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly "
                             "horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat "
                             "exactly at the image edges so it tiles end to end, constant thickness about one fifth of the image height, "
                             "centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, "
                             "no ground shadow, no background effects.")
LAYER_STRUCT_SEGMENT_HEAD_V = (LAYER_STRUCT_SEGMENT_HEAD
                               .replace("running perfectly horizontally across the full width of the frame from the left edge to the right edge",
                                        "running perfectly vertically down the full height of the frame from the top edge to the bottom edge")
                               .replace("centered vertically", "centered horizontally")
                               .replace("one fifth of the image height", "one fifth of the image width"))

# ---- bosses.md 골렘 블록 ----
B1_IDENTITY = ("A colossal ancient stone guardian golem from a ruined fairy fortress: towering carved dark granite body covered in thick "
               "emerald moss, creeping ivy vines, and tarnished antique-gold fairy crest carvings; broad blocky stone pauldrons, a weathered "
               "carved stone helm-like head with two deep-set gemstone eyes staring straight forward, a massive carved granite slab shield "
               "fused to its left forearm, and a heavy square stone war-pillar fist on its right arm. A single jagged dark violet void crack "
               "splits the center of its granite chest, driving the ancient statue into a rampage.")
B1_PALETTE = "Palette: weathered dark granite and slate grey stone, mossy forest green and olive ivy, tarnished antique gold carvings."
B1_JOINT = ("A squat square carved dark granite fortress pillar cap seen from the front, a thick stone block with a tarnished antique-gold "
            "fairy crest carving at its center and emerald moss in its cracks.")
B1_SEG_H = ("A section of a ruined fortress wall made of stacked dark granite blocks, emerald moss and creeping ivy along its top edge, "
            "lit from above.")
B1_SEG_V = ("A section of a ruined fortress wall standing upright, stacked dark granite blocks running vertically, emerald moss and "
            "creeping ivy along its sides, lit from above.")
B1_POSE_GROGGY = ("Pose: staggered and off-balance inside the 1:1 square, dropped down onto one knee with the other leg bent and its foot "
                  "planted, the granite slab shield arm hanging heavily down at its side, the pillar fist lowered, the stone head drooping "
                  "forward and tilted to one side, the void crack on its chest exposed, a dazed and unsteady guardian.")
GROGGY_DIRECTIVE = ("Same boss monster as the attached image, keeping the exact same creature identity, materials, colors, size and art "
                    "style, changing only the pose as described below.")

# ---- 2차 생성용 수정 블록 (2026-12-21, 1차 결과 원인 점검 후) ----
# 구조물: 팔레트의 'gold carvings'가 부조(그리폰·사자)를 유도 → 선분 팔레트에서 제외
B1_PALETTE_SEG = "Palette: weathered dark granite and slate grey stone, mossy forest green and olive ivy."
# joint: 'every direction', 'pillar cap'이 입체 입방체를 유도 → 정면 평면 타일로
LAYER_STRUCT_JOINT_HEAD_V2 = LAYER_STRUCT_JOINT_HEAD.replace(
    "nearly symmetrical so it reads the same from every direction", "nearly symmetrical square shape")
B1_JOINT_V2 = ("A square carved dark granite stone plaque seen perfectly face-on, only its flat front face visible like a thick carved "
               "stone tile, a small tarnished antique-gold fairy crest carving at its center and emerald moss in its cracks.")
# segment: 'wall section'이 높은 벽을 유도 → 낮고 가는 띠, 단순 블록
B1_SEG_H_V2 = ("A low narrow band of plain stacked dark granite blocks in a simple uniform running-bond pattern, only one fifth of the "
               "image height tall with the space above and below it left plain white, emerald moss and creeping ivy along its top edge, "
               "lit from above.")
B1_SEG_V_V2 = ("A narrow upright band of plain stacked dark granite blocks in a simple uniform running-bond pattern, only one fifth of "
               "the image width wide with the space left and right of it left plain white, the blocks continuing straight past the top "
               "and bottom edges of the frame with the stack cut off flat at both ends, emerald moss and creeping ivy along its sides, "
               "lit from above.")
# groggy: 'from head to feet', 'symmetrical framing', 'staring straight forward', 'rampage', 'same size'가 선 자세를 유도
GROGGY_DIRECTIVE_V2 = ("Same boss monster as the attached image, keeping the exact same creature identity, materials, colors and art "
                       "style, changing the pose as described below; the pose must clearly differ from the attached image.")
LAYER_SPRITE_HEAD_SQUARE_V2 = ("Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, "
                               "no text, no letters, no watermark, no borders, no ground shadow, no background effects.")
VIEW_MONSTER_V2 = "Orthographic 2D front view, facing the viewer."
B1_IDENTITY_GROGGY = (B1_IDENTITY
                      .replace("towering carved dark granite body", "massive carved dark granite body")
                      .replace("two deep-set gemstone eyes staring straight forward", "two deep-set dimmed gemstone eyes")
                      .replace(", driving the ancient statue into a rampage", ""))

JOBS = {
    "boss_1_struct_joint": {
        "prompt": [LAYER_STRUCT_JOINT_HEAD, B1_JOINT, B1_PALETTE, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_joint.png",
    },
    "boss_1_struct_segment_h": {
        "prompt": [LAYER_STRUCT_SEGMENT_HEAD, B1_SEG_H, B1_PALETTE, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_segment_h.png",
    },
    "boss_1_struct_segment_v": {
        "prompt": [LAYER_STRUCT_SEGMENT_HEAD_V, B1_SEG_V, B1_PALETTE, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_segment_v.png",
    },
    "boss_1_groggy": {
        "prompt": [GROGGY_DIRECTIVE, LAYER_SPRITE_HEAD_SQUARE, VIEW_MONSTER, B1_IDENTITY, B1_POSE_GROGGY, B1_PALETTE, STYLE_BASE,
                   LAYER_SPRITE_TAIL],
        "attach": "assets/bosses/boss_1_idle.png",
        "target": "assets/bosses/boss_1_groggy.png",
    },
    # 2차 (같은 target에 덮어씀, 1차 결과는 assets/_raw/*_v1.png 백업)
    "boss_1_struct_joint_v2": {
        "prompt": [LAYER_STRUCT_JOINT_HEAD_V2, B1_JOINT_V2, B1_PALETTE, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_joint.png",
    },
    "boss_1_struct_segment_h_v2": {
        "prompt": [LAYER_STRUCT_SEGMENT_HEAD, B1_SEG_H_V2, B1_PALETTE_SEG, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_segment_h.png",
    },
    "boss_1_struct_segment_v_v2": {
        "prompt": [LAYER_STRUCT_SEGMENT_HEAD_V, B1_SEG_V_V2, B1_PALETTE_SEG, STYLE_BASE_UI, LAYER_SPRITE_TAIL],
        "target": "assets/bosses/boss_1_struct_segment_v.png",
    },
    "boss_1_groggy_v2": {
        "prompt": [GROGGY_DIRECTIVE_V2, LAYER_SPRITE_HEAD_SQUARE_V2, VIEW_MONSTER_V2, B1_IDENTITY_GROGGY, B1_POSE_GROGGY, B1_PALETTE,
                   STYLE_BASE, LAYER_SPRITE_TAIL],
        "attach": "assets/bosses/boss_1_idle.png",
        "target": "assets/bosses/boss_1_groggy.png",
    },
}


# ---- bosses.md 스파이더 퀸 그로기 (2026-12-27, 정면 일러스트에 맞춰 새로 생성) ----
B3_IDENTITY_GROGGY = ("A terrifying giant swamp spider queen: colossal dark charcoal-plum and mossy toxic-green armored arachnid carapace "
                      "crowned with jagged chitin horns, a cluster of glossy orange spider eyes now dimmed and unfocused, huge dripping dark "
                      "venomous fangs tipped in toxic chartreuse-green, eight long segmented razor-barbed chitin legs banded with swamp moss "
                      "and toxic olive, and a swollen ornate dark plum abdomen patterned with deep violet void egg-sacs.")
B3_POSE_GROGGY = ("Pose: staggered and off-balance inside the 1:1 square, still seen from the front with the head in the lower middle and the "
                  "abdomen behind and above it, the legs on one side buckled so the body tilts heavily toward that side, the legs on the other "
                  "side splayed out unevenly, the fangs hanging slack and parted, the forelegs drooping in disarray.")
B3_PALETTE = "Palette: dark charcoal plum, mossy swamp green, toxic chartreuse-lime venom accents, deep violet egg-sacs."
JOBS["boss_3_groggy"] = {
    "prompt": [GROGGY_DIRECTIVE_V2, LAYER_SPRITE_HEAD_SQUARE_V2, VIEW_MONSTER_V2, B3_IDENTITY_GROGGY, B3_POSE_GROGGY, B3_PALETTE,
               STYLE_BASE, LAYER_SPRITE_TAIL],
    "attach": "assets/bosses/boss_3_idle.png",
    "target": "assets/bosses/boss_3_groggy.png",
}


def generate(client, prompt, attach_path, aspect="1:1"):
    contents = []
    # 첨부는 경로 하나 또는 경로 목록
    for p in ([attach_path] if isinstance(attach_path, str) else attach_path or []):
        contents.append(Image.open(p))
    contents.append(prompt)
    config = types.GenerateContentConfig(
        response_modalities=["IMAGE"],
        image_config=types.ImageConfig(aspect_ratio=aspect),
    )
    last_err = None
    for model in MODELS:
        try:
            resp = client.models.generate_content(model=model, contents=contents, config=config)
        except Exception as e:  # 모델 접근 불가(권한/할당량) 시 다음 모델로
            print(f"[API] {model} 실패: {e}")
            last_err = e
            continue
        cand = resp.candidates[0] if resp.candidates else None
        for part in (cand.content.parts if cand and cand.content and cand.content.parts else []):
            if part.inline_data is not None and part.inline_data.data:
                return model, Image.open(io.BytesIO(part.inline_data.data))
        last_err = RuntimeError(f"{model}: 응답에 이미지 없음 (사유: {cand.finish_reason if cand else resp.prompt_feedback})")
        print(f"[API] {last_err}")
        break  # 이미지 없이 응답한 경우 같은 작업을 다른 모델로 재호출하지 않음
    raise last_err


def main():
    from gemini_api_batch import load_key
    load_key()  # 환경 변수가 없으면 .env에서 읽는다
    if not os.environ.get("GEMINI_API_KEY"):
        sys.exit("[ERROR] 환경 변수 GEMINI_API_KEY가 없습니다.")
    names = sys.argv[1:] or list(JOBS)
    client = genai.Client()  # GEMINI_API_KEY 자동 사용
    os.makedirs(RAW_DIR, exist_ok=True)
    from rembg import remove

    log_path = os.path.join(RAW_DIR, "generation_log.jsonl")
    for name in names:  # 1장씩 순차 실행
        job = JOBS[name]
        prompt = " ".join(job["prompt"][:-1]) + ", " + job["prompt"][-1]  # "..., isolated on solid white background"
        print(f"\n[GEN] {name} 생성 중...")
        try:
            model, img = generate(client, prompt, job.get("attach"))
        except Exception as e:
            print(f"[FAIL] {name}: {e}")
            continue
        stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        raw_path = os.path.join(RAW_DIR, f"{name}_{stamp}.png")
        img.save(raw_path)
        print(f"[RAW] {raw_path} ({img.size[0]}x{img.size[1]}, {model})")
        out = remove(img)
        os.makedirs(os.path.dirname(job["target"]), exist_ok=True)
        out.save(job["target"])
        print(f"[SUCCESS] {job['target']}")
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(json.dumps({"name": name, "time": stamp, "model": model, "attach": job.get("attach"),
                                "raw": raw_path, "target": job["target"], "prompt": prompt}, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
