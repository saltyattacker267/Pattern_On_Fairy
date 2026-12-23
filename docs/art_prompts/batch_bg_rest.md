# 배경 나머지 22장 생성 작업 지시서 (Antigravity용, 2026-12-23)

기획서 1.5의 4번 작업이다. 이 파일만 읽고 그대로 실행한다.

## 1. 작업 규칙

1. 아래 진행표에서 상태가 `미생성`인 항목을 위에서부터 1장씩 순서대로 생성한다. `완료`인 항목은 건너뛴다.
2. 프롬프트는 3장의 전문을 수정·요약·추가 없이 그대로 쓴다. 이미지는 첨부하지 않는다. 비율은 항목마다 다르므로 진행표를 따른다.
3. 에셋당 이미지 1장만 생성한다. 결과가 마음에 들지 않아도 다시 생성하지 않는다. 서브에이전트에도 1회 생성 후 즉시 반환하도록 지시한다.
4. 저장
   - 원본: `assets/_raw/<파일명>_v1.png`
   - 최종: `assets/backgrounds/<파일명>.png`. 배경 제거가 `안 함`이면 원본을 그대로 복사하고, `함`이면 rembg로 배경을 제거한 투명 PNG를 저장한다.
   - 여백 자르기, 회전, 크기 비율 변경, 이음매 보정을 하지 않는다.
5. 1장을 저장할 때마다 **바로** 진행표의 상태를 `완료`로 바꾼다.
6. 결과물 평가는 하지 않는다. 검수는 Claude Code가 한다.
7. 이 파일의 진행표와 중단 기록 외의 문서와 코드는 수정하지 않는다. 기존 `bg_stage_1~5.png`와 완료된 1스테이지 3장도 건드리지 않는다. 커밋과 푸시도 하지 않는다.
8. 22장이 모두 `완료`가 되면 멈춘다(STOP 4). 동료 백뷰 등 다음 에셋은 생성하지 않는다.

### 중단과 재개

- 할당량 초과(429): 재시도하지 않고 바로 멈춘다. 중단 기록에 시각, 마지막 완료 파일, 할당량이 풀리는 시각을 적고 사용자에게 알린다.
- 서버 오류(503 등)로 이미지가 나오지 않은 경우: 생성 횟수로 세지 않는다. 같은 조건으로 2번까지 다시 호출하고, 그래도 안 되면 위와 같이 기록하고 멈춘다.
- 원본은 있는데 최종 파일이 없으면 다시 생성하지 않고 저장 단계부터 이어서 한다.
- 재개: 같은 명령을 다시 받으면 진행표의 첫 `미생성` 항목부터 이어서 한다.

## 2. 진행표

| 번호 | 파일명 | 내용 | 비율 | 배경 제거 | 상태 |
|---|---|---|---|---|---|
| 1 | `bg_prop_1_arch` | 1스테이지 장식 아치 | 세로 3:4 | 함 | 완료 |
| 2 | `bg_prop_1_oak` | 1스테이지 장식 참나무 | 세로 3:4 | 함 | 완료 |
| 3 | `bg_stage_2_sky` | 2스테이지 하늘·지평선 | 가로 16:9 | 안 함 | 완료 |
| 4 | `bg_stage_2_ground` | 2스테이지 원근 바닥 (반복 이미지) | 정사각 1:1 | 안 함 | 완료 |
| 5 | `bg_prop_2_crag` | 2스테이지 장식 떠 있는 바위 | 세로 3:4 | 함 | 완료 |
| 6 | `bg_prop_2_tower` | 2스테이지 장식 감시탑 | 세로 3:4 | 함 | 완료 |
| 7 | `bg_prop_2_deadtree` | 2스테이지 장식 죽은 나무 | 세로 3:4 | 함 | 완료 |
| 8 | `bg_stage_3_sky` | 3스테이지 하늘·지평선 | 가로 16:9 | 안 함 | 완료 |
| 9 | `bg_stage_3_ground` | 3스테이지 원근 바닥 (반복 이미지) | 정사각 1:1 | 안 함 | 완료 |
| 10 | `bg_prop_3_cypress` | 3스테이지 장식 사이프러스 | 세로 3:4 | 함 | 완료 |
| 11 | `bg_prop_3_toadstool` | 3스테이지 장식 독버섯 | 세로 3:4 | 함 | 완료 |
| 12 | `bg_prop_3_stump` | 3스테이지 장식 부러진 고목 | 세로 3:4 | 함 | 완료 |
| 13 | `bg_stage_4_sky` | 4스테이지 하늘·지평선 | 가로 16:9 | 안 함 | 완료 |
| 14 | `bg_stage_4_ground` | 4스테이지 원근 바닥 (반복 이미지) | 정사각 1:1 | 안 함 | 완료 |
| 15 | `bg_prop_4_shelf` | 4스테이지 장식 연금술 선반 | 세로 3:4 | 함 | 완료 |
| 16 | `bg_prop_4_boiler` | 4스테이지 장식 보일러 | 세로 3:4 | 함 | 완료 |
| 17 | `bg_prop_4_retort` | 4스테이지 장식 증류 작업대 | 세로 3:4 | 함 | 완료 |
| 18 | `bg_stage_5_sky` | 5스테이지 하늘·지평선 | 가로 16:9 | 안 함 | 완료 |
| 19 | `bg_stage_5_ground` | 5스테이지 원근 바닥 (반복 이미지) | 정사각 1:1 | 안 함 | 미생성 |
| 20 | `bg_prop_5_pillar` | 5스테이지 장식 기둥 | 세로 3:4 | 함 | 미생성 |
| 21 | `bg_prop_5_banner` | 5스테이지 장식 깃발 | 세로 3:4 | 함 | 미생성 |
| 22 | `bg_prop_5_arch` | 5스테이지 장식 아치 | 세로 3:4 | 함 | 미생성 |

### 중단 기록

#### 1차 중단
- **중단 시각:** 2026-12-23 16:48 KST (`2026-12-23T07:48:05Z`)
- **사유:** 이미지 생성 할당량 초과 (`HTTP 429 RESOURCE_EXHAUSTED`, 6번 `bg_prop_2_tower` 생성 시도 중 발생, 재시도 없이 즉시 중단)
- **마지막 완료 파일:** 5번 `bg_prop_2_crag` (`assets/backgrounds/bg_prop_2_crag.png`, 원본 `assets/_raw/bg_prop_2_crag_v1.png`)
- **할당량 해제 예정 시각:** 2026-12-23 약 20:52 KST (`4h3m31s` 후, 20:51:36 KST 기준)
- **재개 지점:** 6번 `bg_prop_2_tower`부터 이어서 진행

#### 2차 중단
- **중단 시각:** 2026-12-23 21:13 KST (`2026-12-23T12:13:04Z`)
- **사유:** 이미지 생성 할당량 초과 (`HTTP 429 RESOURCE_EXHAUSTED`, 19번 `bg_stage_5_ground` 생성 시도 중 발생, 재시도 없이 즉시 중단)
- **마지막 완료 파일:** 18번 `bg_stage_5_sky` (`assets/backgrounds/bg_stage_5_sky.png`, 원본 `assets/_raw/bg_stage_5_sky_v1.png`)
- **할당량 해제 예정 시각:** 2026-12-24 약 01:52 KST (`4h38m33s` 후, `2026-12-24 01:51:37 KST` 기준)
- **재개 지점:** 19번 `bg_stage_5_ground`부터 이어서 진행 (19~22번 4장 남음)

## 3. 프롬프트 전문

### 1. `bg_prop_1_arch` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a ruined fragment of a moss-draped granite fortress archway with faint carved Celtic spiral motifs on its stones, one standing side with half of the broken arch curving overhead, ivy hanging from the stones, weathered grey stone lit by soft warm dawn light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 2. `bg_prop_1_oak` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a gnarled ancient oak tree with a twisted trunk and a dense emerald leaf canopy, moss on the bark, thick roots spreading at the base, lit by soft warm dawn light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 3. `bg_stage_2_sky` (가로 16:9)
```
Game background illustration, horizontal 16:9 composition, third-person view from behind a flying traveler looking straight ahead into the distance, a tall sky filling the upper three quarters of the image, the horizon line very low in the frame, running straight across near the bottom with only the bottom quarter of the image below it, distant scenery standing on that low horizon, a shallow strip of soft low fog along the bottom edge below it, no characters, no text, no letters, no watermark, no borders. Scene: a vast sea of storm clouds stretching toward the horizon, distant floating slate-rock cliff islands with tiny ruined stone watchtowers on the far horizon, brilliant forked lightning bursting inside the cloud banks and lighting the whole stormy sky from within in pale gold and silvery blue, luminous silvery storm light filling the air, the low fog below the horizon in bright silvery blue-grey, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 4. `bg_stage_2_ground` (정사각 1:1)
```
Seamless tileable ground texture, square 1:1 composition, straight top-down view looking directly down at flat ground: the top edge continues into the bottom edge and the left edge continues into the right edge, only the flat ground surface fills the whole image, small details scattered evenly and irregularly across the whole surface with no single large centerpiece and no mirrored layout, even soft lighting across the whole image, no text, no letters, no watermark, no borders. Ground: a dense flat sea of storm-blue and silver-grey thunderclouds seen from above, soft rolling cloud tops of varied sizes spread evenly, pale gold lightning light shining inside many scattered clouds and lighting their tops, soft blue shadows between the cloud tops, calm medium tones. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 5. `bg_prop_2_crag` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a floating jagged dark slate-rock crag with windswept cliff grass on top and small rocks crumbling from its pointed underside, lit by cold silvery lightning light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 6. `bg_prop_2_tower` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a weathered ruined stone watchtower standing on a small floating slate-rock island, broken battlements at the top, cliff grass around its base, the rock island tapering to a jagged point underneath, lit by cold silvery lightning light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 7. `bg_prop_2_deadtree` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a storm-bent dead tree with bare twisted dark branches leaning to one side, growing from a small floating chunk of slate rock, lit by cold silvery lightning light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 8. `bg_stage_3_sky` (가로 16:9)
```
Game background illustration, horizontal 16:9 composition, third-person view from behind a flying traveler looking straight ahead into the distance, a tall sky filling the upper three quarters of the image, the horizon line very low in the frame, running straight across near the bottom with only the bottom quarter of the image below it, distant scenery standing on that low horizon, a shallow strip of soft low fog along the bottom edge below it, no characters, no text, no letters, no watermark, no borders. Scene: a dense ancient swamp forest stretching toward the horizon, distant silhouettes of towering cypress trees draped with hanging moss along the far horizon, a luminous shimmering haze of pale green mist filling the air, soft light diffusing through it in bright jade and pale lime green, faint shafts of light between the trees, the low fog below the horizon in luminous pale jade green, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 9. `bg_stage_3_ground` (정사각 1:1)
```
Seamless tileable ground texture, square 1:1 composition, straight top-down view looking directly down at flat ground: the top edge continues into the bottom edge and the left edge continues into the right edge, only the flat ground surface fills the whole image, small details scattered evenly and irregularly across the whole surface with no single large centerpiece and no mirrored layout, even soft lighting across the whole image, no text, no letters, no watermark, no borders. Ground: murky reflective swamp water mirroring a pale green haze, covered with scattered patches of duckweed and lily pads, small mossy mud islets of varied sizes with tiny plum-purple and muted chartreuse toadstools, floating twigs, thin wisps of pale jade-green mist drifting over the surface, evenly lit teal and olive tones, calm medium-dark tones. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 10. `bg_prop_3_cypress` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall gnarled swamp cypress tree with long curtains of hanging moss and twisted knobby roots at its base, lit by soft pale green hazy light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 11. `bg_prop_3_toadstool` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a cluster of giant swamp toadstools of different heights, plum-purple and muted chartreuse caps with pale olive-green spots, growing from a small mossy mud mound, lit by soft pale green hazy light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 12. `bg_prop_3_stump` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a broken dead tree snag with splintered top, rotting bark draped with hanging moss, sprawling twisted roots at the base, lit by soft pale green hazy light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 13. `bg_stage_4_sky` (가로 16:9)
```
Game background illustration, horizontal 16:9 composition, third-person view from behind a flying traveler looking straight ahead into the distance, a soaring hall interior filling the upper three quarters of the image, the horizon line very low in the frame, running straight across near the bottom with only the bottom quarter of the image below it, distant scenery standing on that low horizon, a shallow strip of soft low fog along the bottom edge below it, no characters, no text, no letters, no watermark, no borders. Scene: the far end of an endless abandoned royal alchemy workshop hall stretching toward the horizon, distant soaring gothic vaulted stone arches and rows of dusty shelves fading into the distance, countless torches burning in iron wall brackets and braziers all along the hall, filling the air with warm amber firelight and a hazy golden smoke, the low haze below the horizon in luminous warm amber, the far end of the hall near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 14. `bg_stage_4_ground` (정사각 1:1)
```
Seamless tileable ground texture, square 1:1 composition, straight top-down view looking directly down at flat ground: the top edge continues into the bottom edge and the left edge continues into the right edge, only the flat ground surface fills the whole image, small details scattered evenly and irregularly across the whole surface with no single large centerpiece and no mirrored layout, even soft lighting across the whole image, no text, no letters, no watermark, no borders. Ground: a cracked stone workshop floor of irregular worn flagstones in varied sizes, small scattered faint weathered bronze alchemical rune marks, spilled glass shards, small puddles of muted emerald liquid, scattered loose parchment scraps, dust in the cracks, evenly washed in warm amber torchlight with cool slate shadows in the cracks, calm medium-dark tones. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 15. `bg_prop_4_shelf` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall dark wooden alchemy shelf crowded with dusty glass alembics, flasks of muted emerald and amber liquid and old books, a tarnished brass pipe running up its side, a burning torch in an iron bracket on its side, lit by warm amber torchlight. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 16. `bg_prop_4_boiler` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall tarnished brass and copper alchemical boiler column with riveted plates, coiled pipes, gauges and a small open furnace door showing warm amber fire, lit by warm amber torchlight. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 17. `bg_prop_4_retort` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a heavy dark wooden workbench stand holding large copper retorts and a tall glass distillation apparatus with muted emerald liquid, tarnished brass clamps and tubes, lit by warm amber torchlight. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 18. `bg_stage_5_sky` (가로 16:9)
```
Game background illustration, horizontal 16:9 composition, third-person view from behind a flying traveler looking straight ahead into the distance, a tall ruined hall open to the sky filling the upper three quarters of the image, the horizon line very low in the frame, running straight across near the bottom with only the bottom quarter of the image below it, distant scenery standing on that low horizon, a shallow strip of soft low fog along the bottom edge below it, no characters, no text, no letters, no watermark, no borders. Scene: the far end of a vast ruined fairy palace hall stretching toward the horizon, distant silhouettes of shattered royal-blue marble pillars and a broken vaulted roof open to the sky, a sweeping sunset twilight sky beyond in warm amber, rose and soft lavender fading upward, long golden sunset light streaming through the broken roof and archways, faint antique-gold glints on far ruins, the low haze below the horizon in luminous warm rose-gold, the sky near the horizon the brightest part of the image, soft low-contrast distant details. Overall bright, softly glowing high-key light across the whole image, with only a few small pale shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 19. `bg_stage_5_ground` (정사각 1:1)
```
Seamless tileable ground texture, square 1:1 composition, straight top-down view looking directly down at flat ground: the top edge continues into the bottom edge and the left edge continues into the right edge, only the flat ground surface fills the whole image, small details scattered evenly and irregularly across the whole surface with no single large centerpiece and no mirrored layout, even soft lighting across the whole image, no text, no letters, no watermark, no borders. Ground: irregular cracked royal-blue marble floor slabs of varied sizes fitted closely together, thin worn antique-gold Celtic knotwork inlay lines on some slabs, a few thin dark violet fissures, scattered drifting parchment pages and small marble debris, evenly washed in warm amber and rose sunset light with soft lavender shadows, calm medium tones. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. Subtle canvas and aged paper grain texture.
```

### 20. `bg_prop_5_pillar` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall shattered royal-blue marble palace pillar with worn antique-gold Celtic knotwork bands, its upper part broken off, a few thin dark violet fissures, lit by warm sunset light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 21. `bg_prop_5_banner` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a tall antique-gold royal banner pole with a torn deep crimson-violet velvet banner hanging from it, frayed edges and faded gold embroidery, lit by warm sunset light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```

### 22. `bg_prop_5_arch` (세로 3:4)
```
Single standalone scenery object for a game background, vertical 3:4 composition, seen at eye level from the front with a slight side angle as it stands beside the path, the whole object inside the frame from top to base, centered, the base ends cleanly at the bottom, no characters, no text, no letters, no watermark, no borders, no ground shadow. Object: a broken fragment of a royal-blue marble palace archway with worn antique-gold Celtic knotwork trim, its edges crumbling into small pieces, a few thin dark violet fissures, lit by warm sunset light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading., isolated on solid white background
```
