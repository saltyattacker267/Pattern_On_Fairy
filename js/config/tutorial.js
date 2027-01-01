// 시작 컷씬과 튜토리얼 전투 데이터 (2026-12-29 사용자 시나리오, docs/story.md)
(function (POF) {
  'use strict';

  POF.Tutorial = {
    // 글 없이 그림만으로 전하는 이야기. group이 같은 그림은 같은 자리에서 겹쳐 바뀐다 (하늘만 달라지는 1~3번)
    cuts: [
      { img: 'assets/story/intro_1_palace.png', group: 0, sec: 3.6 },
      { img: 'assets/story/intro_2_comet.png', group: 0, sec: 3.2 },
      { img: 'assets/story/intro_3_dark.png', group: 0, sec: 4.2, impact: true }, // impact: 번쩍이고 흔들리며 바뀐다
      { img: 'assets/story/intro_4_queen.png', group: 1, sec: 4.6 },
      { img: 'assets/story/intro_5_depart.png', group: 2, sec: 4.6 }
    ],
    tapGuardMs: 350, // 연달아 눌려 두 장·두 단계가 한꺼번에 넘어가지 않게 하는 간격

    stageIndex: 0,
    party: ['roxana', 'eirin'],   // 편성과 상관없이 늘 같은 동료로 배운다. 시작 동료와 같다 (2026-12-30 사용자 결정)
    // 웨이브별 체력 (공격력 5, 장비 제외). 첫 몬스터는 1타와 록사나 스킬(10)로 쓰러지고, 나머지 5마리는 실전 2타씩 (도중에 게이지가 다시 차서 스킬을 써 볼 수 있다)
    waveHp: [15, 10, 10, 10, 10, 10],
    firstForm: [4, 5, 6],         // 따라 그리는 첫 몬스터의 자리 (가운데 가로줄). 나머지 몬스터는 무작위다 (2027-01-01 사용자 결정)
    skillSlot: 0,                 // 게이지를 채워 주는 동료
    loadWaitSec: 5,

    // 안내 순서. type:
    // - load: 그림을 불러오면 몬스터 등장 / wait: 전투만 잠시 흐른다 / next: 다음 몬스터가 나올 때까지
    // - tap: 전투를 멈추고 설명, 화면을 누르면 다음 / draw: 직접 그려서 맞히면 다음 / skill: 게이지를 눌러 스킬을 쓰면 다음
    // - fill: 동료 게이지를 채운다 / battle: 카운트다운 후 실전
    // 모든 안내 동안 밧줄은 타지 않는다
    // pcText·pcHint: 키보드·마우스로 할 때의 문구 (없으면 text·hint를 같이 쓴다). {digits}·{letters}: 그을 순서의 키
    tapHint: '화면을 누르면 다음으로',
    pcTapHint: 'Enter 또는 클릭하면 다음으로',
    skillKeys: ['1 / 0', '2 / .'], // 게이지 위에 띄우는 스킬 키 (왼쪽·오른쪽 동료, balance.js input.skillKeyMap)
    steps: [
      { type: 'load' },
      { type: 'wait', sec: 1.0 },
      { type: 'tap', target: 'pattern', text: '몬스터를 조우했습니다.\n몬스터는 각기 다른 패턴을 가지고 있습니다.' },
      { type: 'draw', target: 'draw', text: '해당 패턴과 동일한 패턴을 그리면\n몬스터를 공격할 수 있습니다.', hint: '손가락을 떼지 말고 한 번에 이어 보세요',
        pcHint: '키를 차례로 눌러 보세요: {digits}  또는  {letters}\n마우스로 그려도 됩니다' },
      { type: 'wait', sec: 1.3 },
      { type: 'tap', target: 'monsterHp', text: '몬스터를 공격해서 HP를 깎으면\n처치할 수 있습니다.' },
      { type: 'tap', target: 'rope', text: '타들어 가는 줄이 공격 타이머입니다.\n다 타기 전까지 처치하지 못하면\n몬스터의 공격을 받습니다.' },
      { type: 'tap', target: 'playerHp', text: '아군 HP가 모두 줄어들기 전까지\n스테이지를 클리어하세요.' },
      { type: 'tap', target: 'party', text: '동료와 함께 전투를 진행합니다.\n공격에 성공할 때마다 스킬 에너지가 찹니다.' },
      { type: 'fill', sec: 1.0 },
      { type: 'wait', sec: 1.4 },
      { type: 'skill', target: 'gauge', text: '에너지가 차면 터치해서\n동료 스킬을 사용할 수 있습니다.', hint: '빛나는 동료 칸을 눌러 보세요',
        pcText: '에너지가 차면 스킬 키를 눌러\n동료 스킬을 사용할 수 있습니다.', pcHint: '한 손: 숫자패드로 그리면 0 과 .(점),  글자 키로 그리면 1 과 2\n양 손: 주로 사용하는 키의 반대쪽 키가 편합니다' },
      { type: 'next', sec: 0.7, maxSec: 6 },
      { type: 'tap', target: 'pause', text: '이제 전투를 시작해 보겠습니다.\n추가 설명이 필요하다면 일시정지의 도움말을 통해\n확인할 수 있습니다.' },
      { type: 'battle' }
    ],
    // 메인 화면 안내 (2026-12-30 사용자 결정): 처음 로비에 들어왔을 때 버튼을 하나씩 밝힌다. target은 MenuUI 로비 버튼의 화면 이름
    // 순서: 동료를 얻고(소환) 키워서(캐릭터) 싸우고(일반 전투) 장비를 얻어(아티팩트) 기록에 도전한다(무한 전투)
    lobbySteps: [
      { type: 'tap', target: 'summon', text: 'Gem으로 새로운 동료와\n아티팩트를 소환합니다.' },
      { type: 'tap', target: 'codex', text: '동료의 스킬을 살펴보는 곳입니다.\n같은 동료를 또 얻으면 돌파해서\n더 강하게 만들 수 있습니다.' },
      { type: 'tap', target: 'stages', text: '스테이지를 골라 도전합니다.\n출전하기 전에 함께 싸울 동료 2명을\n편성할 수 있습니다.' },
      { type: 'tap', target: 'equip', text: '스테이지를 클리어하면 아티팩트를 얻습니다.\n장착하면 능력치가 올라갑니다.' },
      { type: 'tap', target: 'endless', text: '쓰러질 때까지 몬스터를 처치하며\n최고 기록에 도전합니다.' },
      { type: 'tap', target: 'quests', text: '매일, 매주 목표를 달성하면\n소환에 쓰는 Gem을 받습니다.' }
    ],
    handImage: 'assets/ui/touch_hand.png',
    keySec: 0.6,      // PC 안내에서 키 하나가 빛나는 시간
    handNodeSec: 0.45 // 손이 노드 하나를 지나는 시간
  };
})(window.POF = window.POF || {});
