# 아티팩트 이미지 5장 (2026-12-30, 트랙 A: 사용자가 Gemini 웹에서 생성)

- 규칙: 부위마다 1장. 등급은 그림이 아니라 칸의 바탕·테두리 색(회색·파랑·보라)으로 구분한다 (2026-12-29 사용자 결정). 그래서 그림에는 파랑과 보라를 쓰지 않는다.
- 조합: `docs/art_style_guide.md` 1.2.1. 첨부 이미지 없음. 1:1. 에셋마다 새 채팅에서 1장씩 만든다. 같은 에셋은 최대 2회.
- 원본은 `assets/_raw/ui_icon_[아이디]_v1.png`에 받고, 배경 제거와 여백 정리를 한 뒤 `assets/ui/ui_icon_[아이디].png`로 저장한다.
- 랜턴은 앱 아이콘으로도 쓴다. 배경과 따로 저장하고, 앱 아이콘에서는 가운데 60% 안에 놓는다.

## 체크리스트

| 순서 | 아이디 | 아티팩트 | 상태 |
|---|---|---|---|
| 1 | `lantern` | 반딧불 랜턴 | 저장 (2026-12-30, 1회 생성). 앱 아이콘용 큰 그림은 `assets/ui/app_icon_lantern.png` |
| 2 | `crown` | 요정왕의 왕관 | 저장 (2026-12-30, 1회 생성) |
| 3 | `sword` | 의장검 | 저장 (2026-12-30, 1회 생성) |
| 4 | `pendant` | 펜던트 | 저장 (2026-12-30, 1회 생성) |
| 5 | `pouch` | 요정 가루 주머니 | 저장 (2026-12-30, 프롬프트를 고쳐 다시 만든 v2) |

## 프롬프트

### lantern (반딧불 랜턴)
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. An old hand-carried fairy lantern: a stout hexagonal antique brass cage with a small pointed roof cap and a thick round carrying ring on top, four sturdy brass corner posts, and solid opaque warm amber honey-colored glass panes. Three plump fireflies rest inside, drawn as simple bright golden-yellow shapes against the darker amber. Bold simple silhouette with a few large shapes, readable at tiny UI size. Color palette: antique tarnished brass, warm amber, honey gold, deep umber brown shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### crown (요정왕의 왕관)
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. An ancient fairy king's crown: a heavy antique gold band with five tall pointed leaf-shaped spires, the center spire the tallest, a simple carved Celtic knot line around the band, and one large oval deep-green stone set in the center of the band. Bold simple silhouette with a few large shapes, readable at tiny UI size. Color palette: antique tarnished gold, deep forest green, dark bronze shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### sword (의장검)
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A ceremonial short sword standing diagonally from lower left to upper right with the tip pointing up, the whole sword inside the frame: a broad straight steel-grey blade with one central ridge, a wide antique gold crossguard shaped like two folded leaves, a dark crimson leather-wrapped grip, and a round gold pommel. Bold simple silhouette with a few large shapes, readable at tiny UI size. Color palette: medium steel grey, antique tarnished gold, dark crimson leather, charcoal shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### pendant (펜던트)
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A pendant necklace: one large teardrop-shaped deep ruby-red stone held in a thick antique gold claw setting, hanging from a short thick gold chain that forms a simple closed loop above it. Bold simple silhouette with a few large shapes, readable at tiny UI size. Color palette: deep ruby red, antique tarnished gold, dark wine shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```

### pouch (요정 가루 주머니)
2026-12-30 사용자 의견 "낡은 게 신경 쓰인다"로 수정: `worn`, `visible stitching`을 빼고 새것 같은 고운 가죽과 금색 잎 장식으로 바꿨다.
```
Game item icon, a single object centered and filling most of a square 1:1 frame, front three-quarter view of the object, no text, no letters, no watermark, no borders, no ground shadow, no background effects. A plump round fairy dust pouch in pristine, freshly made condition, crafted from smooth fine moss-green suede with soft even folds and a simple antique gold leaf emblem on the front, its gathered neck tied with a thick antique gold cord with two short tassels, the mouth slightly open and heaped with fine golden powder. Bold simple silhouette with a few large shapes, readable at tiny UI size. Color palette: moss green leather, antique tarnished gold, warm golden yellow powder, dark olive shadows. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading. isolated on solid white background
```
