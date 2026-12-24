# UI 2·3단계 파일럿 4장 생성 작업 지시서 (Antigravity용, 2026-12-24)

> **완료: STOP 7 통과 (2026-12-24 사용자 승인).** 다음 지시서는 `docs/art_prompts/batch_ui_rest.md`다.

기획서 1.5의 6번 작업이다. 이 파일만 읽고 그대로 실행한다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 모두 가로 16:9다 (부품이 더 납작해도 이미지 비율은 16:9로 둔다).
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 원본: `assets/_raw/<파일명>_v1.png`
   - 최종: `assets/ui/<파일명>.png` (rembg로 배경을 제거한 투명 PNG)
   - 여백 자르기, 회전, 크기 비율 변경, 가운데 직접 지우기를 하지 않는다. 필요한 후처리는 Claude Code가 한다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 기존 `assets/ui/`의 1단계 12장도 건드리지 않는다. 커밋과 푸시도 하지 않는다.
8. 4장이 모두 `완료`가 되면 멈춘다(STOP 7). 나머지 UI 12장은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 최종 파일이 없으면 다시 생성하지 않고 저장 단계부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 비율 | 배경 제거 | 상태 |
|---|---|---|---|---|---|
| 1 | `ui_panel_stage_card` | 스테이지 카드 (액자형, 가운데 비움) | 가로 16:9 | 함 | 완료 |
| 2 | `ui_panel_quest_row` | 퀘스트 행 (밝은 바탕) | 가로 16:9 | 함 | 완료 |
| 3 | `ui_gauge_monster_hp_frame` | 몬스터 HP 게이지 틀 (액자형, 가운데 비움) | 가로 16:9 | 함 | 완료 |
| 4 | `ui_gauge_monster_hp_fill` | 몬스터 HP 게이지 채움 | 가로 16:9 | 함 | 완료 |

### 중단 기록

(없음)

## 3. 프롬프트 전문

### 1. `ui_panel_stage_card` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A wide horizontal rectangular picture card frame in a 16:9 shape with a beveled antique-gold metal border, slim brushed-silver inner bevel line and small understated antique-gold corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 2. `ui_panel_quest_row` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A long thin horizontal list row panel with a slim beveled antique-gold border, tiny understated corner clasps strictly at the four corners, and a smooth matte misty blue-grey slate enamel interior. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: misty blue-grey slate, soft dusky steel blue, antique tarnished gold, brushed silver. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 3. `ui_gauge_monster_hp_frame` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A slim horizontal health gauge frame with a beveled antique-gold metal border and small dark bronze corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, dark bronze, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 4. `ui_gauge_monster_hp_fill` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A clean flat horizontal bar fill strip with a soft painted muted rose-red surface texture and a crisp dark ink outline, completely uniform straight horizontal middle from left to right with no corner ornaments so it can be clipped smoothly to any width. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: soft muted rose red, warm rosewood, deep crimson bottom bevel shading. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```
