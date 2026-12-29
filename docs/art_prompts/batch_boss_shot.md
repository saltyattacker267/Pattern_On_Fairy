# 보스 투사체 이미지 5장 (2026-12-29 사용자 요청)

보스가 공격할 때 던지는 투사체다. 보스 앞에 작게 모였다가, 커지면서 주인공에게 날아온다. 구조물보다 위에 보인다. 회전·크기·꼬리 가루·터지는 움직임은 코드(`FieldRenderer._drawShot`, 값은 `Balance.attackFx`)가 더하고, 이미지는 물체만 그린다.

## 1. 작업 규칙

- 첨부 없음, 모두 1:1, 1장씩 순서대로, 같은 에셋은 최대 2회까지. 배경 제거 후 1024×1024 투명 PNG로 저장한다.
- 화면에서 돌면서 커지므로 윤곽이 둥글고 위아래 구분이 없어야 한다. 그림자와 빛 번짐은 넣지 않는다.
- 흰색과 무색 투명은 배경 제거 때 지워지므로 번개·거미줄·불꽃도 진한 색을 지정한다 (스타일 가이드 규칙 4, 7).
- 파일을 저장 위치에 넣으면 코드 수정 없이 게임에 나온다. 그림이 없는 보스는 지금처럼 몸으로 달려든다.
- API로 생성할 때: `py -V:3.13 gemini_api_batch.py docs/art_prompts/batch_boss_shot.md [장수]` (유료, 사용자가 정한 뒤에만).

- 3번은 뭉치가 아니라 펼쳐진 거미줄이다 (2026-12-29 사용자 지시: 뭉치라고 쓰면 지난번처럼 실뭉치가 나올 수 있음).

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 골렘 타이탄 바위 | `assets/bosses/boss_1_shot.png` | `boss_1_shot_v1.png` | 완료 |
| 2 | 스톰 와이번 번개 구체 | `assets/bosses/boss_2_shot.png` | `boss_2_shot_v1.png` | 완료 |
| 3 | 스파이더 퀸 펼쳐진 독 거미줄 | `assets/bosses/boss_3_shot.png` | `boss_3_shot_v1.png` | 완료 |
| 4 | 키메라 비스트 화염구 | `assets/bosses/boss_4_shot.png` | `boss_4_shot_v1.png` | 완료 |
| 5 | 아케인 오버로드 공허 구체 | `assets/bosses/boss_5_shot.png` | `boss_5_shot_v1.png` | 완료 |

- 2026-12-29: 3번 거미줄은 생성본이 어두워 밝은 독 초록으로 색만 바꿨다 (바꾸기 전 파일 `assets/_raw/boss_3_shot_grey.png`).

## 3. 프롬프트 전문

### 1. `boss_1_shot`
```
Single game sprite, square 1:1 composition, one projectile object centered and filling about eighty five percent of the frame, flying straight toward the viewer, seen directly from the front, compact and roughly round silhouette so it can spin, no characters, no creatures, no hands, no text, no letters, no watermark, no borders, no ground, no ground shadow, no background effects, no glow haze around the object. A massive jagged boulder torn from a ruined fortress: chunky dark granite with broken angular facets, emerald moss and a short piece of ivy in the cracks, a few deep cracks filled with solid saturated violet crystal, and three small stone chips tightly hugging its edge. Palette: dark granite grey, emerald moss green, saturated violet accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 2. `boss_2_shot`
```
Single game sprite, square 1:1 composition, one projectile object centered and filling about eighty five percent of the frame, flying straight toward the viewer, seen directly from the front, compact and roughly round silhouette so it can spin, no characters, no creatures, no hands, no text, no letters, no watermark, no borders, no ground, no ground shadow, no background effects, no glow haze around the object. A violent ball of storm lightning: a dark storm-indigo swirling thundercloud core tightly wrapped by thick jagged golden-yellow lightning bolts curling around the sphere, with short forked bolt tips sticking out evenly in every direction. All shapes are solid and opaque with crisp dark ink outlines. Palette: golden yellow, amber, dark storm indigo, near black shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 3. `boss_3_shot`
```
Single game sprite, square 1:1 composition, one projectile object centered and filling about eighty five percent of the frame, flying straight toward the viewer, seen directly from the front, round silhouette so it can spin, no characters, no creatures, no hands, no text, no letters, no watermark, no borders, no ground, no ground shadow, no background effects, no glow haze around the object. A wide open spread spider web flung flat toward the viewer like a thrown net: a classic round orb web with ten thick straight silk spokes radiating from a small dense center and five clearly separated thick spiral silk threads connecting them, wide empty gaps of plain white background between the threads, slightly ragged outer edge with a few short torn thread ends, and solid toxic chartreuse-lime venom droplets beading on the threads. It is a flat open web, not a ball, not a bundle, not a knot, not a rope. All threads are thick, dark muted bone grey with crisp dark ink outlines. Palette: dark muted bone grey, toxic chartreuse lime, dark swamp green shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 4. `boss_4_shot`
```
Single game sprite, square 1:1 composition, one projectile object centered and filling about eighty five percent of the frame, flying straight toward the viewer, seen directly from the front, compact and roughly round silhouette so it can spin, no characters, no creatures, no hands, no text, no letters, no watermark, no borders, no ground, no ground shadow, no background effects, no glow haze around the object. A roaring alchemical fireball: a molten dark ember core with cracked black crust, wrapped in thick swirling flames that curl around the sphere into a compact spiral with short sharp flame tips on all sides. The flames are solid opaque painted shapes with crisp dark ink outlines. Palette: deep orange, amber gold, crimson red, dark burnt brown. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 5. `boss_5_shot`
```
Single game sprite, square 1:1 composition, one projectile object centered and filling about eighty five percent of the frame, flying straight toward the viewer, seen directly from the front, compact and roughly round silhouette so it can spin, no characters, no creatures, no hands, no text, no letters, no watermark, no borders, no ground, no ground shadow, no background effects, no glow haze around the object. A forbidden void sphere: a deep black-violet orb with a swirling spiral of solid dark purple energy, held inside one broken antique gold rune ring that tightly surrounds it, with four small torn parchment tan page scraps and a few sharp violet crystal shards orbiting close to the edge. The rune marks are abstract geometric notches, not letters. Palette: black violet, royal purple, antique gold, parchment tan. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```
