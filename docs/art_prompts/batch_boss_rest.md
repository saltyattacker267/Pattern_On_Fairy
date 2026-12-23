# 보스 나머지 13장 생성 작업 지시서 (Antigravity용, 2026-12-23)

기획서 1.5의 2번 작업이다. 이 파일만 읽고 그대로 실행한다. 프롬프트는 골렘 2차에서 효과를 본 수정을 반영한 완성본이며, `docs/art_prompts/bosses.md` 4.6·4.7의 블록보다 이 파일을 우선한다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 비율은 1:1이다.
3. 그로기는 진행표에 적힌 첨부 이미지를 반드시 첨부한다. 나머지는 첨부하지 않는다.
4. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
5. 저장
   - 배경 제거 전 원본: `assets/_raw/<파일명>_v1.png`
   - 배경 제거(rembg)한 투명 PNG: `assets/bosses/<파일명>.png`
   - 여백 자르기, 회전, 크기 비율 변경을 하지 않는다.
6. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다. 몰아서 바꾸지 않는다.
7. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
8. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 커밋과 푸시도 하지 않는다.
9. 13장이 모두 `완료`가 되면 멈춘다(STOP 2). 배경 등 다음 에셋은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 투명 PNG가 없으면 다시 생성하지 않고 배경 제거부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 첨부 | 상태 |
|---|---|---|---|---|
| 1 | `boss_2_struct_joint` | 스톰 와이번 매듭 | 없음 | 완료 |
| 2 | `boss_2_struct_segment` | 스톰 와이번 선분 | 없음 | 완료 |
| 3 | `boss_2_groggy` | 스톰 와이번 그로기 | `assets/bosses/boss_2_idle.png` | 완료 |
| 4 | `boss_3_struct_joint` | 스파이더 퀸 매듭 | 없음 | 완료 |
| 5 | `boss_3_struct_segment` | 스파이더 퀸 선분 | 없음 | 완료 |
| 6 | `boss_3_groggy` | 스파이더 퀸 그로기 | `assets/bosses/boss_3_idle.png` | 완료 |
| 7 | `boss_4_struct_joint` | 키메라 비스트 매듭 | 없음 | 완료 |
| 8 | `boss_4_struct_segment` | 키메라 비스트 선분 | 없음 | 완료 |
| 9 | `boss_4_groggy` | 키메라 비스트 그로기 | `assets/bosses/boss_4_idle.png` | 완료 |
| 10 | `boss_5_struct_joint` | 아케인 오버로드 매듭 | 없음 | 완료 |
| 11 | `boss_5_struct_segment` | 아케인 오버로드 선분 | 없음 | 완료 |
| 12 | `boss_5_groggy` | 아케인 오버로드 그로기 | `assets/bosses/boss_5_idle.png` | 완료 |
| 13 | `fx_groggy_dizzy` | 공용 헤롱거림 표시 | 없음 | 완료 |

### 중단 기록

- **중단 시각:** 2026-12-23 11:25 KST (`2026-12-23T02:25:04Z`)
- **사유:** 이미지 생성 할당량 초과 (`HTTP 429 RESOURCE_EXHAUSTED`, 9번 `boss_4_groggy` 생성 시도 중 발생, 재시도 없이 즉시 중단)
- **마지막 완료 파일:** 8번 `boss_4_struct_segment` (`assets/bosses/boss_4_struct_segment.png`, 원본 `assets/_raw/boss_4_struct_segment_v1.png`)
- **할당량 해제 예정 시각:** 2026-12-23 약 15:52 KST (`4h26m32s` 후, 15:51:36 KST 기준)
- **재개 및 완료:** 2026-12-23 15:53 KST 재개 → 16:03 KST 9~13번 완료 (총 13장 모두 `완료`, STOP 2)

## 3. 프롬프트 전문

### 1. `boss_2_struct_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A crackling round burst of golden-yellow lightning discharge with short forked sparks spreading evenly in all directions, a dark storm-indigo core, crisp dark ink outlines. Palette: golden-yellow lightning, dark storm slate blue, midnight indigo. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 2. `boss_2_struct_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A single thick jagged golden-yellow lightning bolt with a dark storm-indigo core, crisp dark ink outlines, its small zigzags staying within a constant thickness. Palette: golden-yellow lightning, dark storm slate blue, midnight indigo. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 3. `boss_2_groggy`
```
Same boss monster as the attached image, keeping the exact same creature identity, materials, colors and art style, changing the pose as described below; the pose must clearly differ from the attached image. Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer. A fierce ancient storm wyvern corrupted by the void: sleek heavily-scaled dark storm-slate and midnight-blue draconic beast wearing weathered tattered golden-trimmed royal cavalry barding straps across its neck and chest; horned dragon skull-crest with dimmed unfocused eyes, razor-beaked snout, immense leathery storm-indigo wings patterned with crisp jagged golden lightning-bolt veins and subtle dark void-plum storm marbling along the outer wingtips, armored raptor talons, and a long whip-like barbed draconic tail tipped with a metallic lightning-prong fin. Pose: dazed and lurching in mid-air inside the 1:1 square, body tilted sideways, one wing half-folded and sagging low while the other wing stays spread wide straining to hold balance, the neck drooping with the horned head lolling to one side, the long barbed tail hanging limp. Palette: dark storm slate blue, midnight indigo scales, weathered antique gold cavalry barding, crisp golden-yellow lightning markings. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 4. `boss_3_struct_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A dense round knot of thick muted bone-grey spider silk strands wound tightly together like a small cocoon. Palette: muted bone-grey silk strands, dark charcoal plum shadows, small toxic chartreuse-lime accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 5. `boss_3_struct_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A thick twisted rope of muted bone-grey spider silk strands with tiny toxic chartreuse-lime dew drops along it. Palette: muted bone-grey silk strands, dark charcoal plum shadows, small toxic chartreuse-lime accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 6. `boss_3_groggy`
```
Same boss monster as the attached image, keeping the exact same creature identity, materials, colors and art style, changing the pose as described below; the pose must clearly differ from the attached image. Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer. A terrifying giant swamp spider queen brooding corrupted void eggs: colossal dark charcoal-plum and mossy toxic-green armored arachnid carapace crowned with jagged chitin horns, cluster of glossy dimmed spider eyes, huge dripping dark venomous fangs tipped in toxic chartreuse-green, eight long segmented razor-barbed chitin legs banded with swamp moss and toxic olive, and a swollen ornate dark plum abdomen patterned with deep violet void egg-sacs. Pose: staggered and off-balance inside the 1:1 square, the legs on one side buckled so the body tilts heavily toward that side, the legs on the other side splayed out unevenly, the fangs hanging slack and parted, the forelegs drooping in disarray. Palette: dark charcoal plum, mossy swamp green, toxic chartreuse-lime venom accents, muted bone-grey silk strands. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 7. `boss_4_struct_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A heavy round tarnished antique brass shackle ring, its center fully closed by a solid riveted brass plate with a small alchemical seal lock. Palette: tarnished antique brass, dark bronze shadows, weathered brown patina. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 8. `boss_4_struct_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A heavy chain of tarnished antique brass links lying perfectly straight, the links alternating face-on and edge-on. Palette: tarnished antique brass, dark bronze shadows, weathered brown patina. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 9. `boss_4_groggy`
```
Same boss monster as the attached image, keeping the exact same creature identity, materials, colors and art style, changing the pose as described below; the pose must clearly differ from the attached image. Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer. A monstrous royal alchemist's chimera experiment enlarged by a void catalyst: massive muscular dark russet-charcoal lion body bound in heavy riveted tarnished-brass alchemical harnesses and stitched leather straps, maned lion head with dimmed eyes, huge dark leathery bat wings sprouting from its broad shoulders, a giant venomous dark emerald-and-bronze hooded serpent growing as its long powerful tail, and an exposed brass-caged alchemical heart chamber in its chest tinted dark void-violet and emerald from the corrupted catalyst. Pose: staggered inside the 1:1 square, the front legs buckled so the chest sinks forward and low while the hind legs stay standing, the lion head drooping heavily, the serpent tail hanging limp, the bat wings half-folded and sagging. Palette: dark russet charcoal fur, tarnished antique brass harnesses, weathered brown leather, dark plum-black bat wings, emerald-bronze serpent scales. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 10. `boss_5_struct_joint`
```
Single game sprite piece, square 1:1 composition, one compact object centered in the frame and filling about sixty percent of the width, nearly symmetrical round shape seen perfectly face-on, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A round antique-gold rune disc engraved with concentric arcane circles and angular runes on a deep royal indigo face. Palette: deep royal indigo, tarnished antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 11. `boss_5_struct_segment`
```
Single seamless straight game sprite segment, square 1:1 composition, one straight band running perfectly horizontally across the full width of the frame from the left edge to the right edge, both ends cut off flat exactly at the image edges so it tiles end to end, constant slim thickness of only one fifth of the image height with the space above and below it left plain white, centered vertically, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A straight deep royal indigo ribbon band edged with antique-gold trim and engraved with a row of angular golden runes. Palette: deep royal indigo, tarnished antique gold. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 12. `boss_5_groggy`
```
Same boss monster as the attached image, keeping the exact same creature identity, materials, colors and art style, changing the pose as described below; the pose must clearly differ from the attached image. Full body character illustration, square 1:1 composition, entire figure inside the frame, centered, no text, no letters, no watermark, no borders, no ground shadow, no background effects. Orthographic 2D front view, facing the viewer. The supreme final boss, the Void Overlord fused with a forbidden royal grimoire: regal figure clad in floating ornate tarnished-gold and deep royal-indigo palace plate armor and tattered royal plum robes, crowned with a shattered asymmetric antique-gold fairy king crown above a shadowed hooded visor housing two dimmed eyes; a massive dark violet void core floats inside his fractured armored chest, flanked by hovering aged-parchment pages inscribed with crisp dark ink runes and a colossal leather-and-gold forbidden grimoire bound to his power. Pose: reeling in mid-air inside the 1:1 square, body tilted off-balance, one armored hand clutching his head, the shattered crown knocked askew, the grimoire slipping from his other hand with a few loose pages drifting, the dark violet void core dimmed. Palette: deep royal indigo, tarnished antique gold, dark obsidian-plum robes, warm aged tan-ochre parchment pages, vivid deep violet and dark indigo inside the void core. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the body, clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face for a gentler expression, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows on the body and clothing, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 13. `fx_groggy_dizzy`
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A dizzy daze marker: four small five-pointed stars of softly worn antique gold spaced evenly around a thin tilted oval orbit ring of muted violet, seen slightly from above, the center of the ring left empty. Palette: softly worn antique gold, muted dusky violet, dark ink outlines. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```
