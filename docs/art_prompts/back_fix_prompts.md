# 동료 그림 재작업 프롬프트 (2026-12-28, 사용자가 Gemini 웹에서 직접 생성)

## 점검 결과 (빛 방향, 선 굵기, 색 농도, 정면·뒷모습 일치)
주인공과 동료 11명의 정면 12장, 뒷모습 12장을 비교했다. 기준은 가장 완성도가 높은 카스미·에이다·비요른 뒷모습.
- **뒷모습 재작업 8장:** 카밀라, 록사나, 카탈리나, 에이린, 셰헤라자드, 아이아스, 다온, 알렉세이 (외곽선이 가늘고 색이 옅음, 날개가 정면과 다름)
- **정면 재작업 권장 1장:** 에이다 (날개가 바랜 노란색이고 외곽선이 흐림, 모래시계 고리 둘레에 흰 얼룩)
- **여유가 있으면 2장:** 비요른 정면(날개가 탁함), 셰헤라자드 정면(날개와 베일 외곽선이 약함)
- 나머지는 유지. 카스미 뒷모습은 아래 날개 꼬리가 정면과 조금 다르지만 품질은 높다.

## 방법
- 복사 버튼이 있는 페이지: `docs/art_prompts/back_fix.html` (브라우저로 연다).
1. 새 채팅에 흰 배경 정면 그림 1장만 첨부한다 (`assets/_raw/attach/[영문명]_2_front.png`).
2. 아래 프롬프트를 붙여 넣는다. 한 명당 새 채팅을 쓴다.
3. 내려받은 뒤 Claude Code에 알리면 검수, 배경 제거, 좌우 반전본 저장을 한다. 승인 전에는 지금 파일을 덮어쓰지 않는다.
- 빛은 바로 위쪽으로 통일한다. 게임이 그림을 좌우로 뒤집어 쓰므로 옆에서 비추면 슬롯에 따라 빛이 반대로 보인다.
- **자세 규칙 (2026-12-28 사용자 요청): 동료마다 개성 있는 자세로 만든다.** 처음에는 7명 모두 팔을 골반 높이로 내리게 해서 록사나의 활 쏘는 자세가 사라졌다. 날개가 4장이면 윗날개와 아랫날개 사이 틈으로 팔을 뻗어 겹침을 피한다.
- **날개가 몸 앞쪽(가슴 쪽)으로 갈 때 (2026-12-29, 다온에서 해결):** 긴 머리를 어깨 앞으로 넘겨 등판을 비우고, 날개 뿌리가 등판에 모여 보인다고 쓰고, 보는 사람에게 가까운 순서(날개 → 등 → 팔)를 적는다. "날개가 팔을 가리지 말라"는 쓰지 않는다.

## 1. 카밀라 뒷모습 (`camilla`)
- 1차(지금 뒷모습 + 정면 첨부, 고치기) 실패 (2026-12-28): 날개를 맞추면 검과 잔이 날개 뒤로 가고, 검과 잔이 맞으면 날개가 2겹이 됨. 뒤에서는 날개가 팔보다 앞에 있는데 "종아리까지 늘어뜨리되 팔을 가리지 말라"고 써서 서로 어긋났다.
- 2차: 새로 만든다. 날개는 위로 펼치고 팔은 날개 아래로 내려 겹치지 않게 한다. **첨부는 정면(`camilla_2_front.png`) 1장만.** → 1회 생성에 성공, 2026-12-28 사용자 확인, 게임 적용 완료 (원본 `assets/_raw/battle_back_camilla_v2.png`).
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for her costume, colors, wing design and line quality. Do not copy its front view or its pose.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips, centered, isolated on a solid pure white background. Rear back view, camera behind her at mid height. Her head is turned slightly toward the upper right, so only the back of her head and headdress and one long pointed ear are clearly visible.

Pose and layout, from top to bottom:
- Wings, upper half of the picture: exactly two bat wings in total, one on the left and one on the right, both attached to her upper back between the shoulder blades. They are raised and spread wide, arched high above her shoulders. The lower jagged edges of the wings end at the height of her waist. Nothing is drawn behind or below them that looks like another wing.
- Arms, below the wings: both arms are lowered and held away from her body, so her forearms and hands are at hip height, completely below the lower edges of the wings, against the white background. Her left hand holds a crystal goblet of dark red wine upright at hip height on the left side. Her right hand holds a long straight sword with a ruby-studded cross guard on the right side, the blade pointing outward and down to the right.
- The wings, the goblet and the sword do not touch or overlap each other.
- Legs: hovering in mid-air, one knee bent slightly higher than the other.

Wings: very large, opaque deep wine red membrane, almost black finger bones and edges, long jagged pointed tips, one curved claw at the top of each wing.

Character: slender, tall, pale female vampire fairy, young adult, 7.5 heads tall. Long straight black hair with dark red streaks falling down the center of her back between the wings. Tall jeweled kokoshnik headdress in black and gold set with rubies, with hanging garnet bead strands. Off-the-shoulder dark blood red silk mini dress with black fur trim, gold-embroidered brocade corset laced at the back, short red puffed sleeves, short sheer black chiffon sleeves hanging from the elbows, short layered skirt with black lace hem. Black thigh-high stockings with red ribbon garters, black heeled ankle boots with gold trim.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and chiffon, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: dark blood red, black, antique gold, ruby. No pale or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 2. 록사나 뒷모습 (`roxana`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_roxana_v2.png`
- 확인할 점: 자세: 활을 끝까지 당긴 조준 자세. 날개 4장, 끝이 뾰족하고 자홍색 테두리. 활이 부러지지 않고 활시위가 이어지는지. 부츠가 허벅지 길이인지
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for her costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. The back of her head and high ponytail and one long pointed ear are clearly visible; her face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): at full draw, the instant before releasing an arrow. Her torso is twisted and leaning into the shot. Her left arm is stretched straight out to the right side of the picture at shoulder height, gripping a tall recurved deep rose bow with gold rose carvings and thorned vines. The bow stands upright at the far right, beyond the wing tips. Her right elbow is pulled far back to the left, her hand beside her cheek holding the taut string and the nocked gold-tipped arrow, which points to the right. The bowstring forms one clean sharp V from both bow tips to her fingers. Legs in a wide airborne lunge, front knee bent, back leg stretched. Ponytail, sash and kaftan panels whip backward to the left.

Layout rules:
- Exactly four wings in total, two upper wings and two lower wings, all attached to her upper back between the shoulder blades. The upper wings rise steeply upward and the lower wings point down and back, leaving a clear open gap between them at shoulder height on both sides. Nothing else in the picture looks like another wing.
- The arms reach out through the gap between the upper and lower wings. A wing may cover part of an upper arm, but never a hand or a prop.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: large butterfly wings with sharply pointed tips, opaque rose pink inside, with a broad deep magenta border along the outer edges and tips and dark magenta veins, exactly like the attached image.

Character: tall, slender young adult female fairy archer, 7 heads tall. Long wavy rose pink hair in a high ponytail, wrapped with a small rose turban-style cap with a gold jewel and a pink feather. Fitted sleeveless deep rose silk kaftan bodice with a high collar and gold rose embroidery, gold-trimmed magenta sash with long flowing ends, long split kaftan panels reaching her calves with gold rose embroidery and scalloped hem, short magenta silk shorts. Brown leather bracers, gold-tooled quiver with rose-fletched arrows at her hip. Tall brown leather boots reaching her mid thighs with V-cut tops.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: deep rose, magenta, crimson pink, antique gold, brown leather. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 3. 카탈리나 뒷모습 (`catalina`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_catalina_v3.png`
- 확인할 점: 자세: 뱃머리에서 망원경으로 내다보는 자세. 날개 4장, 끝이 뾰족하고 기하학 무늬. 줄무늬 띠가 길게 늘어지는지, 투구 깃털
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for her costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. The back of her head and steel helmet and one long pointed ear are clearly visible; her face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): a lookout leaning eagerly over the bow of a ship. Her body tilts forward to the right, one knee raised high as if stepping onto a railing, the other leg trailing straight behind. Her right hand holds a brass spyglass up to her eye, the spyglass pointing to the upper right beyond her helmet. Her left arm is thrown back to the left for balance, a brass astrolabe swinging from its chain in her hand. Her very long striped scarf and helmet plume stream far to the left in strong wind.

Layout rules:
- Exactly four wings in total, two upper wings and two lower wings, all attached to her upper back between the shoulder blades. The upper wings rise steeply upward and the lower wings point down and back, leaving a clear open gap between them at shoulder height on both sides. Nothing else in the picture looks like another wing.
- The arms reach out through the gap between the upper and lower wings. A wing may cover part of an upper arm, but never a hand or a prop.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: long, narrow, straight-edged wings with sharply pointed tips, sky blue tinted, with bold geometric blue line patterns like leaded glass, exactly like the attached image. Dark blue outer edges.

Character: slim, agile young adult female fairy navigator, 6.5 heads tall. Polished steel morion helmet with a curved crest and a sky blue plume, short tousled sky blue hair at the nape. Small pleated ruff collar, cropped fitted sky blue doublet with slashed puffed sleeves showing navy lining, brown leather corset laced at the back, short navy puffed shorts with sky blue slashes. One very long scarf in sky blue and navy lengthwise stripes, tied at her neck, its two long ends flowing down on both sides of her legs below the wings. Sky blue thigh-high stockings, folded-top light brown leather boots.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: strong sky blue, navy, polished steel, brass, brown leather. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 4. 아이아스 뒷모습 (`aias`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_aias_v2.png`
- 확인할 점: 자세: 창을 머리 위로 치켜들고 방패를 앞세운 돌격 자세. 딱지날개 2장이 넓고 남색인지, 방패와 창이 온전한지, 긴 머리카락
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for his costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind him at mid height, his body facing away toward an opponent in the upper right. The back of his head and crested helmet and one long pointed ear are clearly visible; his face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): a hoplite charging in mid-air. His left arm thrusts a large round steel shield with a wide gold rim forward to the right side of the picture at chest height, the shield seen from its edge and inner side. His right arm is raised high above his head on the left side, elbow bent, gripping a long spear in an overhand grip; the spear runs almost horizontally above his helmet crest, its steel tip pointing to the right. Deep powerful lunge, front knee bent, back leg driving, leather skirt strips and long hair flying backward.

Layout rules:
- Exactly two hard beetle wing shells, one on the left and one on the right, with one soft grey membrane wing showing under each shell, all attached to his upper back between the shoulder blades. The two shells are very broad and opened outward and downward like a half-open cloak, their top edges at shoulder height, their tips at hip height, so the space above his shoulders is empty. Nothing else in the picture looks like another wing.
- The spear passes above the shells and the shield is beyond the right shell. A shell may cover part of an upper arm, but never a hand, the shield or the spear.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: large, broad, thick, glossy dark navy steel beetle shells with bright rim highlights and black edges, exactly like the attached image. Smoke grey membrane wings with dark veins underneath.

Character: very tall, broad-shouldered, muscular young adult male fairy warrior, 8 heads tall. Polished steel Corinthian helmet with a tall dark blue horsehair crest running front to back. Very long dark ash brown hair flowing down to the middle of his back between the shells. Polished steel muscled cuirass back plate with brass trim, layered skirt of dark blue leather strips, steel bracers, polished steel greaves, leather sandals.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: dark navy, polished steel, antique brass, dark leather brown. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 5. 에이린 뒷모습 (`eirin`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_eirin_v2.png`
- 확인할 점: 자세: 지팡이를 높이 들고 숲을 부르는 자세. 날개 4장이 진한 초록 잎 모양인지, 지팡이가 날개와 안 겹치는지, 겨우살이 열매
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for her costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. The back of her head and mistletoe crown and one long pointed ear are clearly visible; her face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): a druid priestess calling the forest. Her right arm is stretched out to the right side of the picture and raised above shoulder height, holding up a gnarled oak staff that leans outward to the right, its hooked top with green leaves and hanging mistletoe high at the upper right, beyond the wing tips. Her left hand is lifted to the left at shoulder height, palm up, a small round glass bottle of glowing green potion resting on it. Back gently arched, chin raised, both legs together and trailing softly with pointed feet, as if being lifted by the wind. Braid, veil and leaf-shaped skirt hem float upward around her.

Layout rules:
- Exactly four wings in total, two upper wings and two lower wings, all attached to her upper back between the shoulder blades. The upper wings rise steeply upward and the lower wings point down and back, leaving a clear open gap between them at shoulder height on both sides. Nothing else in the picture looks like another wing.
- The arms reach out through the gap between the upper and lower wings. A wing may cover part of an upper arm, but never a hand or a prop.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: large leaf-shaped wings with pointed tips, rich leaf green like fresh oak leaves, mostly opaque, with dark green edges and detailed dark leaf veins, exactly like the attached image.

Character: slender, poised young adult female fairy druid, 7 heads tall. Crown of mistletoe with pale green berries and oak leaves, short sage green veil at the back of her head, long thick leaf green hair in a single braid hanging down the center of her back. Fitted sleeveless deep forest green silk dress with gold Celtic knotwork borders, sage green chiffon draped from gold upper arm bands, mint green woven belt with a small golden sickle, brown leather herb satchel at her hip, knee-length skirt with a layered leaf-shaped hem, brown leather sandals laced up to the knees.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: deep forest green, leaf green, oak brown, antique gold. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 6. 셰헤라자드 뒷모습 (`scheherazade`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_scheherazade_v3.png`
- 확인할 점: 자세: 한 바퀴 도는 무희의 자세. 날개 4장이 뾰족하고 금색 무늬인지, 천이 날개처럼 보이지 않는지
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for her costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. The back of her head and jade green bob hair and one long pointed ear are clearly visible; her face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): the peak of a spinning dance. Her body forms a strong S-curve with one hip pushed out. Her right arm is stretched straight up above her head between the upper wings, wrist bent gracefully. Her left arm is extended to the left at shoulder height, fingers elegant. Each hand has tiny gold finger cymbals on the thumb and middle finger. She balances on the toes of one leg while the other leg is bent and kicked up behind her. One long jade green silk shawl spirals once around her hips and legs, below the wings, clearly reading as cloth. Gold coins and harem pants swing outward with the spin.

Layout rules:
- Exactly four wings in total, two upper wings and two lower wings, all attached to her upper back between the shoulder blades. The upper wings rise steeply upward and the lower wings point down and back, leaving a clear open gap between them at shoulder height on both sides. Nothing else in the picture looks like another wing.
- The arms reach out through the gap between the upper and lower wings. A wing may cover part of an upper arm, but never a hand or a prop.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: long, narrow wings with sharply pointed tips, jade green tinted, with bold angular antique gold geometric line patterns like leaded glass, exactly like the attached image. Dark jade outer edges.

Character: lively, slender young adult female fairy dancer, 6 heads tall. Short jade green bob hair, gold coin headband, short jade green silk veil at the back of her head. Short-sleeved jade green bolero jacket with gold embroidery over a crop top with small gold coins, bare lower back, jade green hip scarf with rows of gold coins and a gold tassel, flowing jade green chiffon harem pants gathered at the ankles, wide gold wrist cuffs, gold anklets, pointed gold slippers.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: deep jade green, emerald, antique gold. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 7. 알렉세이 뒷모습 (`aleksei`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_aleksei_v2.png`
- 확인할 점: 자세: 한 손은 뒷짐, 한 손은 지팡이를 겨눈 지휘관 자세. 날개마다 큰 눈꽃이 1개씩인지, 지팡이가 날개와 안 겹치는지
```
Create a new full body illustration of the character in the attached image, seen from behind. Use the attached image only as the reference for his costume, colors, wing design and line quality. Do not copy its front view.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind him at mid height, his body facing away toward an opponent in the upper right. The back of his head and tall fur hat and one long pointed ear are clearly visible; his face is turned away, at most a sliver of cheek shows.

Pose (most important, make it dynamic and unmistakable): a cold, commanding battle mage giving a single order. He stands perfectly upright in the air, back straight, legs together, one foot slightly behind the other. His right arm is stretched straight out to the right side of the picture at shoulder height, aiming a long ice crystal staff like a lance: he grips it near the middle, and its cluster of sharp ice crystals points to the upper right, beyond the wing tips. His left hand is folded calmly behind his lower back in an officer's posture, the dark glove clearly visible on the coat below the wings. The long coat skirts and sash flare dramatically to the left.

Layout rules:
- Exactly four wings in total, two upper wings and two lower wings, all attached to his upper back between the shoulder blades. The upper wings rise steeply upward and the lower wings point down and back, leaving a clear open gap between them at shoulder height on both sides. Nothing else in the picture looks like another wing.
- The right arm reaches out through the gap between the upper and lower wings. The lower wings do not cover the hand behind his back. A wing never covers a hand or the staff.
- Both hands and every prop are completely visible and drawn in one piece.

Wings: large wings with pointed tips, clear ice blue, each wing decorated with exactly one large silver snowflake in its center, with thin frost veins and dark steel blue outer edges, exactly like the attached image.

Character: cool, slender young adult male fairy mage, 7 heads tall. Tall cylindrical dark navy fur hat, messy frosty pale blue hair at the nape. Long fitted ice blue greatcoat with a wide dark navy fur collar, silver piping, silver snowflake and vine embroidery along the hem, dark navy fur-trimmed cuffs and hem, dark navy sash belt with hanging ends, coat skirts parted at the center back, dark navy trousers, tall polished black boots, dark navy gloves.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale or translucent part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: strong ice blue, steel blue, dark navy, silver. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 8. 다온 뒷모습 (`daon`) - 게임 적용 완료 (2026-12-29)
- 원본: `assets/_raw/battle_back_daon_v3.png`
- 확인할 점: 자세: 두 팔을 올려 큰 결정을 받드는 승천 자세. 날개 4장의 뿌리가 저고리 등판 가운데에 모여 보이는지, 날개가 어깨와 소매 위를 덮는지(날개가 몸에 가려지면 실패), 머리카락이 왼쪽 어깨 앞으로 넘어갔는지, 날개가 선명한 파란색인지, 소매가 지나치게 넓지 않은지, 치마 색이 진한지
```
Create a new full body illustration of the character in the attached image, seen from behind. The attached image shows her front; use it only as the reference for her costume, colors, wing pattern and line quality. Turn her around completely: we now look at her back.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and props, centered, isolated on a solid pure white background. Rear three-quarter back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. We see the back of her head, the back of her gold crown, one long pointed ear, and the back of her jacket. Her face is turned away, at most a sliver of cheek shows.

Her back: all of her very long straight lavender hair is swept forward over her left shoulder and falls down along the left side of her body, so the nape of her neck and the whole back of her jacket are open and clearly visible. In the middle of the jacket back, between the shoulder blades, four butterfly wings grow out of the fabric. The four wing roots meet there close together, fully visible, with no hair, ribbon or sleeve on top of them.

Drawing order, from nearest to the viewer to farthest: first the wings, then her back and jacket, then her shoulders and arms, then the crystal. The wings are the closest thing to the viewer. They start at the center of her back and spread outward, passing over the back of her shoulders and sleeves and partly hiding them. This overlap is correct and wanted.

Wings: two upper wings rise diagonally up and out to the left and right, two smaller lower wings with swallowtail tips point diagonally down and out, ending at hip height. Morpho butterfly pattern as in the attached image: electric blue and turquoise shifting to pink and violet, solid black-violet border, dark veins.

Pose: a celestial maiden raising the light of the sky. Both arms are lifted high above her head, softly curved like a ballet dancer, her hands framing one large glowing faceted rainbow prism crystal that floats above her crown, with a few small crystals circling it. The hands and the crystal are in the open gap between the two upper wings. Her back is gently arched, legs together, toes pointed straight down, as if rising into heaven. A long lavender silk ribbon hangs from her elbows and flows beside her skirt, below the wings, clearly reading as cloth.

Character: graceful, slender young adult female celestial maiden fairy, 7 heads tall. Ornate gold flower crown with gold hairpins on both sides. Korean hanbok seen from the back: short off-the-shoulder lavender blue jacket with a gold-patterned band along the top edge, medium-width rainbow-striped sleeves with gold-patterned cuffs, plain sash at the high waist, high-waisted skirt in clear rainbow hues over lavender, reaching her calves, violet embroidered flower shoes. The front bow and the tassel ornament are on the other side of her body and are not visible.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and every pale part, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: electric blue, lavender, deep violet, rainbow accents, antique gold. No pale, milky or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 9. 카스미 뒷모습 (`kasumi`) - 게임 적용 완료 (2026-12-30, 1회 생성)
- 이유: 등에 앞섶처럼 여미는 V자 깃과 사선 띠가 있다 (사용자 지적). `partners.md` 3.1 OUTFIT_BACK의 "X자 tasuki 끈" 문장이 원인으로 보여 뺐다. 정면에는 없는 요소다. 사용자 결정: 정면을 기준으로 뒷모습을 새로 그리고, 승인 뒤 날개를 지운 그림을 만든다.
- 첨부: `assets/_raw/attach/kasumi_2_front.png` 1장만. 저장: `assets/_raw/battle_back_kasumi_v3.png`
- 확인할 점: 등판이 막혀 있고 솔기 하나만 있는지, 묶은 머리가 날개와 겹치지 않는지, 날개가 4장이고 아랫날개에 긴 꼬리가 있는지, 닌자도와 쿠나이가 날개에 가려지지 않는지, 허리 뒤 큰 리본이 있는지
```
Create a new full body illustration of the character in the attached image, seen from behind. The attached image shows her front; use it only as the reference for her costume, colors, wing pattern and line quality. Turn her around completely: we now look at her back. Do not copy the front view or its pose.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips and weapons, centered, isolated on a solid pure white background. Rear back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. We see the back of her head and one long pointed ear. Her face is turned away, at most a sliver of cheek shows.

Her back: the back of her sleeveless top is one plain closed panel of dark violet cloth, high up to the neck, with a single thin vertical seam down the center and thin lavender piping only along the armholes. The overlapping kimono collar, the neckline opening and the chainmail are on the front of her body and are not visible. In the middle of this plain back, between the shoulder blades, four moth wings grow out of the fabric, their four roots close together and fully visible.

Hair: black hair with violet streaks tied in one long high ponytail with a violet hair tie. The ponytail is blown upward and arches in the open white gap above her head, between the two upper wings, its tip curling to the left above the left upper wing. The ponytail does not touch or cover any wing, and it does not hang down over her back.

Wings: exactly four wings, opaque, spread symmetrically and wide. Two large upper wings rise diagonally up and out to the left and right. Two smaller lower wings point diagonally down and out, each ending in one long narrow swallowtail tip with a rounded end. Same pattern as in the attached image: deep violet with darker violet scalloped bands, one dark round eyespot on each wing, black veins, a silver-dusted edge line. The wings are the closest thing to the viewer and pass over the back of her shoulders.

Pose: a shadow assassin gliding forward to strike. Both arms reach out sideways through the open gaps between the upper and lower wings, so her forearms, hands and weapons are clearly visible against the white background beyond the wings. Her left hand, on the left side of the picture, holds a short straight ninjato with a violet-wrapped grip and a square guard low and away from her body, the blade pointing down and outward. Her right hand, on the right side of the picture, holds one black kunai up at shoulder height, pointing toward the upper right. One knee is drawn up, the other leg extends straight down, hovering in mid-air.

Character: lean, agile young adult female fairy, 7 heads tall. Lavender cloth scarf wrapped around her neck, its knot at the left side. Bare shoulders, detached dark violet kimono sleeves tied with lavender ribbon bows at the upper arms, black arm guards with silver edged plates over black fingerless gloves. Wide black obi sash around her waist with one large black bow at the back, two long tattered black obi tails flowing down from the bow. Very short dark violet pleated skirt with a lavender hem band, black thigh-high stockings, knee-high black shin guards with silver edges, black split-toe tabi boots.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: deep violet, black, lavender, silver accents. No pale or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```

## 10. 주인공 뒷모습 (`hero`) - 만들지 않기로 함 (2026-12-30 사용자 결정: 디자인이 복잡해 새로 만들면 모자 등에서 오류가 잦다. 지금 그림을 그대로 쓴다)
- 이유: 등판은 정상이지만 정면과 다리 갑옷, 왼쪽 어깨 갑옷, 칼집 색, 붉은 뒷자락이 다르다. 날갯짓을 넣기 전에 한 번 새로 만들어 비교한다. 사용자는 지금 그림도 잘 나왔다고 본다 → 새 그림이 더 낫지 않으면 지금 그림(`fairy_battle_back.png`)을 그대로 쓴다.
- 첨부: `assets/_raw/attach/hero_2_front.png` 1장만. 저장: `assets/_raw/battle_back_hero_v4.png`
- 확인할 점: 날개 4장(잠자리형, 금색 격자)이 가려지지 않는지, 묶은 머리가 날개 위로 가지 않는지, 어깨 갑옷이 양쪽에 있는지, 허벅지·무릎 갑옷, 갈색 칼집, 한 장으로 이어진 뒷자락, 깃털 모자
```
Create a new full body illustration of the character in the attached image, seen from behind. The attached image shows her front; use it only as the reference for her costume, colors, wing design and line quality. Turn her around completely: we now look at her back. Do not copy the front view or its pose.

Vertical 3:4 portrait composition, entire figure inside the frame from head to feet with empty margin around the wing tips, the hat plumes and the sabre, centered, isolated on a solid pure white background. Rear back view, camera behind her at mid height, her body facing away toward an opponent in the upper right. We see the back of her hat, the back of her head and one long pointed ear. Her face is turned away, at most a sliver of cheek shows.

Her back: a royal blue cavalry officer jacket with a high collar, one plain closed back panel with a single vertical center seam and thin gold braid along the two curved side seams. The gold hussar braiding, the steel gorget and the corset laces are on the front of her body and are not visible. In the middle of the jacket back, between the shoulder blades, four wings grow out of the cloth, their four roots close together and fully visible.

Hair: platinum ash-blonde hair gathered into one narrow low ponytail that hangs straight down along the center line of her back, between the left and right wings. The hair does not touch or cover any wing.

Wings: exactly four long narrow dragonfly-like wings with pointed tips, spread symmetrically and wide. Two larger upper wings rise diagonally up and out to the left and right. Two smaller lower wings point diagonally down and out, ending at the height of her thighs. Pale ice-blue crystal membrane, clearly tinted blue and not white, with a geometric gold filigree lattice of veins and a dark blue outline. The wings are the closest thing to the viewer and pass over the back of her shoulders.

Pose: a proud duelist hovering in mid-air, calm and ready. Her right arm, on the right side of the picture, reaches out sideways through the gap between the upper and lower right wings, and her hand holds a long curved silver cavalry sabre with a golden D-guard upright, the blade rising beyond the right wings against the white background. Her left arm, on the left side of the picture, reaches out and slightly down through the gap between the upper and lower left wings, the gloved hand open and relaxed beyond the wings. Legs hang loosely, one knee slightly bent, toes pointing down.

Character: slender, graceful young adult female fairy, 7 heads tall. Black bicorne hat with gold trim and large curling red and white plumes that sweep up above the hat, between the two upper wings. Gold fringed epaulettes on both shoulders, and curved polished steel plates on both upper arms below them, the same on the left and the right. Steel gauntlets with gold engraving on both forearms. Brown leather corset band and brown leather belt around the waist. One single wide crimson red half-cape attached across the back of the belt, one unbroken piece of cloth, blown toward the lower left so that her right leg is visible from the thigh down. Full polished silver leg armor with gold trim, covering the thigh, the knee and the shin, and pointed steel shoes. A brown leather sabre scabbard with gold fittings hangs at her left hip, on the left side of the picture. A red cord with two hanging tassels hangs at her right hip.

Art style: thick, dark, clearly visible ink outlines around the entire silhouette including the wings and the white plumes, American comic inspired linework combined with rich European painterly gouache texture. Deep, rich, saturated colors: royal blue, crimson red, antique gold, polished silver, brown leather. No pale or washed-out areas. Light comes from directly above, with bright highlights on top surfaces and deep, clearly defined shadows underneath.

No text, no watermark, no border, no ground shadow, no background effects.
```
