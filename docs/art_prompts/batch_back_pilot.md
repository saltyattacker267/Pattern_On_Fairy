# 동료 전투 백뷰 파일럿(록사나) 생성 작업 지시서 (Antigravity용, 2026-12-24)

기획서 1.5의 5번 작업 중 파일럿이다. 이 파일만 읽고 그대로 실행한다.

## 1. 작업 규칙

1. 진행표에서 상태가 `미생성`인 1장만 생성한다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 세로 3:4다.
3. 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 원본: `assets/_raw/battle_back_roxana_v1.png`
   - 배경 제거본: `assets/test/battle_back_roxana_test.png` (rembg로 배경을 제거한 투명 PNG)
   - 여백 자르기, 회전, 좌우 반전, 크기 비율 변경을 하지 않는다. `assets/characters/partners/`에는 저장하지 않는다. 승인 후 Claude Code가 고개 방향을 확인해 `_left` / `_right` 두 장으로 저장한다.
5. 저장하면 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 커밋과 푸시도 하지 않는다.
8. `완료`가 되면 멈춘다(STOP 5). 나머지 동료 7인은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각과 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 배경 제거본이 없으면 다시 생성하지 않고 저장 단계부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 비율 | 배경 제거 | 상태 |
|---|---|---|---|---|---|
| 1 | `battle_back_roxana` | 록사나 전투 백뷰 | 세로 3:4 | 함 | 완료 (Gemini 웹에서 생성, 2026-12-27 확정) |

### 중단 기록

(없음)

## 3. 프롬프트 전문

### 1. `battle_back_roxana` (세로 3:4)
```
Full body character illustration, vertical 3:4 portrait composition, entire figure inside the frame from head to feet, centered, isolated on solid white background. Low-angle from behind and slightly to her left, rear back view.

Pose: taut mid-air archery ready stance, locked onto a distant opponent in the upper right. Torso twisted cleanly and leaning forward with back muscles compressed. Left arm extended firmly forward-right gripping a recurved composite bow lacquered deep rose with gold rose motifs and thorned vine carvings, the bow angled sharply toward the upper right. Right hand drawn back tightly near her right shoulder gripping a rose-fletched arrow nocked onto the taut bowstring, poised to loose. Knees bent and tucked lightly beneath her split kaftan while hovering in mid-air. Wings held wide and steady in a poised hovering beat. High ponytail, waist sash ends, and split kaftan panels swaying with light tension.

A tall and slender female fairy, young adult, 7 heads tall, seen from behind. Back of her head and high ponytail are clearly visible, head pointing toward the upper right. Long pointed elf ear tips poking out. Long wavy rose pink hair tied in a high ponytail, wrapped at the base with a small rose turban-style cap adorned with a gold jewel and a pink feather. Four layered rose-petal shaped butterfly wings in shades of pink and deep magenta, growing from her upper back between the shoulder blades.

Wearing a fantasy-adapted Persian Safavid-era archer outfit seen from the back: fitted sleeveless deep rose silk kaftan bodice with a high stand collar and embroidered gold rose garden and arabesque patterns, shoulders and upper back clear around the wing roots. Gold-trimmed magenta sash tied around her waist with long flowing ends hanging down the back. Long split kaftan panels parted cleanly at the back and sides with a rose-petal scalloped hem, revealing short magenta silk shorts beneath. Carved archer's thumb ring and brown leather bracers on both forearms with an extra gold arm cuff on her left arm. Ornate gold-tooled leather quiver filled with rose-fletched arrows hanging at her left hip, and a matching gold-tooled leather bow case hanging at her right hip. Tall pointed brown leather boots above the knees with V-cut tops seen from behind.

Color palette: rose pink, deep magenta, gold, brown leather. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading. No text, no letters, no watermark, no borders, no ground shadow, no background effects.
```
