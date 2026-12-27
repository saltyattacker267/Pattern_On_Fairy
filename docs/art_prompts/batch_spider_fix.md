# 보스 보강 이미지 15장 생성 작업 지시서 (Antigravity용, 2026-12-27)

이 파일만 읽고 그대로 실행한다. 스파이더 퀸을 정면 모습과 거미줄 구조물로 바꾸고, 전투 화면 3×3 노드의 점선 원을 대신할 고리와, 키메라가 쓰는 두 번째 구조물(뱀), 그로기 약점 고리, 보스 기믹 그림(균열, 발톱, 예고, 안개, 방어, 순간이동)을 만든다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 1:1이고, 8·10·11·13번만 가로 16:9다.
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 배경 제거 전 원본: `assets/_raw/` 아래 진행표의 원본 파일명. **반드시 남긴다** (거미줄 틈의 흰 배경을 Claude Code가 원본으로 다시 지운다).
   - 배경 제거(rembg)한 투명 PNG: 진행표의 저장 위치. 1~3번은 기존 파일을 덮어쓴다 (이전 그림은 git에 있다).
   - 여백 자르기, 회전, 크기 비율 변경, 틈 직접 지우기를 하지 않는다.
   - 배경 제거는 rembg가 설치된 Python 3.13으로 한다. 시작하기 전에 rembg를 불러올 수 있는지 확인하고, 안 되면 생성하지 말고 사용자에게 알린다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 커밋과 푸시도 하지 않는다.
8. 15장이 모두 `완료`가 되면 멈춘다(STOP 9). `boss_3_groggy` 등 다른 에셋은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 투명 PNG가 새로 저장되지 않았으면 다시 생성하지 않고 배경 제거부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 스파이더 퀸 정면 일러스트 | `assets/bosses/boss_3_idle.png` | `boss_3_idle_front.png` | 완료 |
| 2 | 스파이더 퀸 매듭 (둥근 거미줄) | `assets/bosses/boss_3_struct_joint.png` | `boss_3_struct_joint_web.png` | 완료 |
| 3 | 스파이더 퀸 선분 (거미줄 띠) | `assets/bosses/boss_3_struct_segment.png` | `boss_3_struct_segment_web.png` | 완료 |
| 4 | 룬 노드 고리 | `assets/ui/ui_rune_node.png` | `ui_rune_node_v1.png` | 완료 |
| 5 | 키메라 뱀 매듭 (똬리) | `assets/bosses/boss_4_snake_joint.png` | `boss_4_snake_joint_v1.png` | 완료 |
| 6 | 키메라 뱀 선분 (곧은 뱀 몸통) | `assets/bosses/boss_4_snake_segment.png` | `boss_4_snake_segment_v1.png` | 완료 |
| 7 | 그로기 약점 고리 | `assets/ui/ui_weak_node.png` | `ui_weak_node_v1.png` | 완료 |
| 8 | 오버로드 은폐 페이지 (가로 16:9) | `assets/bosses/boss_5_page.png` | `boss_5_page_v1.png` | 완료 |
| 9 | 오버로드 기믹 예고 마도서 | `assets/bosses/boss_5_grimoire.png` | `boss_5_grimoire_v1.png` | 완료 |
| 10 | 오버로드 공허 균열 (대각선 공격, 가로 16:9) | `assets/bosses/boss_5_rift.png` | `boss_5_rift_v1.png` | 완료 |
| 11 | 와이번 발톱 자국 (가로 16:9) | `assets/bosses/boss_2_claw.png` | `boss_2_claw_v1.png` | 완료 |
| 12 | 공용 패턴 변경 예고 (순환 화살표 룬 바퀴) | `assets/bosses/fx_gimmick_turn.png` | `fx_gimmick_turn_v1.png` | 완료 |
| 13 | 보이드 버그 은폐 안개 (가로 16:9) | `assets/bosses/fx_void_mist.png` | `fx_void_mist_v1.png` | 완료 |
| 14 | 방어 성공 방패 섬광 | `assets/bosses/fx_guard_block.png` | `fx_guard_block_v1.png` | 완료 |
| 15 | 오버로드 순간이동 공허 고리 | `assets/bosses/fx_void_portal.png` | `fx_void_portal_v1.png` | 완료 |

### 중단 기록

- **중단 시각**: 2026-12-27 15:42:36 KST (`+09:00`)
- **중단 사유**: 3번 `boss_3_struct_segment` 이미지 생성 호출 시 할당량 초과 (`RESOURCE_EXHAUSTED`, HTTP 429) — 규칙에 따라 재시도 없이 즉시 중단
- **마지막 완료 파일**: `assets/bosses/boss_3_struct_joint.png` (원본: `assets/_raw/boss_3_struct_joint_web.png`, 2번까지 완료)
- **할당량 해제 시각**: 2026-12-30 10:44:17 KST (`+09:00`, 응답 기준 `67h1m41s` 후)
- **재개 (2026-12-27):** 사용자 결정으로 3~15번은 Claude Code가 Gemini API(`gemini_api_batch.py`, `gemini-3-pro-image`)로 생성했다. 15장 모두 검수 통과(STOP 9), 게임 연결 완료.

## 3. 프롬프트 전문

### 1. `boss_3_idle`
```
Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Strict orthographic 2D front view, perfectly symmetrical left and right like a heraldic emblem, the creature facing straight toward the viewer. A terrifying giant swamp spider queen brooding corrupted void eggs: colossal dark charcoal-plum and mossy toxic-green armored arachnid carapace crowned with jagged chitin horns, a symmetrical cluster of glossy bright orange spider eyes staring straight ahead at the viewer, huge dripping dark venomous fangs tipped in toxic chartreuse-green, eight long segmented razor-barbed chitin legs banded with swamp moss and toxic olive, and a swollen ornate dark plum abdomen patterned with deep violet void egg-sacs. Pose: the head and fangs exactly on the vertical center line in the lower middle of the frame, the round abdomen raised directly behind and above the head on the same center line, four legs on the left side and four legs on the right side spread wide as mirror images of each other, the body not turned or tilted to either side. Palette: dark charcoal plum, mossy swamp green, toxic chartreuse-lime venom accents, deep violet egg-sacs. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 2. `boss_3_struct_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A small round orb spider web seen flat from the front: eight straight silk spokes radiating from a dense silk hub, joined by four rings of thin sagging silk threads, a slightly thicker outer ring, tiny dew drops on the threads. The gaps between the threads are open with the plain white background showing through. Fine sticky spider silk, not rope, not yarn, not braided, not a ball. Palette: pale grey-green silk threads, dark charcoal plum outlines, small toxic chartreuse-lime dew drops. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 3. `boss_3_struct_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A strip of flat spider web: three thin taut silk threads running side by side along the full length, linked by many short thin sagging cross threads like a natural web, with tiny dew drops on the threads. The gaps between the threads are open with the plain white background showing through. Fine sticky spider silk, not rope, not braided, not twisted. Palette: pale grey-green silk threads, dark charcoal plum outlines, small toxic chartreuse-lime dew drops. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 4. `ui_rune_node`
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, square 1:1 composition, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A slim perfectly circular ring of beveled antique gold with a thin brushed-silver inner line and four tiny understated carved accents at the top, bottom, left and right, the ring filling about eighty percent of the frame width with an even slim thickness of about one twelfth of its diameter. Hollow open ring: only the ring is drawn, the inside of the ring is completely open with the plain white background showing through. Palette: antique tarnished gold, brushed silver, muted bronze inner bevel. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 5. `boss_4_snake_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A tightly coiled venomous serpent seen from directly above, its thick scaled body wound into a compact round spiral with the small hooded snake head resting at the center. Palette: dark emerald green scales, muted bronze belly bands, deep green shadows, small amber accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 6. `boss_4_snake_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A straight stretched-out serpent body with no head and no tail, thick round scaled snake body with overlapping emerald scales and evenly spaced bronze bands, lying perfectly straight. Palette: dark emerald green scales, muted bronze belly bands, deep green shadows, small amber accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 7. `ui_weak_node`
```
Game UI element, a single flat interface piece centered in the frame, viewed straight on with no perspective tilt, square 1:1 composition, no text, no letters, no numbers, no watermark, no ground shadow, no background effects. A slim circular targeting ring of polished violet void crystal shards set in a thin dark antique-gold band, four small sharp crystal points facing inward at the top, bottom, left and right, a few fine glowing cracks in the crystal, the ring filling about eighty percent of the frame width with an even slim thickness of about one tenth of its diameter. Hollow open ring: only the ring is drawn, the inside of the ring is completely open with the plain white background showing through. Palette: vivid violet void crystal, deep plum shadows, dark antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 8. `boss_5_page` (가로 16:9)
```
Single game sprite piece, wide horizontal 16:9 composition, one object centered in the frame, seen perfectly face-on, flat orthographic front view, no characters, no readable text, no letters, no watermark, no ground shadow, no background effects. A wide horizontal strip torn from a forbidden royal grimoire, exactly three times as wide as it is tall, spanning almost the full width of the frame, fully opaque solid surface with no holes: warm aged tan-ochre parchment covered with rows of abstract dark ink arcane runes, a faint violet void glow seeping through the ink, slightly burnt and frayed edges, thin antique-gold corner trims. Palette: warm aged tan-ochre parchment, dark ink, deep violet, tarnished antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 9. `boss_5_grimoire`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about eighty percent of the width, seen from the front, no characters, no readable text, no letters, no watermark, no ground shadow, no background effects. A colossal forbidden royal grimoire lying wide open toward the viewer, thick deep royal indigo leather cover with tarnished antique-gold corner clasps, aged tan-ochre pages covered with abstract dark ink arcane circles, a few loose pages lifting off, a dark violet void core burning in the gutter between the pages. Palette: deep royal indigo, tarnished antique gold, warm aged tan-ochre parchment, vivid deep violet. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 10. `boss_5_rift` (가로 16:9)
```
Single game sprite piece, wide horizontal 16:9 composition, one object centered in the frame, flat front view, no characters, no text, no letters, no watermark, no ground shadow, no background effects. A perfectly horizontal tear ripped through space, spanning almost the full width of the frame, widest at the middle and tapering to a sharp point at both ends, about one sixth as tall as it is wide: jagged cracked edges of vivid violet crystal shards around a solid pitch-dark void interior with a few faint distant violet sparks, small broken shards floating close along the edges. Not a claw mark, not a sword slash. Palette: pitch-dark plum void, vivid violet, pale lavender edge highlights. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 11. `boss_2_claw` (가로 16:9)
```
Single game sprite piece, wide horizontal 16:9 composition, one object centered in the frame, flat front view, no characters, no text, no letters, no watermark, no ground shadow, no background effects. Three parallel horizontal claw slash marks from a huge storm wyvern, spanning almost the full width of the frame, the middle slash slightly longer than the outer two, each slash thick in the middle and tapering to sharp points at both ends, solid crimson-red gashes with dark ink outlines and thin golden-yellow lightning cracks running along them, clear empty white gaps between the three slashes. Palette: deep crimson red, bright scarlet, golden-yellow lightning, dark ink. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 12. `fx_gimmick_turn`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about eighty percent of the width, seen perfectly face-on, no characters, no text, no letters, no watermark, no ground shadow, no background effects. A circular arcane rune wheel made of three thick curved arrows chasing each other clockwise around a ring, each arrow with a clear bold arrowhead, carved from deep violet crystal with antique-gold rims, the center of the wheel completely open with the plain white background showing through. Palette: deep violet crystal, tarnished antique gold, dark plum shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 13. `fx_void_mist` (가로 16:9)
```
Single game sprite piece, wide horizontal 16:9 composition, one object centered in the frame, flat front view, no characters, no text, no letters, no watermark, no ground shadow, no background effects. A dense horizontal bank of swirling void smoke, exactly three times as wide as it is tall, spanning almost the full width of the frame, fully opaque thick billowing clouds with no holes, dark plum and deep violet curls with a few small dull violet embers inside. Palette: dark plum black, deep violet, muted lavender highlights. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 14. `fx_guard_block`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about eighty percent of the width, seen perfectly face-on, no characters, no text, no letters, no watermark, no ground shadow, no background effects. A round magical fairy shield crest bursting into place: a circular shield of pale sky-blue crystal with a silver rim, delicate fairy wing engravings, and short sharp crystal shards radiating evenly outward around the rim. Palette: pale sky blue, brushed silver, soft white-blue highlights, dark ink outlines. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 15. `fx_void_portal`
```
Single game sprite piece, square 1:1 composition, one object centered in the frame and filling about eighty percent of the width, seen perfectly face-on, no characters, no text, no letters, no watermark, no ground shadow, no background effects. A circular void portal ring of swirling dark violet energy with torn crystalline edges and a few loose parchment scraps caught in the swirl, the center of the ring completely open with the plain white background showing through. Palette: vivid deep violet, dark plum black, pale lavender highlights, small warm tan parchment accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```
