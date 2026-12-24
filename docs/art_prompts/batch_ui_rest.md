# UI 2·3단계 나머지 12장 생성 작업 지시서 (Antigravity용, 2026-12-24)

> **완료: STOP 8 통과 (2026-12-24 사용자 승인).**

기획서 1.5의 7번 작업이다. 이 파일만 읽고 그대로 실행한다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 진행표에 적힌 대로 쓴다 (부품이 더 납작하거나 길쭉해도 이미지 비율은 그대로 둔다).
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 원본: `assets/_raw/<파일명>_v1.png`
   - 최종: `assets/ui/<파일명>.png` (rembg로 배경을 제거한 투명 PNG)
   - 여백 자르기, 회전, 크기 비율 변경, 가운데 직접 지우기를 하지 않는다. 필요한 후처리는 Claude Code가 한다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 기존 `assets/ui/`의 이미지 16장(1단계 12장, 파일럿 4장)도 건드리지 않는다. 커밋과 푸시도 하지 않는다.
8. 12장이 모두 `완료`가 되면 멈춘다(STOP 8). 다른 에셋은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 최종 파일이 없으면 다시 생성하지 않고 저장 단계부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 비율 | 배경 제거 | 상태 |
|---|---|---|---|---|---|
| 1 | `ui_btn_lobby_menu` | 로비 메뉴 버튼 (밝은 바탕) | 가로 16:9 | 함 | 완료 |
| 2 | `ui_panel_party_slot` | 편성 슬롯 (액자형, 가운데 비움) | 세로 3:4 | 함 | 완료 |
| 3 | `ui_panel_codex_tile` | 도감 타일 (액자형, 가운데 비움) | 정사각형 1:1 | 함 | 완료 |
| 4 | `ui_panel_summon_banner` | 소환 배너 (액자형, 가운데 비움) | 가로 16:9 | 함 | 완료 |
| 5 | `ui_panel_result` | 결과 박스 (밝은 바탕) | 세로 3:4 | 함 | 완료 |
| 6 | `ui_header_battle` | 전투 진행 헤더 (밝은 바탕) | 가로 16:9 | 함 | 완료 |
| 7 | `ui_gauge_player_hp_frame` | 플레이어 HP 게이지 틀 (액자형, 가운데 비움) | 가로 16:9 | 함 | 완료 |
| 8 | `ui_gauge_player_hp_fill` | 플레이어 HP 게이지 채움 (띠만) | 가로 16:9 | 함 | 완료 |
| 9 | `ui_panel_partner` | 동료 세로 패널 틀 (액자형, 가운데 비움) | 세로 3:4 | 함 | 완료 |
| 10 | `ui_gauge_energy_frame` | 동료 에너지 게이지 틀 (세로, 액자형, 가운데 비움) | 세로 3:4 | 함 | 완료 |
| 11 | `ui_gauge_energy_fill` | 동료 에너지 게이지 채움 (세로 띠만) | 세로 3:4 | 함 | 완료 |
| 12 | `ui_panel_combo` | 콤보 표시 틀 (밝은 바탕) | 가로 16:9 | 함 | 완료 |

### 중단 기록

#### 1차 중단
- **중단 시각:** 2026-12-24 11:17 KST (`2026-12-24T02:17:33Z`)
- **사유:** 이미지 생성 할당량 초과 (`HTTP 429 RESOURCE_EXHAUSTED`, 5번 `ui_panel_result` 생성 시도 중 발생, 재시도 없이 즉시 중단)
- **마지막 완료 파일:** 4번 `ui_panel_summon_banner` (`assets/ui/ui_panel_summon_banner.png`, 원본 `assets/_raw/ui_panel_summon_banner_v1.png`)
- **할당량 해제 예정 시각:** 2026-12-24 약 14:28 KST (`3h9m56s` 후, `2026-12-24 14:27:29 KST` 기준)
- **재개 지점:** 5번 `ui_panel_result`부터 이어서 진행 (5~12번 8장 남음)

## 3. 프롬프트 전문

### 1. `ui_btn_lobby_menu` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A wide horizontal rectangular menu button with a beveled antique-gold metal border, slim brushed-silver inner rim, small understated antique-gold corner clasps strictly at the four corners, and a smooth matte misty blue-grey slate enamel center face. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: misty blue-grey slate, soft dusky steel blue, antique tarnished gold, brushed silver. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 2. `ui_panel_party_slot` (세로 3:4)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A vertical rectangular portrait slot frame in a 3:4 shape with a beveled antique-gold metal border, slim brushed-silver inner bevel line and small understated antique-gold corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 3. `ui_panel_codex_tile` (정사각형 1:1)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A square portrait tile frame with a slim beveled antique-gold metal border, a thin brushed-silver inner line and tiny understated corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 4. `ui_panel_summon_banner` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A wide horizontal showcase banner frame in a 2:1 shape with a thick beveled antique-gold metal border, double brushed-silver inner trim and small carved antique-gold corner pieces with faint Celtic knotwork engraving. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 5. `ui_panel_result` (세로 3:4)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A large vertical rectangular result panel with a thick beveled antique-gold outer frame, slim brushed-silver inner bevel line, small understated antique-gold corner brackets strictly at the four corners, and a smooth matte misty blue-grey slate enamel interior. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: misty blue-grey slate, soft dusky steel blue, antique tarnished gold, brushed silver. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 6. `ui_header_battle` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A wide thin horizontal information header strip with slim beveled antique-gold top and bottom trim, tiny understated corner clasps strictly at the four corners, and a flat matte misty blue-grey slate enamel center band. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: misty blue-grey slate, soft dusky steel blue, antique tarnished gold, brushed silver. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 7. `ui_gauge_player_hp_frame` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A slim horizontal health gauge frame with a beveled antique-gold metal border and small brushed-silver corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 8. `ui_gauge_player_hp_fill` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A clean flat horizontal bar fill strip with a soft painted warm coral surface texture and a crisp dark ink outline, completely uniform straight horizontal middle from left to right with no corner ornaments so it can be clipped smoothly to any width. Material and finish: soft matte hand-painted enamel color surface, the plain colored strip alone filling its whole outline, warm vintage European craftsmanship. Color palette: soft warm coral, light peach, deep terracotta bottom bevel shading. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 9. `ui_panel_partner` (세로 3:4)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A tall vertical portrait panel frame with a beveled antique-gold metal border, slim brushed-silver inner bevel line and small understated antique-gold corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 10. `ui_gauge_energy_frame` (세로 3:4)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A slim vertical gauge frame with a beveled antique-gold metal border and small brushed-silver corner clasps. Hollow open frame: only the border is drawn, the inside of the frame is completely open with the plain white background showing through, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 11. `ui_gauge_energy_fill` (세로 3:4)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A clean flat vertical bar fill strip with a soft painted pale teal surface texture and a crisp dark ink outline, completely uniform straight vertical middle from top to bottom with no corner ornaments so it can be clipped smoothly to any height. Material and finish: soft matte hand-painted enamel color surface, the plain colored strip alone filling its whole outline, warm vintage European craftsmanship. Color palette: soft pale teal, misty aqua, deep teal edge shading. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 12. `ui_panel_combo` (가로 16:9)
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, no text, no letters, no numbers, no symbols, no watermark, no ground shadow, no background effects. A compact horizontal badge panel with a slim beveled antique-gold border, tiny understated corner clasps strictly at the four corners, and a smooth matte misty blue-grey slate enamel center. Plain empty center area, ornaments only at the four corners, straight undecorated edges between the corners. Material and finish: soft matte misty blue-grey slate enamel surfaces, one shade lighter and calmer than deep navy, framed by heavy beveled antique tarnished-gold metal borders with subtle brushed-silver inner trim and small understated carved antique-gold corner accents, warm vintage European craftsmanship. Color palette: misty blue-grey slate, soft dusky steel blue, antique tarnished gold, brushed silver. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```
