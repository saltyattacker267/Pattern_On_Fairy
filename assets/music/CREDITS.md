# 배경 음악 출처

모두 CC0(퍼블릭 도메인)라 상업적 이용이 가능하다. 2026-12-30에 opengameart.org에서 받았고, 각 페이지에서 CC0 표시를 확인했다.

| 파일 | 쓰는 곳 | 원본 파일 | 만든 사람 | 페이지 (opengameart.org/content/) |
|---|---|---|---|---|
| `lobby.ogg` | 메인 화면과 메뉴, 결과 | 025_A_New_Town.mp3 | cynicmusic | a-new-town-rpg-theme |
| `battle.ogg` | 일반 전투 | The_Bards_Tale.mp3 | RandomMind | medieval-the-bards-tale |
| `boss.ogg` | 보스 | battle_8.mp3 | RandomMind | medieval-battle |

- 로비 곡은 작곡가가 "The Cynic Project / cynicmusic.com / pixelsphere.org" 표기를 부탁했다. 게임 설정 화면에 적었다 (`js/config/sound.js`의 `music.credits`).
- 다듬은 방법: 앞뒤의 무음을 자르고(전투 곡은 앞 2.19초부터 151.9초까지, 보스 곡은 70.6초까지, 로비 곡은 61.9초까지), 평균 음량을 세 곡 모두 -21dB(RMS)로 맞추고, 끝 1.2초를 부드럽게 줄였다.
