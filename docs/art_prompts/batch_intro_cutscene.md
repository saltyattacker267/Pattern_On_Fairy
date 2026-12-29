# 시작 컷씬 5장 (2026-12-29 사용자 시나리오)

글 없이 그림만으로 이야기를 전한다. 줄거리는 `docs/story.md`에 있다. 세로 전체 화면(9:16)이고 배경을 지우지 않는다.

## 1. 작업 규칙

- 1장씩 순서대로 만든다. 같은 그림은 최대 2회까지. API: `py -V:3.13 gemini_api_batch.py docs/art_prompts/batch_intro_cutscene.md [장수]` (사용자 승인 2026-12-29).
- 1번을 2·3번에 첨부해 같은 왕궁, 같은 구도에서 하늘만 바뀌게 한다. 4·5번에는 주인공 기준 그림을 첨부한다.
- v2 (2026-12-29 사용자 의견): 1~3번은 왕궁에서 국토를 내려다보는 시점이고 혜성은 국토에 떨어진다(왕궁은 무사하다). 5번은 비장한 얼굴. 이전 그림은 `assets/_raw/*_v1.png`.
- 5번 최종 그림은 사용자가 Gemini 웹에서 생성해 고른 것이다 (2026-12-29). 아래 5번 프롬프트에서 무릎 위까지 크게 잡도록 고쳐 썼다.
- 글자, 말풍선, 테두리를 넣지 않는다. 화면 비율이 다른 기기에서 잘릴 수 있으므로 중요한 것은 가운데에 둔다.

## 2. 진행표

| 번호 | 내용 | 저장 위치 | 원본 파일명 | 상태 |
|---|---|---|---|---|
| 1 | 왕궁에서 내려다본 평화로운 요정 왕국 (9:16, 배경 유지) | `assets/story/intro_1_palace.png` | `intro_1_palace_v2.png` | 완료 |
| 2 | 국토로 떨어지는 우울한 빛의 혜성 (9:16, 배경 유지) | `assets/story/intro_2_comet.png` | `intro_2_comet_v2.png` | 완료 |
| 3 | 쑥대밭이 된 국토와 어두워진 하늘 (9:16, 배경 유지) | `assets/story/intro_3_dark.png` | `intro_3_dark_v3.png` | 완료 |
| 4 | 얼굴이 보이지 않는 여왕 앞에서 명령을 받는 주인공 (9:16, 배경 유지) | `assets/story/intro_4_queen.png` | `intro_4_queen_v1.png` | 완료 |
| 5 | 비장한 얼굴로 모자를 고쳐 쓰며 출진하는 주인공 (9:16, 배경 유지) | `assets/story/intro_5_depart.png` | `intro_5_depart_user.png` | 완료 |

## 3. 프롬프트 전문

### 1. `intro_1_palace`
```
Full-bleed vertical 9:16 story illustration, a single continuous scene filling the whole frame, no text, no letters, no speech bubbles, no panels, no watermark, no borders, no characters. View from high up at the fairy royal palace, looking out over the whole fairy kingdom. In the near foreground, large and close to the viewer, part of the palace fills the left side and the bottom of the frame: a tall ivory stone tower with a royal-blue spire and antique-gold trim, a flying buttress shaped like an insect wing, and a wide marble balcony terrace with an ornate gold-trimmed balustrade and flowering vines along the bottom edge. Beyond and far below the balustrade, the peaceful kingdom stretches to the horizon in the middle of the frame: rolling green meadows, patchwork golden fields, small fairy villages with warm lit windows, a winding river shining in the sun, round blossoming woods and soft distant hills. The upper half is a vast clear open sky fading from warm amber at the horizon to soft lavender blue. Peaceful, prosperous, serene mood. Palette: ivory, royal blue, antique gold, meadow green, golden wheat, soft lavender, warm amber. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading.
```

### 2. `intro_2_comet`
첨부: `assets/_raw/intro_1_palace_v2.png`
```
The same scene, same camera position, same palace in the foreground, same kingdom landscape and same art style as the attached image, with one change in the sky: a single comet of gloomy melancholic light is plunging diagonally from the upper left down toward the distant open countryside in the center right of the landscape, far away from the palace, just above the horizon and about to strike the fields. The comet has a dim dark violet-black core wrapped in cold desaturated indigo and pale sickly violet light, with a very long heavy trail of drifting dark smoke and faint violet sparks crossing the upper half of the sky. The sky around the trail turns a cold muted blue violet, and a cold violet glow falls on the villages and fields below it and on the edges of the palace, while a little warm dusk light remains at the horizon. The land and the palace are still whole and undamaged. Ominous, sorrowful, silent mood. Full-bleed vertical 9:16 story illustration, a single continuous scene filling the whole frame, no text, no letters, no speech bubbles, no panels, no watermark, no borders, no characters.
```

### 3. `intro_3_dark`
첨부: `assets/_raw/intro_3_dark_v2.png` (v2는 1·2번을 첨부해 만들었다. 가까운 숲과 들판이 멀쩡해서 v3으로 고쳤다)
```
The same scene, same camera position, same palace in the foreground, same crater, same sky and same art style as the attached image, with one change: the destruction now reaches all of the land, from the horizon right up to the foot of the palace. Every blossoming tree and every green tree in the valley is now a bare charred black trunk with broken branches and a few glowing embers, with no blossoms and no leaves left anywhere beyond the balustrade; all meadows are scorched black and ash grey with no green grass left; the golden fields are burnt stubble; more glowing violet fissures run across the near ground; every village, including the houses close to the palace, is collapsed into burning ruins with broken roofs; more columns of black smoke rise and ash and embers drift through the air. The palace tower, the flying buttress, the balcony terrace, the balustrade and its flowering vines stay whole and undamaged, exactly as in the attached image. Desolate, tragic, foreboding mood, but the shapes of the land stay clearly readable. Full-bleed vertical 9:16 story illustration, a single continuous scene filling the whole frame, no text, no letters, no speech bubbles, no panels, no watermark, no borders, no characters.
```

### 4. `intro_4_queen`
첨부: `assets/characters/fairy/fairy_base.png`
```
Full-bleed vertical 9:16 story illustration, a single continuous scene filling the whole frame, no text, no letters, no speech bubbles, no panels, no watermark, no borders. The kneeling soldier is the same character as the attached image, keeping the exact same outfit, hair, pale ice-blue wings with gold veins and colors. Scene: a dim grand fairy throne hall at night, tall royal-blue marble pillars with antique-gold trim, one huge arched window behind the throne showing a black violet stormy sky. In the upper center, on a raised dais, a tall slender fairy queen stands before her throne in a long flowing ivory and gold royal gown with large graceful translucent wings and a tall crown, strongly backlit by the window so that her whole head is a dark silhouette under the crown and none of her face can be seen; she stretches one arm forward and down, pointing outward in a solemn command. In the lower center foreground, the soldier kneels on one knee on the steps, seen from behind at a three-quarter angle, head slightly bowed, her black bicorne hat with red and white plumes held against her chest in one hand so her platinum ash-blonde hair with a loose low ponytail is visible, her sabre sheathed at her hip, the crimson half-cape hanging from her belt spread on the steps. Exactly two people in the scene. A few candles give small warm lights against the cold violet window light. Solemn, tense mood. Palette: royal blue, antique gold, ivory, crimson accent, cold violet light. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges (American cartoon inspired dynamic linework), combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading.
```

### 5. `intro_5_depart`
첨부: `assets/characters/fairy/fairy_base.png`, `assets/_raw/intro_3_dark_v2.png`
```
Full-bleed vertical 9:16 story illustration, a single continuous scene filling the whole frame, no text, no letters, no speech bubbles, no panels, no watermark, no borders. The heroine is the same character as the first attached image, keeping the exact same hair, facial features, outfit, pale ice-blue wings with gold veins and colors, but with a different expression. Scene: the heroine has just left the tall open gate of the fairy palace and strides toward the viewer along a stone bridge, seen from the front from a slightly low angle, her figure large and centered from the knees up to the plume so that her face is clearly readable. Her expression is grave, solemn and resolute, the face of a soldier leaving for a war she may not return from: eyebrows drawn down and together, golden amber eyes open and burning with intense focus as they stare straight ahead from under the brim, jaw set, lips pressed firmly closed. No smile, no smirk, no blush, not sleepy. Her left hand grips the brim of her black bicorne hat with red and white plumes, pulling it down to straighten it. Her right hand firmly grips the hilt of the sabre sheathed at her hip. Her four crystalline wings are opening behind her, her crimson half-cape and ponytail blowing hard in the wind with a few drifting embers and ashes. Behind her stands the whole undamaged ivory and royal-blue palace gate with gold trim, darkened under the same heavy black violet storm clouds as in the second attached image. No tornado. Cold violet light from behind outlines her figure while a low warm firelight from ahead falls on one side of her face, leaving the other side in deep shadow. Exactly one person in the scene, two arms, one hat. Grim, heroic, determined mood. Palette: royal blue, crimson red, gold, polished silver, platinum ash-blonde, pale ice blue, against black violet. Art style: bold, thick, dark comic ink outlines with sharp chiseled edges on the clothing, props and wings (American cartoon inspired dynamic linework), but thin, soft, delicate lineart on the face, combined with rich vintage European painterly texture, visible gouache and oil brushstrokes, strong dramatic chiaroscuro lighting with deep, clearly defined form shadows, pronounced volumetric three-dimensional shading.
```
