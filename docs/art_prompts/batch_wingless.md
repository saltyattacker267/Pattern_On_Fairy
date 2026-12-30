# 날개를 뺀 뒷모습 (날갯짓용)

날개를 접으면 뒤에 가려졌던 팔, 머리카락, 옷이 드러난다. 그 자리를 채우기 위해 **지금 뒷모습에서 날개만 지운 그림**을 만든다.
게임에는 이 그림 전체를 쓰지 않는다. 날개가 있던 자리만 가져와 `wing_split.py`로 합친다 (나머지는 원래 그림 그대로라 화풍이 바뀌지 않는다).

- 첨부: `assets/_raw/wingless_attach_<아이디>.png` (`battle_back_<아이디>_right.png`를 흰 배경에 얹은 것. 투명 배경은 Gemini가 검게 볼 수 있다)
- 저장: `assets/_raw/wingless_<아이디>.png` (배경 제거 안 함, 저장소에 넣지 않음)
- 방식: 트랙 A (Gemini 웹), 1장씩. 한 명이 끝나면 묻지 않고 바로 다음 동료의 다운로드 대기를 시작한다 (2026-12-30 사용자 지시)
- 순서: 알렉세이, 셰헤라자드, 에이린, 비요른, 아이아스, 카스미, 다온, 주인공
- 확인할 것: 몸의 위치·크기·자세가 첨부 그림과 같은지, 날개가 남지 않았는지

## 공통 프롬프트

```
Edit the attached image. Remove all of the fairy wings completely and change nothing else. Redraw the parts of the body, clothing, hair and held items that were hidden behind the wings or seen through them, matching the existing line art, colors and shading. Keep the character at exactly the same position, scale, pose, angle and proportions within the frame, with the same image size and aspect ratio. Keep every other line and color unchanged. The character has no wings and a plain clean back. Solid white background.
```

## 동료별 덧붙이는 문장

| 아이디 | 덧붙이는 문장 | 상태 |
|---|---|---|
| roxana | `Show both arms fully, the long wavy ponytail flowing down on the left, the complete bow with its string, the full arrow shaft, and the arrows in the quiver.` | [x] 1차에 통과 (위치 차이 0~1px) |
| catalina | `Show both arms fully including the arm raising the brass spyglass, the whole steel helmet with its feather, and the puffed sleeves and corset.` | [x] 1차에 통과 |
| aleksei | `Show both arms fully including the hand behind the back and the arm holding the ice staff, and the whole long coat with its fur collar.` | [x] 1차에 통과 |
| eirin | `Show both arms fully, the long green braid, the white veil and sleeves, the potion bottle and the whole wooden staff.` | [x] 1차에 통과 |
| scheherazade | `Show both arms fully, the green veil over the hair, the bare lower back and the whole flowing green scarf.` | [x] 1차에 통과 |
| bjorn | `Show both arms fully, the whole war hammer resting on the shoulder with its handle, and the fur mantle.` | [x] 1차에 통과 |
| aias | `Remove both the dark blue beetle wing cases and the thin transparent wings under them. Show both arms fully, the long brown hair, the bronze back armor, the spear and the whole round shield.` | [x] 1차에 통과 |
| kasumi | `Show both bare shoulders, both arms and sleeves fully, the scarf, the closed plain back of the top with its center seam, the wide sash and large bow, and the whole pleated skirt. The sword blade on the left is complete and unbroken from the guard to the tip, also where the wing tail crossed it.` | [x] 새 뒷모습(2026-12-30)으로 1차에 통과 |
| daon | `Keep the long lavender hair exactly as it is, every strand in the same place, hanging over plain white where the wings were. Show both raised arms with their full rainbow-striped sleeves down to the shoulders, both hands, the floating crystals, the gold hair ornaments, the whole jacket back, the sash and the whole skirt. The two long lavender silk ribbons at the left and right stay, and each continues upward in one unbroken curve to her elbow.` | [x] 1차에 통과. 머리카락에 가려진 왼쪽 날개는 오른쪽을 뒤집어 씀 |
| hero | `Keep the hat with its red and white plumes and the ponytail exactly as they are, every strand in the same place, hanging over plain white where the wings were. Remove the wing sockets on the back too, so the blue coat back is smooth with its center seam. Show both golden epaulettes complete, the left arm with its blue sleeve and steel gauntlet down to the gloved hand, the right arm with its steel plates, the brown corset and belts, the red cape and the whole saber.` | [x] 1차에 통과. 머리카락에 가려진 왼쪽 윗날개 일부는 오른쪽 날개로 채움 |

- 첨부 그림(`wingless_attach_*.png`)은 모두 만들어 두었다 (작업한 PC에만 있음). `hero`는 주인공이다.
- 카밀라와 에이다는 필요 없다 (완료).
- 결과 그림은 저장소에 없으므로 `wing_split.py`를 다른 PC에서 다시 돌리려면 `assets/_raw/wingless_*.png`를 옮겨야 한다. 게임에 쓰는 `assets/characters/partners/wings/`는 저장소에 넣는다.
