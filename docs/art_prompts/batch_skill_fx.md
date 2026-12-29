# 동료 스킬 효과 이미지 7장 (Gemini API, 2026-12-28 사용자 승인)

동료 스킬 연출에 쓰는 소품 그림. 빛 번짐과 움직임은 코드(`js/render/StrikeFx.js`)가 더하고, 이미지는 물체만 그린다.

## 1. 작업 규칙

- 생성: `py -V:3.13 gemini_api_batch.py docs/art_prompts/batch_skill_fx.md [장수]`. 첨부 없음, 모두 1:1, 같은 에셋은 최대 2회까지.
- 화풍은 `STYLE_BASE_UI`(몸·날개·얼굴 구절 없음). 방패와 화살은 `partners.md`의 아이아스·록사나 장비 설정을 따른다.
- 흰색과 무색 투명은 배경 제거 때 지워지므로 얼음도 푸른색을 지정한다. 발광은 넣지 않는다 (스타일 가이드 규칙 4, 7).

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 에이린 보호막 (덩굴과 잎 고리) | `assets/effects/skill_eirin_ward.png` | `skill_eirin_ward_v1.png` | 완료 |
| 2 | 아이아스 방패 | `assets/effects/skill_aias_shield.png` | `skill_aias_shield_v1.png` | 완료 |
| 3 | 알렉세이 얼음 기둥 | `assets/effects/skill_aleksei_ice.png` | `skill_aleksei_ice_v1.png` | 완료 |
| 4 | 록사나 화살 | `assets/effects/skill_roxana_arrow.png` | `skill_roxana_arrow_v1.png` | 완료 |
| 5 | 에이다 시계판 | `assets/effects/skill_ada_clock.png` | `skill_ada_clock_v1.png` | 완료 |
| 6 | 셰헤라자드 마법 책 | `assets/effects/skill_scheherazade_book.png` | `skill_scheherazade_book_v1.png` | 완료 |
| 7 | 카밀라 박쥐 | `assets/effects/skill_camilla_bat.png` | `skill_camilla_bat_v1.png` | 완료 |

- 2026-12-28 1차 생성 7장 모두 검수 통과 (배경 제거 잔여물 없음), 게임 연결 완료. 사용자 화면 확인 대기.

- 2026-12-29: 3번 얼음 기둥은 바닥 느낌 때문에 게임에서 쓰지 않는다. 결정 4개를 잘라 위아래로 이은 `assets/effects/skill_aleksei_shards.png`(결정 4종, 한 칸 120×480)를 대신 쓴다.

## 3. 프롬프트 전문

### 1. `skill_eirin_ward`
```
Single game sprite, square 1:1 composition, one large circular ring filling about ninety percent of the frame, flat orthographic front view, perfectly round, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A protective druid ward ring made of two slender living vines loosely braided around each other in a full circle, with pointed green leaves of different sizes growing outward and along the curve, a few small clusters of pale green mistletoe berries, and one small carved wooden rune bead at the top, bottom, left and right. The ring is thin, about one tenth of the diameter, and the whole center of the ring is completely empty plain white background. Palette: deep forest green and fresh leaf green, warm brown vine bark, pale green berries. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 2. `skill_aias_shield`
```
Single game sprite, square 1:1 composition, one round shield centered and filling about ninety percent of the frame, flat orthographic front view, perfectly circular outline, no characters, no hands, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A huge ancient Greek hoplon shield seen straight from the front: a slightly domed polished steel face with old battle scratches, a wide raised brass rim with small evenly spaced rivets, and a large embossed antique gold crest of a winged fairy with spread wings in the center. Palette: cool blue-grey steel, antique brass and gold, dark navy shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 3. `skill_aleksei_ice`
```
Single game sprite, square 1:1 composition, one wide cluster of ice crystals centered horizontally and filling about ninety percent of the width, flat orthographic front view, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A low wide barrier of jagged faceted ice spikes erupting upward and fanning outward from a frozen base: tall sharp crystals at the far left and far right leaning outward, much shorter crystals in the middle so the cluster forms a deep open V shape, with chunky frosted ice along the bottom. Every crystal is opaque saturated ice blue with darker steel blue facets and pale cyan edges. Palette: ice blue, cyan, deep steel blue shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 4. `skill_roxana_arrow`
```
Single game sprite, square 1:1 composition, one arrow lying perfectly horizontal across the middle of the frame, arrowhead pointing exactly to the right, the arrow filling about ninety five percent of the width, flat orthographic side view, no characters, no hands, no bow, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A thick sturdy fantasy war arrow with exaggerated bold proportions: a large broad leaf-shaped antique gold arrowhead with engraved rose arabesque lines, a deep rose lacquered shaft wrapped by one thin thorned vine, a small rose flower carved where the head meets the shaft, and large layered fletching shaped like deep rose petals at the left end. Palette: deep rose pink, magenta shadows, antique gold, dark green thorns. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 5. `skill_ada_clock`
```
Single game sprite, square 1:1 composition, one round antique clock face centered and filling about ninety percent of the frame, flat orthographic front view, perfectly circular outline, no clock hands, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. An old astronomical clock dial: a wide aged brass outer ring with twelve raised plain notches, a dark navy enamel inner ring with small engraved gold star shapes, and an open center showing several interlocking antique gold gears of different sizes over a dark bronze plate, with one small round hub exactly in the middle. Palette: antique gold, aged brass, dark navy, deep brown shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 6. `skill_scheherazade_book`
```
Single game sprite, square 1:1 composition, one large open book centered and filling about ninety percent of the width, flat front view slightly from above so both open pages are visible, symmetrical, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. An ancient Persian storybook lying open: a deep jade green leather cover with antique gold arabesque corner fittings visible around the edges, thick stacks of warm parchment tan pages curving up from the center spine, the open pages decorated with faded jade and gold arabesque border patterns and small painted moon and dome shapes, and a thin gold ribbon bookmark hanging from the bottom. Palette: jade green, antique gold, warm parchment tan, dark brown shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### 7. `skill_camilla_bat`
```
Single game sprite, square 1:1 composition, one bat centered and filling about ninety five percent of the width, flat front view, symmetrical, both wings fully spread wide to the sides, no characters, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A fierce small vampire bat flying straight toward the viewer: broad jagged membrane wings in deep wine red with darker finger bones, a small dark crimson furry body, pointed ears, narrowed amber eyes and tiny sharp fangs. Palette: deep wine red, dark crimson, near black shadows, small amber accents. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```
