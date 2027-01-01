// 스테이지 전투 로직 (10웨이브: 일반 / 중갑·암살 / 강습 9마리 무작위 순서 + 보스)
// - 활성 몬스터는 한 번에 1마리. 처치 시 spawnDelaySec 후 다음 웨이브 등장.
// - 일반/중갑/암살/강습: 소형 몬스터 무리 대형(기획서 6.1). 순서 무관 판정, 피격 시 대형 재추첨 (Soft Pity 가중치, 기획서 4.3)
//   몬스터 데이터에 formation 키가 있으면 고정 forms 대신 FormationGen 무작위 대형을 쓴다 (formIndex = 프로필 sets 인덱스)
// - 보스: HP 구간에 따라 페이즈 궤적 전환, 피격 시 필드 그리드 내 다른 위치로 이동
//   보스 데이터 shift: true 이면 궤적을 3x3 안에서 평행이동한 후보(모양·순서 유지)도 함께 추첨하여, 필드에서 실제로 밟는
//   칸이 직전과 달라지도록 배치한다 (2026-12-12 사용자 결정, 와이번). 후보는 로드 시 미리 계산한다.
// - 드로잉 중 판정(기획서 4.1): 무리는 대형의 모든 노드, 보스는 궤적의 마지막 노드 도달 즉시 타격(On-Reach), 경로 이탈 즉시 Miss,
//   완성 전 릴리즈 Miss, 타격 후 홀딩 시 holdRepeatSec 주기 자동 재타격.
// - 타격 반응 지연(기획서 4.3): 정타 시 피해·공격 딜레이 보상은 즉시 적용하고, 모핑/보스 이동/페이즈 전환/처치는
//   섬광 돌진(strikeSec)이 끝난 뒤 적용한다. 그동안 판정 기준은 화면에 보이는 이전 궤적이다.
// - 스테이지 타이머는 경과 시간 기록만 한다 (제한 시간 규칙 미정).
// - 보스 등장 연출(introSec) / 페이즈 전환 연출(phaseShiftSec) 중에는 스테이지 타이머·공격 타이머·홀딩 타이머 정지 및
//   입력 잠금 (기획서 3.5 공정성 규칙). 페이즈 전환 중 유지한 홀딩은 연출 후 붉은 경고 상태로 이어진다.
// - 형태 변환 기믹(기획서 6.3): 보스는 페이즈별 everyHits 타격마다 예고(gimmickWarnSec) 후 궤적 노드 변환 + 밧줄 초기화.
//   강습 몬스터(기믹 예습)는 everyHits 타격마다 예고 없이 즉시 변환 대형(FormationGen xformMap)으로 이동한다
//   (무리는 대형 변화가 눈에 잘 보이므로, 2026-12-12 사용자 결정). 기믹 발동 타격에서는 대형 재추첨을 건너뛴다.
// - 측면 강습 기믹(sideAssault, 2스테이지): 보스는 화면 밖 이탈·반대쪽 진입 연출(입력 잠금, 타이머 정지) 후,
//   무리는 즉시 반대편으로 돌진한 뒤 "발톱 방어"를 시작한다. 보스는 진입 구간에 다시 나타나지 않고
//   도착 위치에 발톱 자국이 먼저 그어진다 (입력은 진입 종료 후, 2026-12-12 사용자 결정). 방어 중 목표 궤적은 진행 방향의 대각선 3노드
//   (오른쪽으로 이동 7-5-3 / 왼쪽으로 이동 9-5-1), 밧줄은 짧은 방어 시간으로 채운다.
//   한 번 그으면 막기 성공(적 체력 변화 없음, 밧줄 최대치 복귀), 밧줄이 다 타면 공격을 맞고 방어 종료. 방어는 홀딩 연타 없음.
//   변환 궤적은 로드 시 미리 계산하고, 페이즈 전환 시 원래 형태로 돌아간다. 판정 로직은 그대로 두고 목표 궤적만 바꾼다.
// - 90° 회전 기믹(rotate90, 3스테이지): 원래 형태에서 좌/우 90° 무작위, 회전 상태에서 다시 발동하면 원래 형태로 복귀 (180° 없음).
//   평행이동 배치 보스는 화면의 궤적을 3x3 중심 기준으로 돌리고, 이후 피격 이동은 회전된 궤적의 평행이동 후보에서 고른다.
//   강습 예습(늪 도약거미)은 발동마다 현재 대형을 좌/우 90° 무작위로 돌린 대형으로 즉시 이동한다.
// - 반전 연격(flipChain, 4스테이지): 보스는 예고 후 좌우 반전과 함께 연격 구간(chainHits 타격) 시작, 구간 중 타격마다 즉시 반전하고
//   구간이 끝나는 타격에서 원래 형태로 돌아온다. 강습 예습(쌍두 사냥개)은 발동 타격에서 반전한 뒤 이어지는 chainHits 타격도 반전.
//   연격 구간 타격은 기믹 타격 횟수에 세지 않으며, 페이즈 전환 시 구간이 끝난다 (2026-12-12 사용자 선택).
//   타격 횟수는 페이즈가 바뀌어도 보스전 전체로 누적한다 (페이즈를 넘기는 타격 포함, 2026-12-12 사용자 결정).
//   페이즈를 넘기는 타격에서 조건이 차면 페이즈 전환 연출이 끝난 직후 발동한다.
//   예고 중에는 몬스터 필드가 연출로 가려지므로 입력 잠금 + 밧줄·스테이지·홀딩 타이머 정지 (2026-12-12 사용자 결정).
// - 마도서 은폐(conceal, 5스테이지): 3x3의 가로줄 또는 세로줄 하나(예 7-4-1, 8-5-2)를 통째로 가린다 (2026-12-12 사용자 결정:
//   노드만 가리면 경로가 보이므로 쓰는 노드와 빈 노드를 함께 가려 경로를 예상하지 못하게 한다). 궤적 노드가 1개 이상 들어간 줄 중 무작위.
//   보스는 예고 중 가릴 줄을 보여준 뒤(필드는 가리지 않음, 입력 잠금) 가리고, concealHits 타격 동안 유지한다.
//   평행이동 배치로 궤적이 밀리면 가린 줄도 같이 밀린다. 은폐가 시작되면 유지 중인 홀딩은 붉은 경고(다시 그려야 함).
//   무리(보이드 버그 예습)는 발동 타격에서 즉시 가릴 줄을 정하고(렌더러가 미리보기 후 가림), 은폐 중에는 대형을 유지하며
//   은폐가 끝나는 타격에서 대형을 다시 추첨한다. 은폐 구간 타격은 기믹 타격 횟수에 세지 않는다.
// - 기믹 혼합(phaseTypes, 5스테이지 P3): 발동마다 후보 기믹 중 직전 기믹을 뺀 하나를 무작위로 고른다.
//   모양 변환 상태에서 다른 계열의 변환이 나오면 원래 형태로 되돌린 뒤 새 변환을 적용한다.
// - 콤보·동료 에너지(기획서 4.2): 타격(홀딩 연타 포함)마다 콤보 +1, 편성 동료 전원 에너지 획득. Miss 또는 keepSec 동안 타격이 없으면 콤보 0.
//   콤보 타이머는 전투 중(STATE_BATTLE)이면서 타격 연출·기믹 예고가 아닐 때만 흐른다. 발톱 방어 성공은 콤보 타이머만 갱신한다.
//   적 공격에 맞아도 콤보는 유지한다 (기획서 미정의). 에너지는 스테이지 시작 시 0.
// - 열정·피버(기획서 4.5): 몬스터에게 준 피해(참격·스킬)를 공격력으로 나눈 값 x passionPerAttack만큼 열정이 쌓이고, 최대치에 닿으면
//   스테이지당 1회 피버가 자동 발동한다 (타격 연출·기믹 예고·발톱 방어·스킬 컷인이 끝난 일반 전투 상태에서 시작).
//   피버 중에는 전투 전체(밧줄·스테이지·콤보·홀딩 타이머, 모핑, 보스 이동, 기믹)가 멈추고 일반 판정·스킬은 입력되지 않는다.
//   1부(introSec): 진입 연출, 입력 잠금. 2부(tapSec): feverTap마다 주인공·편성 동료가 번갈아 공격력 x boltAtkPct 피해 1발 (2026-12-12 사용자 결정).
//   피버 피해는 열정·에너지·콤보·기믹 횟수에 쌓이지 않는다. 무리를 처치하면 다음 웨이브가 대기 없이 바로 나오고,
//   다음이 보스면 피버를 끝낸다(보스 등장 연출). 보스를 처치하면 피버를 끝내고 처치 처리.
//   보스 페이즈 기준선을 넘는 피해는 그대로 들어가고, 페이즈 전환 연출은 피버가 끝난 뒤 재생한다 (2026-12-12 사용자 결정).
//   2부에서 healTaps회 이상 탭하면 피버 종료 시 체력을 공격력 x healPct 회복.
// 뷰 제어 없이 EventBus로만 상태를 전파한다.
(function (POF) {
  'use strict';

  var E = POF.Events;

  var STATE_IDLE = 0;
  var STATE_BATTLE = 1;
  var STATE_SPAWN = 2;   // 처치 후 다음 몬스터 등장 대기
  var STATE_CLEAR = 3;
  var STATE_DEAD = 4;
  var STATE_FINISH = 5;  // 처치 타격 연출 중 (strikeSec 후 처치 처리)
  var STATE_INTRO = 6;   // 보스 등장 연출 중 (기획서 3.5)
  var STATE_PHASE = 7;   // 보스 페이즈 전환 연출 중 (기획서 3.5)
  var STATE_ASSAULT = 8; // 보스 측면 강습 이탈·진입 연출 중 (타이머 정지, 이탈 중 입력 잠금. 진입 중에는 막을 궤적을 받는다)
  var STATE_RESULT = 9;  // 클리어/패배 연출이 끝나 결과 화면 대기 (전투 정지)

  var STATE_GROGGY = 10; // 보스 그로기 진입 연출 중 (구조물 흩어짐 -> 보스 등장). 끝나면 STATE_BATTLE + groggy

  // 그로기 보스가 차지하는 3x3 안의 2x2 노드 (왼쪽 위 / 오른쪽 위 / 왼쪽 아래 / 오른쪽 아래)
  var GROGGY_QUADS = [[7, 8, 4, 5], [8, 9, 5, 6], [4, 5, 1, 2], [5, 6, 2, 3]];

  // 발톱 방어 궤적 (진행 방향별 대각선)
  var GUARD_RIGHT = [7, 5, 3]; // 오른쪽으로 내리꽂는 발톱
  var GUARD_LEFT = [9, 5, 1];  // 왼쪽으로 내리꽂는 발톱

  // 궤적을 3x3 안에서 평행이동한 후보 목록 (원래 위치가 0번). 숫자패드 번호: 열 (n-1)%3, 아래에서부터 행 (n-1)/3
  function buildShifts(src) {
    var out = { nodes: [src], col: [0], row: [0] };
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        if (dc === 0 && dr === 0) continue;
        var dst = [];
        for (var i = 0; i < src.length; i++) {
          var c = (src[i] - 1) % 3 + dc;
          var r = ((src[i] - 1) / 3 | 0) - dr; // 화면 아래(+dr)는 숫자패드 행 감소
          if (c < 0 || c > 2 || r < 0 || r > 2) break;
          dst.push(r * 3 + c + 1);
        }
        if (dst.length !== src.length) continue;
        out.nodes.push(dst);
        out.col.push(dc);
        out.row.push(dr);
      }
    }
    return out;
  }

  // 후보 궤적 목록에서 cur를 tableA, tableB 순서로 변환한 궤적의 인덱스 (없으면 0, 기믹 발동 시에만 호출)
  // tableA: 기존 변환을 되돌리는 표 (없으면 null)
  function findXformed(list, cur, tableA, tableB) {
    for (var k = 0; k < list.length; k++) {
      var ok = list[k].length === cur.length;
      for (var i = 0; ok && i < cur.length; i++) {
        var n = tableA ? tableA[cur[i]] : cur[i];
        if (tableB) n = tableB[n];
        if (list[k][i] !== n) ok = false;
      }
      if (ok) return k;
    }
    return 0;
  }

  // 보스 기믹이 쓰는 모양 변환표 이름 목록 (gimmick.type + phaseTypes 후보, 중복 제거). 모양 변환이 없으면 null.
  function collectXformNames(gm) {
    var types = [gm.type];
    if (gm.phaseTypes) {
      for (var p = 0; p < gm.phaseTypes.length; p++) {
        if (gm.phaseTypes[p]) types = types.concat(gm.phaseTypes[p]);
      }
    }
    var names = [];
    for (var i = 0; i < types.length; i++) {
      var list = POF.FormationGen.GIMMICK_XFORMS[types[i]];
      if (!list) {
        // 모양 변환이 아닌 기믹 (측면 강습, 쌍두 공격, 은폐)
        if (types[i] !== 'sideAssault' && types[i] !== 'dualAssault' && types[i] !== 'conceal') throw new Error('StageCombat: 알 수 없는 보스 기믹 ' + types[i]);
        continue;
      }
      for (var k = 0; k < list.length; k++) {
        if (names.indexOf(list[k]) === -1) names.push(list[k]);
      }
    }
    return names.length > 0 ? names : null;
  }

  // 3x3 줄 번호(0~5)가 노드를 포함하는지. 0~2: 왼쪽부터 세로줄, 3~5: 위쪽부터 가로줄
  function lineHasNode(line, n) {
    if (line < 3) return (n - 1) % 3 === line;
    return 2 - (((n - 1) / 3) | 0) === line - 3;
  }

  // 웨이브 몬스터 종류
  var KIND_NORMAL = 0;
  var KIND_ELITE = 1;    // 중갑 또는 암살
  var KIND_ASSAULT = 2;
  var KIND_BOSS = 3;

  // judgeStroke 반환값
  var STROKE_PROGRESS = 0; // 드로잉 계속
  var STROKE_HIT = 1;      // 정타 발동, 홀딩 시작
  var STROKE_MISS = 2;     // 오입력 처리됨
  var STROKE_IGNORED = 3;  // 전투 중이 아니어서 판정 없음
  var STROKE_BLOCK = 4;    // 발톱 방어 성공 (타격 없음)

  function copyProps(src) {
    var out = {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
    return out;
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  // random: 0 이상 1 미만 난수 함수 (테스트 시 주입, 기본 Math.random)
  function StageCombat(balance, stages, bosses, bus, random) {
    this.cfg = balance.combat;
    this.equip = { maxHp: 0, attack: 0, crit: 0, energyEff: 0 }; // 장비 능력치 보너스 (setEquipStats)
    this.comboCfg = balance.combo;
    this.skillCfg = balance.skill;
    this.feverCfg = balance.fever;
    this.modeCfg = balance.modes.stage; // 게임 모드 규칙 (setMode로 변경)
    this.stageCfg = balance.stage;
    this.bossCfg = balance.boss;
    this.grades = balance.grades;
    this.stages = stages;
    this.bosses = bosses;
    this.bus = bus;
    this.random = random || Math.random;

    // 무작위 대형 프로필 (로드 시 1회 생성)
    // 기믹이 있는 몬스터는 '프로필키:기믹' 키로 대칭 대형을 뺀 별도 프로필을 쓴다
    this.formationProfiles = {};
    var fcfg = this.stageCfg.formations;
    for (var key in fcfg) {
      if (Object.prototype.hasOwnProperty.call(fcfg, key)) {
        this.formationProfiles[key] = POF.FormationGen.createProfile(fcfg[key]);
      }
    }
    var KINDS = ['normal', 'elite', 'assault'];
    for (var si = 0; si < stages.length; si++) {
      for (var ki = 0; ki < KINDS.length; ki++) {
        var md = stages[si][KINDS[ki]];
        if (!md.formation || !md.gimmick || !POF.FormationGen.GIMMICK_XFORMS[md.gimmick.type]) continue;
        var gkey = md.formation + ':' + md.gimmick.type;
        if (!this.formationProfiles[gkey]) {
          this.formationProfiles[gkey] = POF.FormationGen.createProfile(fcfg[md.formation], md.gimmick.type);
        }
      }
    }

    // 보스 기믹 변환 궤적 (로드 시 1회). [보스][페이즈][변환표] = 변환된 노드 배열 (기믹 없으면 [보스][페이즈] = null)
    // _bossXformNames[보스] = 기믹의 변환표 이름 목록 (좌우 반전 1개 / 90° 회전은 시계·반시계 2개, 모양 변환 없으면 null)
    //   기믹 혼합(phaseTypes) 보스는 후보 기믹들의 변환표를 모두 담는다 (예: 반전·시계·반시계)
    this._bossXform = [];
    this._bossXformNames = [];
    for (var b = 0; b < bosses.length; b++) {
      var gm = bosses[b].gimmick;
      var names = gm ? collectXformNames(gm) : null;
      this._bossXformNames.push(names);
      var arr = [];
      for (var p = 0; p < bosses[b].phases.length; p++) {
        if (!names) {
          arr.push(null);
          continue;
        }
        var src = bosses[b].phases[p].nodes;
        var perTable = [];
        for (var t = 0; t < names.length; t++) {
          var table = POF.FormationGen.XFORMS[names[t]];
          var dst = [];
          for (var q = 0; q < src.length; q++) dst.push(table[src[q]]);
          perTable.push(dst);
        }
        arr.push(perTable);
      }
      this._bossXform.push(arr);
    }

    // 보스 궤적 평행이동 후보 (로드 시 1회). [보스][페이즈] = { nodes: [후보 궤적...], col: [], row: [] } (shift 없으면 null)
    // 후보 0번은 원래 위치. col: 오른쪽 +, row: 아래쪽 +
    this._bossShift = [];
    for (b = 0; b < bosses.length; b++) {
      var sarr = [];
      for (p = 0; p < bosses[b].phases.length; p++) {
        sarr.push(bosses[b].shift ? buildShifts(bosses[b].phases[p].nodes) : null);
      }
      this._bossShift.push(sarr);
    }
    // 기믹 변환 궤적의 평행이동 후보. [보스][페이즈][변환표] (shift 또는 모양 변환 기믹이 없으면 [보스][페이즈] = null)
    // 변환은 3x3 중심 기준이므로 "원래 위치 + 평행이동"을 변환한 궤적도 이 후보 안에 들어 있다.
    this._bossShiftX = [];
    for (b = 0; b < bosses.length; b++) {
      var xarr = [];
      for (p = 0; p < bosses[b].phases.length; p++) {
        if (!bosses[b].shift || !this._bossXform[b][p]) {
          xarr.push(null);
          continue;
        }
        var xs = [];
        for (t = 0; t < this._bossXform[b][p].length; t++) xs.push(buildShifts(this._bossXform[b][p][t]));
        xarr.push(xs);
      }
      this._bossShiftX.push(xarr);
    }

    // 무한 전투 (기획서 6.6). 필드가 넓은 스테이지 사본과, 단계마다 체력·기준선을 다시 정하는 보스 사본 (로드 시 1회)
    this.endless = false;      // 무한 전투 진행 중 (startEndless)
    this.tier = 0;             // 강화 단계 (보스를 잡을 때마다 +1)
    this.kills = 0;            // 이번 전투 처치 수
    this.killsByGrade = {};    // 등급별 처치 수 (무한 전투 기록용)
    for (var gk in balance.grades) this.killsByGrade[gk] = 0;
    this.endlessCfg = balance.modes.endless;
    this._regionOrder = [];    // 지역 순서 (한 바퀴씩 섞는다)
    this._regionPos = 0;
    this.nextRegion = 0;       // 다음 지역 번호 (보스 등장 때 이미지를 미리 불러오려고 먼저 정해 둔다)
    for (b = 0; b < bosses.length; b++) this._regionOrder.push(b);
    this._endlessStages = [];
    this._endlessBosses = [];
    for (b = 0; b < bosses.length; b++) {
      var es2 = copyProps(stages[b]);
      es2.grid = this.endlessCfg.grid;
      this._endlessStages.push(es2);
      var eb = copyProps(bosses[b]);
      eb.phases = [];
      for (p = 0; p < bosses[b].phases.length; p++) eb.phases.push(copyProps(bosses[b].phases[p]));
      this._endlessBosses.push(eb);
    }

    var mix = this.stageCfg.waveMix;
    this._stageWaves = mix.normal + mix.elite + mix.assault + 1;
    this.waveCount = this._stageWaves;
    this.tutorial = null;    // 튜토리얼 전투 설정 (config/tutorial.js), 일반 전투는 null
    this.ropeHold = false;   // 튜토리얼 안내 중: 밧줄이 타지 않고 오입력 페널티도 없다
    this.waveKinds = new Int8Array(this.waveCount);

    this.stageIndex = 0;
    this.stage = null;
    this.boss = null;
    this.state = STATE_IDLE;
    this.resultTimer = 0;
    this.spawnTimer = 0;
    this.elapsed = 0;
    this.playerHp = 0;

    // 현재 활성 몬스터
    this.waveIndex = 0;
    this.kind = KIND_NORMAL;
    this.def = null;         // 몬스터 또는 보스 데이터
    this.grade = null;       // Balance.grades 항목
    this.hp = 0;
    this.maxHp = 0;
    this.formIndex = 0;
    this.formStreak = 0;     // 현재 폼 연속 유지 횟수
    this.profile = null;     // 무작위 대형 프로필 (고정 forms 몬스터와 보스는 null)
    this.gimmick = null;     // 현재 몬스터의 형태 변환 기믹 설정 (보스 gimmick / 강습 gimmick, 없으면 null)
    this.phaseIndex = 0;
    this.shiftIndex = 0;     // 보스 궤적 평행이동 후보 인덱스 (0: 원래 위치)
    this.posCol = 0;         // 필드 그리드 내 3x3 블록 좌상단 칸
    this.posRow = 0;
    this.swarmHits = 0;      // 현재 무리가 맞은 횟수 (위치 이동용, 이동할 때마다 0)
    this.ringMax = 0;
    this.ringTimer = 0;
    this.strikeTimer = 0;    // > 0: 타격 반응 대기 중
    this.strikeNode = 0;     // 타격 시작 노드 (홀딩 연타 시 재사용)
    this.directTimer = 0;    // 보스 등장 / 페이즈 전환 연출 경과 시간
    this.bossXformed = false; // 보스 형태 변환 기믹 적용 중 (좌우 반전 등)
    this.bossXformIndex = -1; // 적용 중인 변환표 인덱스 (_bossXformNames 기준, 90° 회전: 0 시계 / 1 반시계)
    this.chainLeft = 0;       // 반전 연격(flipChain) 구간의 남은 타격 수 (0: 구간 아님)
    this.gimmickCur = '';     // 마지막으로 발동한 기믹 종류 (기믹 혼합 보스는 발동마다 바뀜, '': 아직 없음)
    this.concealLeft = 0;     // 마도서 은폐 남은 타격 수 (0: 은폐 아님)
    this.concealLine = -1;    // 은폐할 줄 (0~2 세로줄 / 3~5 가로줄, 평행이동 0 기준, -1: 없음). 예고 시작 때 정한다
    this.gimmickHits = 0;     // 현재 페이즈에서 기믹 발동 후 누적 타격 수
    this.gimmickWarn = -1;    // 기믹 예고 경과 시간 (-1: 예고 없음)
    this.gimmickPending = false; // 페이즈 전환 연출(또는 겹친 측면 강습, 결빙·기절) 후 발동할 기믹
    this.assaultPending = false; // 페이즈 전환 연출(또는 결빙·기절) 후 시작할 측면 강습 (assaultEvery 보스)
    this.guarding = false;    // 발톱 방어 중
    this.guardNodes = null;   // 방어 궤적 (GUARD_RIGHT / GUARD_LEFT)
    this.groggy = false;      // 그로기 중 (약점 4노드를 순서 없이 이으면 끝난다)
    this.groggyQuad = 0;      // 그로기 보스가 차지한 사분면 (GROGGY_QUADS)
    this.dual = false;        // 쌍두 공격 방어 중이거나 진입 연출 중 (두 궤적을 모두 이어야 막는다)
    this.dualA = null;        // 아직 막지 못한 궤적 (사슬 / 뱀). 막으면 null
    this.dualB = null;
    this.assaultDir = 0;      // 측면 강습 진행 방향 (+1 오른쪽 / -1 왼쪽)
    this.assaultFromCol = 0;  // 측면 강습 시작 위치 칸
    this.assaultToCol = 0;    // 측면 강습 도착 위치 칸 (보스는 진입 완료 시 posCol에 반영)

    // 콤보 및 동료 에너지 (기획서 4.2)
    this.combo = 0;
    this.comboTimer = 0;      // 콤보 유지 남은 시간
    this.energy = [];         // 동료 슬롯별 에너지 (0 ~ energyCap[슬롯])
    this.energyCap = [];      // 동료 슬롯별 게이지 최대치 = 칸 수 x cellPoints (setPartyCells로 지정)
    for (var es = 0; es < this.comboCfg.partySlots; es++) {
      this.energy.push(0);
      this.energyCap.push(this.comboCfg.defaultCells * this.comboCfg.cellPoints);
    }

    // 동료 스킬 (기획서 4.4, 5장). 2026-12-12 사용자 결정: 쿨타임 없음, 게이지가 차면 발동 가능
    this.party = [];          // 동료 슬롯별 동료 데이터 (partners.js 항목, setPartner로 지정, 미편성 null)
    this.missShield = [];     // 동료 슬롯별 남은 오입력 무효화 횟수 (카스미 패시브, 스테이지마다 충전)
    this.surviveLeft = [];    // 동료 슬롯별 남은 생존 횟수 (아이아스 패시브)
    this.attackShield = [];   // 동료 슬롯별 남은 피격 방어 횟수 (에이린 패시브)
    for (es = 0; es < this.comboCfg.partySlots; es++) {
      this.party.push(null);
      this.missShield.push(0);
      this.surviveLeft.push(0);
      this.attackShield.push(0);
    }
    this.invulnTimer = 0;     // > 0: 무적 남은 시간 (아이아스 패시브)
    this.invulnSlot = -1;     // 무적을 건 동료 슬롯
    this.freezeTimer = 0;     // > 0: 적 결빙 남은 시간, 공격 타이머 정지 (알렉세이 액티브)
    this.freezeSlot = -1;
    this.stunTimer = 0;       // > 0: 적 기절 남은 시간, 공격 타이머 정지 (아이아스 액티브)
    this.stunSlot = -1;
    this.statusCount = 0;     // 지금 적에게 기절·결빙을 건 횟수 (보스 점감)
    this.vulnTimer = 0;       // > 0: 적이 받는 피해 증가 디버프 남은 시간 (록사나 액티브)
    this.vulnPct = 0;
    this.vulnCarry = 0;       // 정수로 떨어지지 않은 추가 피해. 모아 두었다가 1이 되면 더한다
    this.ropeMult = 1;        // 밧줄 시간 배수: 다음 타격까지 1/배수 속도로 탄다 (카탈리나 액티브)
    this.ropeSlot = -1;
    this.timeSlowTimer = 0;   // > 0: 시간 되감기 지속 중, 밧줄이 느리고 콤보가 끊기지 않음 (에이다 액티브)
    this.timeSlowMult = 1;
    this.timeSlowSlot = -1;
    this.regenTimer = [];     // 동료 슬롯별 자동 회복까지 쌓인 시간 (카밀라 패시브)
    for (es = 0; es < this.comboCfg.partySlots; es++) this.regenTimer.push(0);
    this.comboKept = false;   // 콤보 유지 패시브 발동 후 아직 다음 타격이 없음 (서브 컷인 반복 방지)
    this.skillCutin = 0;      // > 0: 액티브 스킬 컷인 중 (전투 전체 정지, 끝나면 효과 적용)
    this.skillSlot = -1;      // 컷인 중인 동료 슬롯
    this.missImmune = 0;      // > 0: 스킬 직후 오입력 페널티 무시 구간
    this.patternGrace = 0;    // > 0: 궤적이 바뀐 직후라 틀린 입력을 무시하는 구간
    this._gracePattern = null; // 마지막으로 확인한 그을 궤적 (참조 비교)
    this.slashBuffTimer = 0;  // > 0: 참격 추가 피해 버프 남은 시간 (비요른 액티브)
    this.slashBuffAdd = 0;    // 참격 추가 피해량
    this.defBuffTimer = 0;    // > 0: 받는 피해 감소 버프 남은 시간 (아이아스 액티브)
    this.defBuffPct = 0;
    this.critNext = false;    // 다음 참격 치명타 확정 (비요른 패시브)
    this.critSlot = -1;       // 치명타 확정을 건 동료 슬롯
    this.lastHitCrit = false; // 마지막 참격이 치명타였는지 (렌더러 표시용)
    this.lastSkillCrit = false; // 마지막 동료 스킬 피해가 치명타였는지 (렌더러 표시용)
    this.lastSkillFixed = false; // 마지막 동료 스킬 피해가 체력 비율 고정 피해였는지 (카스미, 렌더러 표시용)

    // 열정·피버 (기획서 4.5)
    this.passion = 0;          // 열정 (0 ~ feverCfg.passionMax)
    this.feverUsed = false;    // 피버 진행 중인지 (진입 연출 ~ 탭 난타, 끝나면 열정을 0부터 다시 쌓는다)
    this.feverPending = false; // 열정이 찼고 발동 가능한 상태를 기다리는 중
    this.feverPhase = 0;       // 0: 피버 아님 / 1: 진입 연출 (입력 잠금) / 2: 탭 난타 / 3: 종료 연출 (입력 잠금)
    this.feverTimer = 0;       // 현재 피버 단계 경과 시간
    this.feverTaps = 0;        // 2부 탭 횟수
    this.feverShooter = 0;     // 다음 탭에 쏠 사수 순번 (주인공 → 편성 동료 순으로 번갈아)

    // 홀딩 연타 상태
    this.holding = false;
    this.holdTimer = 0;
    this.heldPattern = null; // 타격 시점의 목표 궤적 (참조 비교로 패턴 변경 감지)
  }

  StageCombat.STATE_IDLE = STATE_IDLE;
  StageCombat.STATE_BATTLE = STATE_BATTLE;
  StageCombat.STATE_SPAWN = STATE_SPAWN;
  StageCombat.STATE_CLEAR = STATE_CLEAR;
  StageCombat.STATE_DEAD = STATE_DEAD;
  StageCombat.STATE_FINISH = STATE_FINISH;
  StageCombat.STATE_INTRO = STATE_INTRO;
  StageCombat.STATE_PHASE = STATE_PHASE;
  StageCombat.STATE_ASSAULT = STATE_ASSAULT;
  StageCombat.STATE_RESULT = STATE_RESULT;
  StageCombat.STATE_GROGGY = STATE_GROGGY;
  StageCombat.KIND_NORMAL = KIND_NORMAL;
  StageCombat.KIND_ELITE = KIND_ELITE;
  StageCombat.KIND_ASSAULT = KIND_ASSAULT;
  StageCombat.KIND_BOSS = KIND_BOSS;
  StageCombat.STROKE_PROGRESS = STROKE_PROGRESS;
  StageCombat.STROKE_HIT = STROKE_HIT;
  StageCombat.STROKE_MISS = STROKE_MISS;
  StageCombat.STROKE_IGNORED = STROKE_IGNORED;
  StageCombat.STROKE_BLOCK = STROKE_BLOCK;

  // 편성 동료 지정 (partners.js 항목). 게이지 최대치 = 칸 수(gaugeCells) x cellPoints, 칸 수가 많을수록 완충이 느리다.
  // 편성 슬롯 설정 (def가 null이면 빈 슬롯: 에너지 충전·스킬 발동 없음). 다음 startStage부터 적용
  StageCombat.prototype.setPartner = function (slot, def) {
    this.party[slot] = def || null;
    this.energyCap[slot] = def ? def.gaugeCells * this.comboCfg.cellPoints : 0;
  };

  // 주인공 장비 능력치 보너스 (전투 시작 전에 적용. s: { maxHp, attack, crit, energyEff }, 기획서 2.1)
  StageCombat.prototype.setEquipStats = function (s) {
    this.equip.maxHp = s.maxHp;
    this.equip.attack = s.attack;
    this.equip.crit = s.crit;
    this.equip.energyEff = s.energyEff;
  };

  // 플레이어 최대 HP = 기본값 + 장비
  // 공격력: 기본 + 장비. 피해를 주는 동료 스킬도 이 값의 비율로 계산한다
  StageCombat.prototype.playerAttack = function () {
    return this.cfg.baseAttack + this.equip.attack;
  };

  StageCombat.prototype.playerMaxHp = function () {
    return round2(this.cfg.playerMaxHp + this.equip.maxHp);
  };

  StageCombat.prototype.startStage = function (index) {
    this.endless = false;
    this._setTutorial(null);
    this.stageIndex = index;
    this.stage = this.stages[index];
    this.boss = this.bosses[index];
    this._begin();
  };

  // 튜토리얼 전투 시작: 일반 몬스터만 cfg.waveHp의 체력으로 나오고 보스 없이 끝난다 (2026-12-29 사용자 시나리오)
  // fromWave: 몇 번째 몬스터부터 시작할지 (실전에서 쓰러졌을 때 안내를 건너뛰고 다시 시작)
  StageCombat.prototype.startTutorial = function (cfg, fromWave) {
    this.endless = false;
    this._setTutorial(cfg);
    this.stageIndex = cfg.stageIndex;
    this.stage = this.stages[cfg.stageIndex];
    this.boss = this.bosses[cfg.stageIndex];
    this._begin(fromWave);
  };

  StageCombat.prototype._setTutorial = function (cfg) {
    this.tutorial = cfg;
    this.ropeHold = false;
    this.waveCount = cfg ? cfg.waveHp.length : this._stageWaves;
  };

  // 무한 전투 시작 (기획서 6.6). 첫 지역부터 무작위이고 쓰러질 때까지 이어진다.
  // 강함은 지역이 아니라 몇 번째로 나왔는지(단계)만 따른다 (2026-12-27 사용자 결정)
  // first: 첫 지역을 미리 정해 두었으면 그 번호 (없으면 무작위)
  StageCombat.prototype.startEndless = function (first) {
    this.endless = true;
    this._setTutorial(null);
    this.tier = 0;
    this._shuffleRegions(-1);
    if (first >= 0) {
      this._regionOrder[this._regionOrder.indexOf(first)] = this._regionOrder[0];
      this._regionOrder[0] = first;
    }
    this._setRegion(this._regionOrder[0]);
    this._begin();
  };

  // 무한 전투 지역 지정: 배경·보스를 정하고, 현재 단계에 맞춰 보스 체력과 페이즈 기준선을 다시 계산한다
  StageCombat.prototype._setRegion = function (index) {
    this.stageIndex = index;
    this.stage = this._endlessStages[index];
    this.boss = this._endlessBosses[index];
    var src = this.bosses[index];
    this.boss.maxHp = this._endlessHp('boss');
    for (var i = 0; i < src.phases.length; i++) {
      this.boss.phases[i].hpAbove = Math.round(this.boss.maxHp * src.phases[i].hpAbove / src.maxHp);
    }
    this._regionPos++;
    if (this._regionPos >= this._regionOrder.length) this._shuffleRegions(index);
    this.nextRegion = this._regionOrder[this._regionPos];
  };

  // 지역 순서를 새로 섞는다. 직전 지역(last)이 바로 다시 나오지 않게 한다
  StageCombat.prototype._shuffleRegions = function (last) {
    var a = this._regionOrder;
    for (var i = a.length - 1; i > 0; i--) {
      var j = (this.random() * (i + 1)) | 0;
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    if (a[0] === last) {
      a[0] = a[a.length - 1];
      a[a.length - 1] = last;
    }
    this._regionPos = 0;
  };

  StageCombat.prototype._endlessHp = function (grade) {
    var h = this.endlessCfg.hp[grade];
    return Math.round(h.base + h.perTier * this._tierGrowth());
  };

  // 무한 전투 강화량: 단계가 오를수록 증가폭이 커진다
  StageCombat.prototype._tierGrowth = function () {
    return this.tier + this.endlessCfg.tierAccel * this.tier * this.tier;
  };

  // 현재 몬스터의 밧줄 시간. 무한 전투는 단계마다 짧아진다
  StageCombat.prototype._ropeSec = function () {
    if (!this.endless) return this.grade.ringSec + this._ropeBonus();
    return this.grade.ringSec * Math.max(this.endlessCfg.ropeMinRatio, 1 - this.endlessCfg.ropeCutPerTier * this.tier) + this._ropeBonus();
  };

  // 편성 동료 패시브가 늘려 주는 밧줄 시간 (알렉세이)
  StageCombat.prototype._ropeBonus = function () {
    var add = 0;
    for (var i = 0; i < this.party.length; i++) {
      var pd = this.party[i];
      if (pd && pd.passive.type === 'ropeAdd') add += pd.passive.addSec;
    }
    return add;
  };

  // 적 공격 1회 피해 (기획서 6.5, 무한 전투는 단계에 따라 오른다)
  StageCombat.prototype.attackDamage = function () {
    if (!this.endless) return this.stage.attackDamage;
    return Math.floor(this.endlessCfg.attackBase + this.endlessCfg.attackPerTier * this._tierGrowth());
  };

  // 전투 시작 공통 처리 (스테이지 / 무한 전투 / 튜토리얼). fromWave: 시작 웨이브 (튜토리얼만, 기본 0)
  StageCombat.prototype._begin = function (fromWave) {
    var index = this.stageIndex;
    this.kills = 0;
    for (var g in this.killsByGrade) this.killsByGrade[g] = 0;
    this.playerHp = this.playerMaxHp();
    this.elapsed = 0;
    this.resultTimer = 0;
    this._buildWaves();
    this._resetCombo();
    for (var i = 0; i < this.energy.length; i++) this.energy[i] = 0;
    this._resetSkills();
    this._resetFever();

    this.bus.emit(E.STAGE_STARTED, index);
    this.bus.emit(E.PLAYER_HP, this.playerHp, this.playerMaxHp());
    for (i = 0; i < this.energy.length; i++) this.bus.emit(E.ENERGY, i, this.energy[i]);
    this._spawn(fromWave || 0);
  };

  // 다음 몬스터 등장. 무한 전투에서 보스를 잡은 뒤에는 단계를 올리고 다음 지역의 첫 몬스터로 넘어간다
  StageCombat.prototype._spawnNext = function () {
    if (this.endless && this.kind === KIND_BOSS) {
      this.tier++;
      this._setRegion(this.nextRegion);
      this._chargeOnce(); // 전투당 1회인 패시브는 보스를 잡을 때마다 다시 채운다 (2026-12-27 사용자 제안)
      this._buildWaves();
      this._spawn(0);
      return;
    }
    this._spawn(this.waveIndex + 1);
  };

  // 1 ~ 9 웨이브: 등급 비율대로 채운 뒤 무작위 섞기, 마지막은 보스
  // 첫 openingNormal 웨이브는 일반 몬스터로 고정하고 그 뒤만 섞는다 (시작부터 강습 등장 방지)
  StageCombat.prototype._buildWaves = function () {
    var mix = this.stageCfg.waveMix;
    var kinds = this.waveKinds;
    var n = 0;
    var i;
    if (this.tutorial) {
      for (i = 0; i < this.waveCount; i++) kinds[i] = KIND_NORMAL;
      return;
    }
    for (i = 0; i < mix.normal; i++) kinds[n++] = KIND_NORMAL;
    for (i = 0; i < mix.elite; i++) kinds[n++] = KIND_ELITE;
    for (i = 0; i < mix.assault; i++) kinds[n++] = KIND_ASSAULT;
    var opening = this.stageCfg.openingNormal;
    if (opening > mix.normal) opening = mix.normal;
    for (i = n - 1; i > opening; i--) {
      var j = opening + ((this.random() * (i - opening + 1)) | 0);
      var t = kinds[i];
      kinds[i] = kinds[j];
      kinds[j] = t;
    }
    kinds[n] = KIND_BOSS;
  };

  StageCombat.prototype._spawn = function (waveIndex) {
    this.waveIndex = waveIndex;
    this.kind = this.waveKinds[waveIndex];
    this.cancelHold();
    this.strikeTimer = 0;
    this.freezeTimer = 0; // 결빙·기절·받는 피해 증가는 걸린 적에게만 남는다
    this.stunTimer = 0;
    this.statusCount = 0;
    this.vulnTimer = 0;
    // 무한 전투는 모든 스테이지의 몬스터가 섞여 나온다
    var src = this.endless && this.kind !== KIND_BOSS ? this.stages[(this.random() * this.stages.length) | 0] : this.stage;

    if (this.kind === KIND_BOSS) {
      this.def = this.boss;
      this.grade = this.grades.boss;
    } else if (this.kind === KIND_ELITE) {
      this.def = src.elite;
      this.grade = this.grades[this.def.grade];
    } else if (this.kind === KIND_ASSAULT) {
      this.def = src.assault;
      this.grade = this.grades[this.def.grade];
    } else {
      this.def = src.normal;
      this.grade = this.grades[this.def.grade];
    }

    this.maxHp = this.endless && this.kind !== KIND_BOSS ? this._endlessHp(this.def.grade) : this.def.maxHp;
    if (this.tutorial) this.maxHp = this.tutorial.waveHp[waveIndex];
    this.hp = this.maxHp;
    this.ringMax = this._ropeSec();
    var lateSlot = this.kind === KIND_ELITE || this.kind === KIND_BOSS ? this._passiveSlot('lateStart') : -1;
    if (lateSlot >= 0) this.ringMax += this.party[lateSlot].passive.lateSec; // 첫 공격이 나가면 원래 길이로 돌아온다
    this.ringTimer = this.ringMax;
    this.formStreak = 0;
    this.swarmHits = 0;
    this._resetGimmick();
    this.gimmick = this.def.gimmick || null;
    this.profile = null;
    if (this.kind !== KIND_BOSS && this.def.formation) {
      var xformGimmick = this.gimmick && POF.FormationGen.GIMMICK_XFORMS[this.gimmick.type];
      this.profile = this.formationProfiles[xformGimmick ? this.def.formation + ':' + this.gimmick.type : this.def.formation];
    }
    if (this.kind === KIND_BOSS) {
      this.formIndex = 0;
      this.phaseIndex = this._calcPhase();
    } else if (this.profile) {
      this.formIndex = POF.FormationGen.pick(this.profile, this.random, -1);
      if (this.tutorial && waveIndex === 0) this._fixForm(this.tutorial.firstForm);
      this.phaseIndex = 0;
    } else {
      this.formIndex = (this.random() * this.def.forms.length) | 0;
      this.phaseIndex = 0;
    }
    this.shiftIndex = 0;
    if (this._shifts()) this._placeBossShift(false);
    else this._placeRandom(-1);
    this.directTimer = 0;
    this.state = this.kind === KIND_BOSS ? STATE_INTRO : STATE_BATTLE;

    if (this.endless && this.kind === KIND_BOSS) this.bus.emit(E.REGION_NEXT, this.nextRegion);
    this.bus.emit(E.MONSTER_SPAWNED, waveIndex, this.kind);
    if (lateSlot >= 0) this.bus.emit(E.PARTNER_PASSIVE, lateSlot);
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
  };

  // 튜토리얼 첫 몬스터: 대형 목록에서 nodes와 같은 자리를 고른다 (없으면 추첨한 대형 그대로)
  StageCombat.prototype._fixForm = function (nodes) {
    var sets = this.profile.sets;
    for (var i = 0; i < sets.length; i++) {
      var same = sets[i].length === nodes.length;
      for (var j = 0; same && j < nodes.length; j++) same = sets[i].indexOf(nodes[j]) >= 0;
      if (same) {
        this.formIndex = i;
        return;
      }
    }
  };

  // 필드 그리드 내 배치 가능 위치 수 = (열 - 2) x (행 - 2)
  StageCombat.prototype.positionCount = function () {
    var g = this.stage.grid;
    return (g.cols - 2) * (g.rows - 2);
  };

  // 무작위 위치 배치. exclude: 제외할 위치 인덱스 (-1이면 제외 없음)
  StageCombat.prototype._placeRandom = function (exclude) {
    var count = this.positionCount();
    var cols = this.stage.grid.cols - 2;
    var idx;
    if (count <= 1) {
      idx = 0;
    } else if (exclude < 0) {
      idx = (this.random() * count) | 0;
    } else {
      idx = (this.random() * (count - 1)) | 0;
      if (idx >= exclude) idx++;
    }
    this.posCol = idx % cols;
    this.posRow = (idx / cols) | 0;
  };

  // 현재 보스 페이즈의 평행이동 후보 (없으면 null). 형태 변환 기믹 적용 중이면 변환된 궤적의 후보
  StageCombat.prototype._shifts = function () {
    if (this.kind !== KIND_BOSS || this.groggy) return null;
    if (this.bossXformed) {
      var xs = this._bossShiftX[this.stageIndex][this.phaseIndex];
      return xs ? xs[this.bossXformIndex] : null;
    }
    return this._bossShift[this.stageIndex][this.phaseIndex];
  };

  // 현재 배치(프레임 위치 + 평행이동 후보)가 필드에서 차지하는 칸 비트마스크 (필드 최대 6x4 = 24칸)
  StageCombat.prototype._fieldMask = function (pos, shift) {
    var sh = this._shifts();
    var cols = this.stage.grid.cols;
    var pc = pos % (cols - 2);
    var pr = (pos / (cols - 2)) | 0;
    var nodes = sh.nodes[shift];
    var mask = 0;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i] - 1;
      mask |= 1 << ((pr + 2 - ((n / 3) | 0)) * cols + pc + (n % 3));
    }
    return mask;
  };

  // 프레임 위치와 평행이동 후보를 함께 무작위 추첨. different: 필드에서 밟는 칸이 직전 배치와 달라야 함
  StageCombat.prototype._placeBossShift = function (different) {
    var sh = this._shifts();
    var posCount = this.positionCount();
    var shiftCount = sh.nodes.length;
    var cur = this.posRow * (this.stage.grid.cols - 2) + this.posCol;
    var curMask = different ? this._fieldMask(cur, this.shiftIndex) : -1;
    var valid = 0;
    var pos, s;
    for (pos = 0; pos < posCount; pos++) {
      for (s = 0; s < shiftCount; s++) {
        if (this._fieldMask(pos, s) !== curMask) valid++;
      }
    }
    if (valid === 0) return;
    var k = (this.random() * valid) | 0;
    for (pos = 0; pos < posCount; pos++) {
      for (s = 0; s < shiftCount; s++) {
        if (this._fieldMask(pos, s) === curMask) continue;
        if (k === 0) {
          this.posCol = pos % (this.stage.grid.cols - 2);
          this.posRow = (pos / (this.stage.grid.cols - 2)) | 0;
          this.shiftIndex = s;
          return;
        }
        k--;
      }
    }
  };

  // 보스 궤적 평행이동 오프셋 (렌더러가 보스 그림을 같은 만큼 밀어 그릴 때 사용, 노드 간격 단위)
  StageCombat.prototype.bossShiftCol = function () {
    var sh = this._shifts();
    return sh ? sh.col[this.shiftIndex] : 0;
  };
  StageCombat.prototype.bossShiftRow = function () {
    var sh = this._shifts();
    return sh ? sh.row[this.shiftIndex] : 0;
  };

  StageCombat.prototype._calcPhase = function () {
    var phases = this.boss.phases;
    for (var i = 0; i < phases.length; i++) {
      if (this.hp > phases[i].hpAbove) return i;
    }
    return phases.length - 1;
  };

  // 패턴 구간·그로기 피해가 멈추는 HP. 그로기 중에는 아직 닿지 않은 다음 기준선 (마지막 그로기는 0).
  // 피버 탭은 기준선에서 멈추지 않는다. 건너뛴 기준선만큼 그로기가 연속으로 나오거나 바로 처치된다 (2026-12-27 사용자 결정)
  StageCombat.prototype._hpFloor = function () {
    if (this.kind !== KIND_BOSS || this.feverPhase === 2) return 0;
    var phases = this.boss.phases;
    if (!this.groggy) return phases[this.phaseIndex].hpAbove;
    for (var i = this.phaseIndex + 1; i < phases.length; i++) {
      if (phases[i].hpAbove < this.hp) return phases[i].hpAbove;
    }
    return 0;
  };

  // 적이 받는 피해 증가 디버프(록사나)를 더한 피해. 피해는 정수라서 남는 소수는 모아 두었다가 더한다
  StageCombat.prototype._amplify = function (dmg) {
    if (this.vulnTimer <= 0) return dmg;
    this.vulnCarry = round2(this.vulnCarry + dmg * this.vulnPct);
    var add = Math.floor(this.vulnCarry);
    this.vulnCarry = round2(this.vulnCarry - add);
    return dmg + add;
  };

  // 피해 적용. 보스는 기준선 아래로 내려가지 않는다 (그로기가 꼭 2번 나온다, 기획서 4.6)
  StageCombat.prototype._hurt = function (dmg) {
    var floor = this._hpFloor();
    if (floor > this.hp) floor = this.hp;
    this.hp = round2(this.hp - dmg);
    if (this.hp < floor) this.hp = floor;
  };

  // HP가 현재 페이즈 기준선에 닿아 그로기로 넘어갈 차례인지
  StageCombat.prototype._groggyDue = function () {
    return this.kind === KIND_BOSS && !this.groggy && this.phaseIndex < this.boss.phases.length - 1 &&
      this.hp <= this.boss.phases[this.phaseIndex].hpAbove;
  };

  StageCombat.prototype.isBoss = function () {
    return this.kind === KIND_BOSS;
  };

  // 닫힌 궤적(시작점 복귀)은 보스에만 쓴다 (기획서 4.1). 무리 대형에서는 복귀를 무시한다.
  StageCombat.prototype.allowsClose = function () {
    return this.kind === KIND_BOSS && !this.groggy;
  };

  // 목표 궤적: 발톱 방어 중이면 방어 궤적, 아니면 적 본래 궤적(basePattern)
  StageCombat.prototype.currentPattern = function () {
    if (this.guarding) return this.guardNodes;
    return this.basePattern();
  };

  // 보스 강습 진입 중: 막을 궤적이 화면에 보이는 구간 (이탈이 끝난 뒤 방어가 시작될 때까지)
  StageCombat.prototype.isAssaultVisible = function () {
    return this.state === STATE_ASSAULT && this.directTimer >= this.assaultExitSec();
  };

  // 지금 그어야 하는 궤적. 강습 진입 중에는 방어가 시작되기 전이라도 막을 궤적이다.
  StageCombat.prototype.strokePattern = function () {
    return this.isAssaultVisible() ? this.guardNodes : this.currentPattern();
  };

  // 궤적이 바뀐 직후의 유예를 갱신한다. 입력을 받지 않는 동안에는 줄지 않아, 잠금이 풀린 뒤부터 센다.
  StageCombat.prototype._updateGrace = function (dt) {
    var cur = this.strokePattern();
    var open = this.isAssaultVisible() || (this.state === STATE_BATTLE && !this.isWarnLocked());
    if (cur !== this._gracePattern || !open) {
      this._gracePattern = cur;
      this.patternGrace = this.cfg.patternGraceSec;
    } else if (this.patternGrace > 0) {
      this.patternGrace -= dt;
    }
  };

  // 적 본래 궤적 (보스 페이즈 궤적·기믹 변환 반영 / 무리 대형). 방어와 무관하게 화면의 몬스터 배치에 쓴다.
  StageCombat.prototype.basePattern = function () {
    if (!this.def) return null;
    if (this.groggy) return GROGGY_QUADS[this.groggyQuad];
    if (this.kind === KIND_BOSS) {
      var sh = this._shifts();
      if (sh) return sh.nodes[this.shiftIndex];
      if (this.bossXformed) return this._bossXform[this.stageIndex][this.phaseIndex][this.bossXformIndex];
      return this.def.phases[this.phaseIndex].nodes;
    }
    if (this.profile) return this.profile.sets[this.formIndex];
    return this.def.forms[this.formIndex].nodes;
  };

  StageCombat.prototype.currentPatternName = function () {
    if (!this.def) return '';
    if (this.guarding) return this.dual ? '쌍두 공격' : '발톱 방어';
    if (this.groggy) return '그로기';
    if (this.kind === KIND_BOSS) return this.def.phases[this.phaseIndex].name;
    if (this.profile) return this.profile.labels[this.profile.setShape[this.formIndex]];
    return this.def.forms[this.formIndex].name;
  };

  StageCombat.prototype._resetGimmick = function () {
    this.bossXformed = false;
    this.bossXformIndex = -1;
    this.chainLeft = 0;
    this.gimmickCur = '';
    this.concealLeft = 0;
    this.concealLine = -1;
    this.gimmickHits = 0;
    this.gimmickWarn = -1;
    this.gimmickPending = false;
    this.assaultPending = false;
    this.guarding = false;
    this.guardNodes = null;
    this._clearDual();
    this.groggy = false;
  };

  StageCombat.prototype._clearDual = function () {
    this.dual = false;
    this.dualA = null;
    this.dualB = null;
  };

  // 쌍두 공격 (진입 연출부터 방어가 끝날 때까지)
  StageCombat.prototype.isDual = function () {
    return this.dual;
  };

  StageCombat.prototype.isGuarding = function () {
    return this.guarding;
  };

  // 그로기 중 (보스가 새 위치에 나타나기 시작한 때부터 끝날 때까지)
  StageCombat.prototype.isGroggy = function () {
    return this.groggy;
  };

  // 그로기 보스 중심의 3x3 프레임 중심 기준 위치 (칸 단위)
  StageCombat.prototype.groggyOffsetCol = function () {
    return this.groggyQuad % 2 === 0 ? -0.5 : 0.5;
  };
  StageCombat.prototype.groggyOffsetRow = function () {
    return this.groggyQuad < 2 ? -0.5 : 0.5;
  };

  // 기믹 발동 예고 경과 시간 (초). 예고 중이 아니면 -1.
  StageCombat.prototype.gimmickWarnTime = function () {
    return this.gimmickWarn;
  };

  // 보스 측면 강습의 이탈·진입 시간 (초)
  StageCombat.prototype.assaultExitSec = function () {
    return this.boss.assaultExitSec || this.bossCfg.sideAssault.exitSec;
  };
  StageCombat.prototype.assaultEnterSec = function () {
    return this.boss.assaultEnterSec || this.bossCfg.sideAssault.enterSec;
  };

  // 이번 몬스터의 기믹 예고 시간 (초)
  StageCombat.prototype.gimmickWarnSec = function () {
    return this.kind === KIND_BOSS && this.boss.warnSec ? this.boss.warnSec : this.bossCfg.gimmickWarnSec;
  };

  // 예고 때문에 입력과 타이머가 멈춰 있는지. openWarn 보스(오버로드)는 예고 중에도 전투가 이어진다
  StageCombat.prototype.isWarnLocked = function () {
    return this.gimmickWarn >= 0 && !(this.kind === KIND_BOSS && this.boss.openWarn);
  };

  // 현재 몬스터 기믹 종류 (없으면 ''). 기믹 혼합 보스는 마지막으로 발동한 기믹 (발동 전에는 기본 type)
  StageCombat.prototype.gimmickType = function () {
    if (!this.gimmick) return '';
    return this.gimmickCur || this.gimmick.type;
  };

  // 적용 중인 보스 모양 변환표 이름 ('flipH' / 'rotCW' / 'rotCCW', 원래 형태면 '')
  StageCombat.prototype.bossXformName = function () {
    return this.bossXformed ? this._bossXformNames[this.stageIndex][this.bossXformIndex] : '';
  };

  // 화면에 표시할 은폐 줄 (0~2 세로줄 / 3~5 가로줄, 없으면 -1). 평행이동 배치만큼 밀린 위치.
  // 은폐 중이거나 은폐 예고 중일 때만 값이 있다 (isConcealed로 구분)
  StageCombat.prototype.concealDisplayLine = function () {
    if (this.concealLine < 0) return -1;
    if (this.kind !== KIND_BOSS) return this.concealLine;
    if (this.concealLine < 3) return this.concealLine + this.bossShiftCol();
    return this.concealLine + this.bossShiftRow();
  };

  StageCombat.prototype.isConcealed = function () {
    return this.concealLeft > 0;
  };

  // 보스 등장 / 페이즈 전환 / 그로기 진입 연출 경과 시간 (초). 연출 중이 아니면 -1.
  StageCombat.prototype.directionTime = function () {
    return this.state === STATE_INTRO || this.state === STATE_PHASE || this.state === STATE_ASSAULT ||
      this.state === STATE_GROGGY ? this.directTimer : -1;
  };

  StageCombat.prototype.ringRatio = function () {
    return this.ringMax > 0 ? this.ringTimer / this.ringMax : 0;
  };

  StageCombat.prototype.update = function (dt) {
    this._advance(dt);
    this._updateGrace(dt);
  };

  StageCombat.prototype._advance = function (dt) {
    // 피버: 전투 전체 정지, 피버 타이머만 흐른다 (기획서 4.5).
    // 보스 등장·처치·지역 이동 연출 중에는 반대로 피버 시간이 멈추고 연출이 흐른다 (2026-12-27 사용자 결정)
    if (this.feverPhase > 0 && !this.isFeverPaused()) {
      this._updateFever(dt);
      return;
    }
    // 액티브 스킬 컷인: 전투 전체 정지 (기획서 4.4), 컷인이 끝나면 스킬 효과 적용. 남은 dt는 버린다.
    if (this.skillCutin > 0) {
      this.skillCutin -= dt;
      if (this.skillCutin <= 0) {
        this.skillCutin = 0;
        this._applySkill();
      }
      return;
    }
    // 열정이 찬 피버는 일반 전투 상태가 정리되면 시작한다
    if (this.feverPending && this._canStartFever()) {
      this._startFever();
      return;
    }
    if (this.state === STATE_BATTLE) {
      // 타격 연출이 이 프레임 시작 시점에 진행 중이었는지 (연출이 끝나는 프레임도 콤보 타이머를 깎지 않는다)
      var comboPaused = this.strikeTimer > 0 || this.isWarnLocked();
      // 기믹 예고 중에는 스테이지·밧줄 공격 타이머 정지
      if (!this.isWarnLocked()) {
        this.elapsed += dt;
        if (!this.ropeHold && !this.isRopeStopped()) this.ringTimer -= dt / this.ropeSlow();
        this._tickSkills(dt);
      }
      if (this.ringTimer <= 0 && this.groggy) {
        // 그로기 밧줄이 다 타면 적 공격 없이 다음 페이즈로 (약점을 막 맞혔으면 타격 연출이 끝날 때 넘어간다)
        this.ringTimer = 0;
        if (this.strikeTimer <= 0) this._endGroggy(false);
      } else if (this.ringTimer <= 0) {
        this.ringMax = this._ropeSec();
        this.ringTimer = this.ringMax;
        var atk = this.attackDamage();
        if (this.defBuffTimer > 0) atk = Math.max(1, Math.round(atk * (1 - this.defBuffPct)));
        if (!this._blockAttack()) {
          this.bus.emit(E.MONSTER_ATTACK, atk);
          this._damagePlayer(atk);
        }
        // 발톱 방어 실패: 공격을 맞고 본래 궤적으로 복귀
        if (this.guarding && this.state === STATE_BATTLE) this._endGuard();
      }
      // 결빙·기절 동안 미뤄 둔 기믹은 풀리면 발동한다 (타격 연출 중이면 그 타격의 반응에서)
      if ((this.assaultPending || this.gimmickPending) && this.state === STATE_BATTLE && !this.groggy && !this.guarding &&
          this.strikeTimer <= 0 && !this.isRopeStopped()) this._firePending();
      // 기믹 예고는 타격 반응보다 먼저 진행한다 (반응에서 시작된 예고는 다음 프레임부터 흐름)
      // 방어 중이나 결빙·기절 중에는 예고를 멈췄다가 끝나면 이어 간다
      if (this.gimmickWarn >= 0 && this.state === STATE_BATTLE && !this.guarding && !this.isRopeStopped()) {
        this.gimmickWarn += dt;
        if (this.gimmickWarn >= this.gimmickWarnSec()) this._applyGimmick();
      }
      if (this.strikeTimer > 0 && this.state === STATE_BATTLE) {
        this.strikeTimer -= dt;
        if (this.strikeTimer <= 0) this._react();
      }
      if (this.holding && this.state === STATE_BATTLE && !this.isWarnLocked()) this._updateHold(dt);
      // 콤보 타이머: 타격 연출(strikeTimer)·기믹 예고 중에는 정지 (기획서 4.2 유예)
      if (this.combo > 0 && this.timeSlowTimer <= 0 && this.state === STATE_BATTLE && !comboPaused && !this.isWarnLocked() && this.strikeTimer <= 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this._breakCombo();
      }
    } else if (this.state === STATE_INTRO) {
      // 연출 종료 시 남은 dt는 버린다 (전투 첫 프레임부터 공격 타이머 시작)
      this.directTimer += this.endless && this.tier > 0 ? dt * this.endlessCfg.introRate : dt;
      if (this.directTimer >= this.bossCfg.introSec) this.state = STATE_BATTLE;
    } else if (this.state === STATE_PHASE) {
      this.directTimer += dt;
      if (this.directTimer >= this.bossCfg.phaseShiftSec) {
        this.state = STATE_BATTLE;
        if (this._groggyDue()) {
          this._startGroggy(); // 피버로 기준선을 여러 개 넘겼으면 그로기가 이어진다
        } else if (this.assaultPending) {
          this.assaultPending = false;
          this._startSideAssault(false); // 함께 걸린 기믹은 방어가 끝난 뒤
        } else if (this.gimmickPending) {
          this.gimmickPending = false;
          this._fireGimmick();
        }
      }
    } else if (this.state === STATE_ASSAULT) {
      this.directTimer += dt;
      if (this.directTimer >= this.assaultExitSec() + this.assaultEnterSec()) this._landAssault();
    } else if (this.state === STATE_GROGGY) {
      var gc = this.bossCfg.groggy;
      this.directTimer += dt;
      if (!this.groggy && this.directTimer >= gc.scatterSec) this._placeGroggy();
      if (this.directTimer >= gc.scatterSec + gc.appearSec) this.state = STATE_BATTLE;
    } else if (this.state === STATE_FINISH) {
      this.elapsed += dt;
      this._tickSkills(dt);
      this.strikeTimer -= dt;
      if (this.strikeTimer <= 0) this._finishKill();
    } else if (this.state === STATE_SPAWN) {
      this.elapsed += dt;
      this._tickSkills(dt);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) this._spawnNext();
    } else if (this.state === STATE_CLEAR || this.state === STATE_DEAD) {
      // 클리어/패배 연출 후 결과 화면으로 (다음 스테이지·재시작은 결과 화면에서 고른다, 2026-12-13)
      var cleared = this.state === STATE_CLEAR;
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) {
        this.state = STATE_RESULT;
        if (this.endless) this.bus.emit(E.ENDLESS_RESULT, this.kills, this.elapsed);
        else this.bus.emit(E.STAGE_RESULT, this.stageIndex, cleared, this.elapsed);
      }
    }
  };

  // 드로잉 중 궤적이 바뀔 때마다 호출 (nodes: 궤적 버퍼, len: 유효 길이)
  // noMiss: true면 틀린 입력을 Miss 없이 버린다 (키보드 오입력 직후)
  StageCombat.prototype.judgeStroke = function (nodes, len, noMiss) {
    if (this.skillCutin > 0 || this.feverPhase > 0) return STROKE_IGNORED;
    if (this.isAssaultVisible()) return this._judgeAssault(nodes, len);
    if (this.state !== STATE_BATTLE || this.isWarnLocked()) return STROKE_IGNORED;
    this._updateGrace(0); // 이번 프레임에 바뀐 궤적도 유예에 넣는다

    if (this.guarding && this.dual) return this._judgeDual(nodes, len, noMiss);
    // 그로기는 정타 한 번으로 끝난다 (타격 연출 중 추가 입력 무시)
    if (this.groggy && this.strikeTimer > 0) return STROKE_IGNORED;

    var M = POF.PatternMatcher;
    // 보스: 궤적 순서 판정(정/역방향), 무리 대형·그로기 약점: 순서 무관 판정
    var r = this.kind === KIND_BOSS && !this.groggy
      ? M.progress(nodes, len, this.currentPattern())
      : M.progressSet(nodes, len, this.currentPattern());
    if (r === M.PROGRESS) return STROKE_PROGRESS;
    if (r === M.DEVIATE) {
      if (noMiss || this.patternGrace > 0) return STROKE_IGNORED;
      this._miss();
      return STROKE_MISS;
    }

    // 발톱 방어 성공: 타격·홀딩 없음, 적 체력 변화 없음
    if (this.guarding) {
      this._blockGuard();
      return STROKE_BLOCK;
    }

    // 직전 타격으로 이미 기준선에 닿았으면 그로기로 넘어간다
    if (this._groggyDue()) {
      this._react();
      return STROKE_IGNORED;
    }

    // On-Reach: 마지막 노드 도달 즉시 타격 후 홀딩 대기
    this.strikeNode = nodes[0];
    this.heldPattern = this.currentPattern();
    this._applyHit();
    if (this.feverPhase > 0) return STROKE_IGNORED; // 이 입력에서 피버가 시작됐다
    if (this.groggy) return STROKE_BLOCK; // 홀딩 연타 없음: 그리던 궤적을 바로 지운다
    if (this.state === STATE_BATTLE) {
      this.holding = true;
      this.holdTimer = 0;
    }
    return STROKE_HIT;
  };

  // 목표 궤적 완성 전 릴리즈 (len: 릴리즈 시점 궤적 길이). 노드를 하나라도 거쳤으면 Miss.
  StageCombat.prototype.releaseStroke = function (len) {
    if (this.state !== STATE_BATTLE || this.isWarnLocked() || this.skillCutin > 0 || this.feverPhase > 0) return;
    this._updateGrace(0);
    if (this.patternGrace > 0) return;
    if (len > 0) this._miss();
  };

  // 홀딩 취소 (릴리즈, 노드 이탈, 처치 등). 페널티 없음.
  StageCombat.prototype.cancelHold = function () {
    this.holding = false;
    this.holdTimer = 0;
    this.heldPattern = null;
  };

  StageCombat.prototype.isHolding = function () {
    return this.holding;
  };

  StageCombat.prototype.holdRatio = function () {
    return this.holding ? this.holdTimer / this.cfg.holdRepeatSec : 0;
  };

  // 홀딩 중 적의 목표 궤적 모양이 바뀌었으면 true (붉은 경고 상태)
  StageCombat.prototype.holdWarning = function () {
    return this.holding && this.currentPattern() !== this.heldPattern;
  };

  StageCombat.prototype._updateHold = function (dt) {
    this.holdTimer += dt;
    if (this.holdTimer < this.cfg.holdRepeatSec) return;

    if (this.holdWarning()) {
      // 경고 상태에서 완충까지 유지하면 오입력
      this.cancelHold();
      this._miss();
      return;
    }
    this.holdTimer -= this.cfg.holdRepeatSec;
    this._applyHit();
  };

  StageCombat.prototype._applyHit = function () {
    // 이전 타격 반응이 남아 있으면 먼저 처리 (매우 빠른 연속 입력)
    if (this.strikeTimer > 0) this._react();
    // 타격 연출이 끝나기 전에 계속 공격하면 피버가 시작할 틈이 없으므로 여기서도 확인한다 (2026-12-29)
    if (this.feverPending && this._canStartFever()) {
      this._startFever();
      return;
    }

    var dmg = this._amplify(this.groggy ? this._groggyDamage() : this._slashDamage());
    this._hurt(dmg);
    this.bus.emit(E.PATTERN_HIT, dmg, this.strikeNode);
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    this.strikeTimer = this.cfg.strikeSec;
    this.ropeMult = 1; // 밧줄 늦추기는 다음 타격까지 (카탈리나)
    this._addCombo();
    this._addPassion(dmg);

    if (this.hp <= 0) {
      // 처치: 타격 연출 동안 입력·적 공격 정지, 연출 후 처치 처리
      this.cancelHold();
      this.state = STATE_FINISH;
      return;
    }
    if (this.groggy) return;

    this._pushRope();
  };

  // 공격 딜레이 보상: 잔여 시간 가산, 등급 최대치 상한
  StageCombat.prototype._pushRope = function () {
    this.ringTimer += this.cfg.staggerAddSec;
    if (this.ringTimer > this.ringMax) this.ringTimer = this.ringMax;
  };

  StageCombat.prototype._countKill = function () {
    this.kills++;
    this.killsByGrade[this.kind === KIND_BOSS ? 'boss' : this.def.grade]++;
    var story = this.feverEnabled() ? -1 : this._passiveSlot('story');
    if (story >= 0) this._giveEnergy(story, this.party[story].passive.killPct);
  };

  StageCombat.prototype._finishKill = function () {
    this.strikeTimer = 0;
    this._countKill();
    this.bus.emit(E.MONSTER_KILLED, this.waveIndex);
    if (this.kind === KIND_BOSS && this.endless) {
      this.state = STATE_SPAWN;
      this.spawnTimer = this.endlessCfg.bossRestSec;
      this.bus.emit(E.REGION_CHANGED, this.nextRegion);
    } else if (this.kind === KIND_BOSS || (this.tutorial && this.waveIndex === this.waveCount - 1)) {
      this.state = STATE_CLEAR;
      this.resultTimer = this.cfg.resultDelaySec;
      this.bus.emit(E.STAGE_CLEARED, this.stageIndex, this.elapsed);
    } else {
      this.state = STATE_SPAWN;
      this.spawnTimer = this.stageCfg.spawnDelaySec;
    }
  };

  // 타격 연출 종료 후 생존한 적의 반응: 보스 그로기 진입·위치 이동 / 그로기 종료 / 무리 대형 재추첨
  StageCombat.prototype._react = function () {
    this.strikeTimer = 0;
    this.bus.emit(E.MONSTER_REACT);
    if (this.groggy) {
      this._endGroggy(true);
      return;
    }
    if (this.kind === KIND_BOSS) {
      if (this._groggyDue()) {
        this._startGroggy();
        return;
      }
      if (this.gimmick && this.gimmick.assaultEvery) {
        this._trackHit();
      } else if (this.chainLeft > 0) {
        this._chainHit();
      } else if (this.concealLeft > 0) {
        this._concealHit();
      } else {
        this._countGimmickHit();
      }
      // 피격 시마다 다른 위치로 이동 (배치 가능 위치가 1곳이면 고정). 측면 강습 중에는 강습 이동이 대신한다.
      if (this.state !== STATE_ASSAULT) {
        if (this._shifts()) this._placeBossShift(true);
        else this._placeRandom(this.posRow * (this.stage.grid.cols - 2) + this.posCol);
      }
    } else if (this.chainLeft > 0) {
      this._chainHit();
    } else if (this.concealLeft > 0) {
      // 은폐 중에는 대형 유지, 은폐가 끝나는 타격에서 다시 추첨
      if (this._concealHit()) this._rollForm();
    } else if (!this._countGimmickHit()) {
      // 기믹이 발동한 타격에서는 대형 재추첨을 건너뛴다 (반전만 보여주기)
      this._rollForm();
    }
    if (this.kind === KIND_NORMAL || this.kind === KIND_ELITE) this._countSwarmMove();
  };

  // 측면 강습과 다른 기믹을 따로 세는 보스 (assaultEvery)의 타격. 겹치면 강습을 막은 뒤 기믹이 이어진다.
  StageCombat.prototype._trackHit = function () {
    if (this.chainLeft > 0) this._chainHit();
    else if (this.concealLeft > 0) this._concealHit();
    this._addTrackHit();
    if (!this.isRopeStopped()) this._firePending(); // 결빙·기절 중이면 풀릴 때까지 미룬다 (2027-01-01 사용자 결정)
  };

  // 대기 중인 기믹을 발동한다. 측면 강습이 먼저이고, 함께 걸린 기믹은 방어가 끝난 뒤 이어진다.
  StageCombat.prototype._firePending = function () {
    if (this.assaultPending) {
      this.assaultPending = false;
      this._startSideAssault(false);
    } else if (this.gimmickPending) {
      this.gimmickPending = false;
      this._fireGimmick();
    }
  };

  // 누적 타격을 세어 이번에 발동할 것을 표시한다. 새 기믹이 오면 남은 은폐·연격 구간은 끝낸다.
  StageCombat.prototype._addTrackHit = function () {
    var gm = this.gimmick;
    this.gimmickHits++;
    // 이미 미뤄 둔 것이 있으면 그대로 둔다 (여러 번 쌓이지 않는다)
    this.assaultPending = this.assaultPending || this.gimmickHits % gm.assaultEvery === 0;
    this.gimmickPending = this.gimmickPending || (this.gimmickWarn < 0 && this.gimmickHits % gm.everyHits[this.phaseIndex] === 0);
    if (this.gimmickPending) {
      this.chainLeft = 0;
      this.concealLeft = 0;
      this.concealLine = -1;
    }
  };

  // 무리 위치 이동: swarmMoveEveryHits번 맞을 때마다 다른 자리로 옮긴다 (보스전 전 시선 추적 연습).
  // 입력 위치·밧줄·홀딩은 그대로다. 배치 가능 위치가 1곳이면(1스테이지) 제자리.
  StageCombat.prototype._countSwarmMove = function () {
    var every = this.stageCfg.swarmMoveEveryHits;
    if (every <= 0) return;
    this.swarmHits++;
    if (this.swarmHits < every) return;
    this.swarmHits = 0;
    this._placeRandom(this.posRow * (this.stage.grid.cols - 2) + this.posCol);
  };

  // 반전 연격 구간의 타격 (flipChain): 타격마다 좌우 반전, 기믹 타격 횟수는 세지 않는다.
  // 보스: 구간이 끝나는 타격에서 원래 형태로 돌아온다. 무리: 남은 횟수만큼 반전 대형으로 즉시 이동한다.
  StageCombat.prototype._chainHit = function () {
    this.chainLeft--;
    if (this.kind === KIND_BOSS) {
      if (this.chainLeft > 0 || this.bossXformed) this._toggleBossXform('flipChain');
      this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
      return;
    }
    this._swarmXform();
  };

  // 은폐 구간의 타격: 기믹 타격 횟수는 세지 않는다. 은폐가 끝나면 true.
  StageCombat.prototype._concealHit = function () {
    this.concealLeft--;
    if (this.concealLeft > 0) return false;
    this.concealLine = -1;
    return true;
  };

  // 은폐할 줄 추첨: 현재 궤적(대형) 노드가 1개 이상 들어간 줄 중 무작위. 보스는 평행이동 0 기준으로 저장한다.
  StageCombat.prototype._pickConcealLine = function () {
    var pattern = this.basePattern();
    var count = 0;
    var line, i;
    for (line = 0; line < 6; line++) {
      for (i = 0; i < pattern.length; i++) {
        if (lineHasNode(line, pattern[i])) {
          count++;
          break;
        }
      }
    }
    var k = (this.random() * count) | 0;
    for (line = 0; line < 6; line++) {
      for (i = 0; i < pattern.length; i++) {
        if (lineHasNode(line, pattern[i])) break;
      }
      if (i === pattern.length) continue;
      if (k === 0) break;
      k--;
    }
    if (this.kind === KIND_BOSS) line -= line < 3 ? this.bossShiftCol() : this.bossShiftRow();
    this.concealLine = line;
  };

  // 은폐 시작: concealHits 타격 동안 유지. 유지 중인 홀딩은 붉은 경고로 바꿔 다시 그리게 한다.
  StageCombat.prototype._startConceal = function (previewSec) {
    this.concealLeft = this.gimmick.concealHits;
    if (this.holding) this.heldPattern = null;
    this.bus.emit(E.CONCEAL_START, previewSec);
  };

  // 이번 발동의 기믹 종류: 현재 페이즈 후보(phaseTypes)가 있으면 직전 기믹을 뺀 후보 중 무작위, 없으면 기본 type
  StageCombat.prototype._pickGimmickType = function () {
    var gm = this.gimmick;
    var list = this.kind === KIND_BOSS && gm.phaseTypes ? gm.phaseTypes[this.phaseIndex] : null;
    if (!list) return gm.type;
    if (list.length === 1) return list[0];
    var last = this.gimmickCur;
    var n = list.indexOf(last) === -1 ? list.length : list.length - 1;
    var k = (this.random() * n) | 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i] === last) continue;
      if (k === 0) return list[i];
      k--;
    }
    return list[0];
  };

  // 무리: 변환된 대형으로 즉시 이동 (밧줄 유지, 일반 대형 변화와 같은 규칙). 변환표가 여럿이면(90° 회전) 무작위
  StageCombat.prototype._swarmXform = function () {
    var maps = this.profile.xformMaps;
    var mi = maps.length > 1 ? (this.random() * maps.length) | 0 : 0;
    this.formIndex = maps[mi][this.formIndex];
    this.formStreak = 0;
    this.bus.emit(E.SWARM_GIMMICK);
    this.bus.emit(E.MONSTER_PATTERN, this.formIndex);
  };

  // 기믹 타격 누적: everyHits(보스는 현재 페이즈 값, 무리는 숫자)에 도달하면 true (횟수는 0으로)
  // 보스의 누적 횟수는 페이즈가 바뀌어도 유지된다. 기믹이 없는 페이즈(everyHits 0)에서는 세지 않는다.
  StageCombat.prototype._addGimmickHit = function () {
    var gm = this.gimmick;
    if (!gm || this.gimmickWarn >= 0) return false;
    var every = this.kind === KIND_BOSS ? gm.everyHits[this.phaseIndex] : gm.everyHits;
    if (!every) return false;
    this.gimmickHits++;
    if (this.gimmickHits < every) return false;
    this.gimmickHits = 0;
    return true;
  };

  // 타격을 세고 조건이 차면 바로 발동. 발동하면 true.
  // 결빙·기절 중이면 풀릴 때까지 미루고, 미루는 동안의 타격은 세지 않는다 (2027-01-01 사용자 결정)
  StageCombat.prototype._countGimmickHit = function () {
    if (!this.gimmickPending) this.gimmickPending = this._addGimmickHit();
    if (!this.gimmickPending || this.isRopeStopped()) return false;
    this.gimmickPending = false;
    this._fireGimmick();
    return true;
  };

  // 기믹 발동: 측면 강습 / 무리 대형 변환(즉시) / 보스 형태 변환 예고 시작
  StageCombat.prototype._fireGimmick = function () {
    var gm = this.gimmick;
    var type = this._pickGimmickType();
    this.gimmickCur = type;
    if (type === 'sideAssault' || type === 'dualAssault') {
      this._startSideAssault(type === 'dualAssault');
      return;
    }
    // 은폐: 가릴 줄을 먼저 정한다 (보스는 예고 중 표시, 무리는 렌더러가 미리보기 후 가림)
    if (type === 'conceal') this._pickConcealLine();
    if (this.kind !== KIND_BOSS) {
      if (type === 'conceal') {
        this._startConceal(this.bossCfg.conceal.swarmPreviewSec);
        return;
      }
      this._swarmXform();
      // 반전 연격(flipChain): 발동 후 chainHits 타격 동안 타격마다 다시 반전
      if (type === 'flipChain') this.chainLeft = gm.chainHits;
      return;
    }
    this.gimmickWarn = 0;
    this.bus.emit(E.BOSS_GIMMICK_WARN, this.gimmickWarnSec());
  };

  // 측면 강습 시작: 가까운 쪽 가장자리로 빠져 반대편 위치로 이동한다.
  // 보스는 이탈·진입 연출 후 방어 시작, 무리는 즉시 반대편으로 돌진하고 방어 시작.
  // dual: 쌍두 공격 (발톱 대신 두 궤적이 겹쳐 나온다, 보스 전용)
  StageCombat.prototype._startSideAssault = function (dual) {
    var maxCol = this.stage.grid.cols - 3;
    this.cancelHold();
    this.assaultFromCol = this.posCol;
    if (maxCol <= 0) {
      this.assaultToCol = this.posCol;
      this.assaultDir = 1;
    } else if (this.posCol * 2 <= maxCol) {
      // 왼쪽에 있으면 왼쪽으로 빠져 오른쪽에서 왼쪽 방향으로 진입 (보스) / 무리는 오른쪽으로 돌진
      this.assaultToCol = maxCol;
      this.assaultDir = this.kind === KIND_BOSS ? -1 : 1;
    } else {
      this.assaultToCol = 0;
      this.assaultDir = this.kind === KIND_BOSS ? 1 : -1;
    }
    // 방어 궤적은 강습 시작 시 정해 둔다 (보스는 진입 연출 동안 발톱 자국을 미리 보여준다)
    this.guardNodes = this.assaultDir > 0 ? GUARD_RIGHT : GUARD_LEFT;
    if (dual) {
      var pairs = this.bossCfg.dualAssault.pairs;
      var pair = pairs[(this.random() * pairs.length) | 0];
      var swap = this.random() < 0.5; // 어느 궤적이 뱀인지도 무작위
      this.dual = true;
      this.dualA = swap ? pair[1] : pair[0];
      this.dualB = swap ? pair[0] : pair[1];
      this.guardNodes = this.dualA;
    }
    this.bus.emit(E.SIDE_ASSAULT, this.assaultDir);
    if (this.kind === KIND_BOSS) {
      this.state = STATE_ASSAULT;
      this.directTimer = 0;
      return;
    }
    this.posCol = this.assaultToCol;
    this._startGuard(this.bossCfg.sideAssault.swarmGuardRingSec);
  };

  // 보스가 도착 위치에 자리 잡고 방어가 시작된다
  StageCombat.prototype._landAssault = function () {
    this.posCol = this.assaultToCol;
    this.state = STATE_BATTLE;
    this._startGuard(this.dual ? this.bossCfg.dualAssault.ringSec : this.bossCfg.sideAssault.guardRingSec);
  };

  // 진입 연출 중의 입력 (2026-12-29 사용자 결정): 막을 궤적이 보이는 순간부터 받는다.
  // 다 그으면 연출이 남아 있어도 바로 막는다. 틀린 입력은 Miss 없이 버린다.
  StageCombat.prototype._judgeAssault = function (nodes, len) {
    var M = POF.PatternMatcher;
    var a = M.progress(nodes, len, this.dual ? this.dualA : this.guardNodes);
    var b = this.dual ? M.progress(nodes, len, this.dualB) : M.DEVIATE;
    if (a === M.COMPLETE || b === M.COMPLETE) {
      this._landAssault();
      if (this.dual) this._breakDual(a === M.COMPLETE);
      else this._blockGuard();
      return STROKE_BLOCK;
    }
    return a === M.PROGRESS || b === M.PROGRESS ? STROKE_PROGRESS : STROKE_IGNORED;
  };

  StageCombat.prototype._startGuard = function (ringSec) {
    this.guarding = true;
    this.ringTimer = ringSec < this.ringMax ? ringSec : this.ringMax;
    this.bus.emit(E.GUARD_START, this.assaultDir);
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
  };

  // 방어 성공: 적 체력 변화 없이 본래 궤적으로 복귀, 밧줄 최대치. 콤보는 늘지 않고 유지 시간만 갱신한다.
  StageCombat.prototype._blockGuard = function () {
    this.ringTimer = this.ringMax;
    if (this.combo > 0) this.comboTimer = this.comboCfg.keepSec;
    this.bus.emit(E.GUARD_BLOCK, this.guardNodes[1]);
    this._endGuard();
  };

  // 쌍두 공격 판정: 남은 두 궤적 중 어느 쪽이든 순서·방향 자유. 하나를 이으면 그 궤적만 사라지고, 둘 다 이으면 방어 성공.
  StageCombat.prototype._judgeDual = function (nodes, len, noMiss) {
    var M = POF.PatternMatcher;
    var a = this.dualA ? M.progress(nodes, len, this.dualA) : M.DEVIATE;
    var b = this.dualB ? M.progress(nodes, len, this.dualB) : M.DEVIATE;
    if (a !== M.DEVIATE && a !== M.PROGRESS) {
      this._breakDual(true);
      return STROKE_BLOCK;
    }
    if (b !== M.DEVIATE && b !== M.PROGRESS) {
      this._breakDual(false);
      return STROKE_BLOCK;
    }
    if (a === M.PROGRESS || b === M.PROGRESS) return STROKE_PROGRESS;
    if (noMiss || this.patternGrace > 0) return STROKE_IGNORED;
    this._miss();
    return STROKE_MISS;
  };

  StageCombat.prototype._breakDual = function (first) {
    this.guardNodes = first ? this.dualA : this.dualB; // 방어 성공 연출 위치
    if (first) this.dualA = null;
    else this.dualB = null;
    if (!this.dualA && !this.dualB) {
      this._blockGuard();
      return;
    }
    if (this.combo > 0) this.comboTimer = this.comboCfg.keepSec;
    this.bus.emit(E.GUARD_BLOCK, this.guardNodes[1]);
    this.guardNodes = this.dualA || this.dualB;
  };

  StageCombat.prototype._endGuard = function () {
    this.guarding = false;
    this.guardNodes = null;
    this._clearDual();
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
    // 같은 타격에 겹쳤던 기믹을 이어서 발동 (결빙·기절 중이면 풀린 뒤)
    if (this.gimmickPending && !this.isRopeStopped()) {
      this.gimmickPending = false;
      this._fireGimmick();
    }
  };

  // 보스 예고 종료: 형태 변환 적용. 변환된 상태에서 다시 발동하면 원래대로 돌아온다
  // (좌우 반전 토글 / 90° 회전은 원래 형태에서 좌·우 무작위, 회전 상태에서는 역회전으로 복귀 — 180° 없음)
  // 평행이동 배치 중이면 화면의 궤적을 3x3 중심 기준으로 변환한 위치를 이어서 쓴다 (프레임 위치 유지).
  // 반전 연격(flipChain)은 반전과 함께 연격 구간(chainHits 타격)을 시작한다.
  StageCombat.prototype._applyGimmick = function () {
    // 예고 중에 들어간 타격(openWarn)의 반응을 먼저 처리한다. 그로기로 넘어갔으면 기믹은 취소
    if (this.strikeTimer > 0) {
      this._react();
      if (this.gimmickWarn < 0 || this.state !== STATE_BATTLE) return; // 측면 강습이 시작됐으면 방어가 끝난 뒤 적용
    }
    this.gimmickWarn = -1;
    var type = this.gimmickType();
    if (type === 'conceal') {
      // 은폐는 궤적을 바꾸지 않고 줄을 가린다 (예고 동안 이미 보여 줬으므로 미리보기 없음)
      this._startConceal(0);
    } else {
      this._toggleBossXform(type);
      if (type === 'flipChain') this.chainLeft = this.gimmick.chainHits;
    }
    // 모양이 강제로 바뀌므로 대비할 시간을 주도록 밧줄 공격 타이머 초기화 (2026-12-12 사용자 결정)
    this.ringTimer = this.ringMax;
    this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
  };

  // 보스 형태 변환 토글 (원래 형태 <-> 변환 형태). 평행이동 배치 중이면 화면의 궤적을 변환한 위치를 이어서 쓴다.
  // type: 발동한 기믹 종류. 같은 계열(반전끼리 / 회전끼리)로 변환된 상태면 원래 형태로 돌아오고,
  //   다른 계열로 변환된 상태(기믹 혼합)면 원래 형태로 되돌린 뒤 새 변환을 적용한다.
  StageCombat.prototype._toggleBossXform = function (type) {
    var FG = POF.FormationGen;
    var names = this._bossXformNames[this.stageIndex];
    var family = FG.GIMMICK_XFORMS[type];
    var cur = this.basePattern();
    var undo = null;
    if (this.bossXformed) {
      var curName = names[this.bossXformIndex];
      undo = FG.XFORMS[FG.XFORM_INVERSE[curName]];
      this.bossXformed = false;
      this.bossXformIndex = -1;
      if (family.indexOf(curName) !== -1) {
        var shBack = this._shifts();
        if (shBack) this.shiftIndex = findXformed(shBack.nodes, cur, undo, null);
        return;
      }
    }
    var name = family.length > 1 ? family[(this.random() * family.length) | 0] : family[0];
    this.bossXformed = true;
    this.bossXformIndex = names.indexOf(name);
    var sh = this._shifts();
    if (sh) this.shiftIndex = findXformed(sh.nodes, cur, undo, FG.XFORMS[name]);
  };

  // 피격 시 폼 모핑 추첨 (Soft Pity): 연속 유지 횟수가 늘수록 유지 확률 감소
  // 무작위 대형은 프로필의 stayProb를 쓰고, 바뀔 때는 직전 대형을 제외하고 새로 추첨한다
  StageCombat.prototype._rollForm = function () {
    var n = 0;
    var table;
    if (this.profile) {
      table = this.profile.stayProb;
    } else {
      n = this.def.forms.length;
      if (n <= 1) return;
      table = this.stageCfg.formStayProb[n];
    }
    var k = this.formStreak < table.length ? this.formStreak : table.length - 1;
    if (this.random() < table[k]) {
      this.formStreak++;
      return;
    }
    var idx;
    if (this.profile) {
      idx = POF.FormationGen.pick(this.profile, this.random, this.formIndex);
    } else {
      idx = (this.random() * (n - 1)) | 0;
      if (idx >= this.formIndex) idx++;
    }
    this.formIndex = idx;
    this.formStreak = 0;
    this.bus.emit(E.MONSTER_PATTERN, idx);
  };

  // 그로기 진입: 구조물이 흩어지고(scatterSec) 보스가 새 위치에 나타난다(appearSec). 기믹과 홀딩은 모두 끊는다.
  StageCombat.prototype._startGroggy = function () {
    this.cancelHold();
    this.guarding = false; // 방어 중 스킬 피해로 넘어온 경우
    this.guardNodes = null;
    this._clearDual();
    this.chainLeft = 0;
    this.concealLeft = 0;
    this.concealLine = -1;
    this.gimmickWarn = -1;
    this.gimmickPending = false;
    this.assaultPending = false;
    this.state = STATE_GROGGY;
    this.directTimer = 0;
  };

  // 보스를 무작위 위치의 2x2 노드에 놓고 그로기 전용 밧줄을 켠다. 그로기 동안 움직이지 않는다.
  StageCombat.prototype._placeGroggy = function () {
    this.groggy = true;
    this.bossXformed = false;
    this.bossXformIndex = -1;
    this._placeRandom(-1);
    this.groggyQuad = (this.random() * GROGGY_QUADS.length) | 0;
    this.ringMax = this.bossCfg.groggy.ropeSec;
    this.ringTimer = this.ringMax;
    this.bus.emit(E.GROGGY_START);
    this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
  };

  // 그로기 한 방: 최대 HP 비율 (치명타면 그로기 전용 배율). 일반 정타가 더 크면 정타 피해.
  StageCombat.prototype._groggyDamage = function () {
    var gc = this.bossCfg.groggy;
    var hit = this._slashDamage();
    var part = Math.round(this.maxHp * gc.hpRatio * (this.lastHitCrit ? gc.critMultiplier : 1));
    return hit > part ? hit : part;
  };

  // 그로기 종료 -> 다음 페이즈 전환 연출. 기준선에 닿게 한 타격을 기믹 횟수에 센다 (조건이 차면 연출 후 발동).
  StageCombat.prototype._endGroggy = function (hit) {
    this.groggy = false;
    this.freezeTimer = 0; // 결빙·기절은 그로기와 함께 풀린다 (2027-01-01 사용자 결정)
    this.stunTimer = 0;
    this.strikeTimer = 0;
    this.phaseIndex++;
    this.shiftIndex = 0;
    if (this.gimmick && this.gimmick.assaultEvery) this._addTrackHit();
    else this.gimmickPending = this._addGimmickHit();
    this.ringMax = this._ropeSec();
    this.ringTimer = this.ringMax;
    this.state = STATE_PHASE;
    this.directTimer = 0;
    if (this._shifts()) this._placeBossShift(false);
    else this._placeRandom(-1);
    this.bus.emit(E.GROGGY_END, hit ? 1 : 0);
    this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
  };

  // 오입력 페널티: 하트 차감 대신 밧줄 공격 타이머를 태운다 (2026-12-12 사용자 결정, 기획서 4.1은 하트 1.0)
  // 0까지 타면 다음 update에서 적 공격이 즉시 발동한다.
  StageCombat.prototype._miss = function () {
    // 그로기 중에는 페널티 없이 다시 시도한다 (기획서 4.6)
    if (this.groggy) return;
    // 스킬 직후 오입력 페널티 무시 (기획서 4.4)
    if (this.missImmune > 0) return;
    if (this.ropeHold) {
      this.bus.emit(E.PATTERN_MISS, 0);
      return;
    }
    // 오입력 무효화 패시브 (카스미): 밧줄 타이머·콤보 모두 그대로
    for (var s = 0; s < this.missShield.length; s++) {
      if (this.missShield[s] > 0) {
        this.missShield[s]--;
        this.bus.emit(E.PARTNER_PASSIVE, s);
        return;
      }
    }
    var burn = this.cfg.missRopeBurnSec;
    this.ringTimer -= burn;
    if (this.ringTimer < 0) this.ringTimer = 0;
    this.bus.emit(E.PATTERN_MISS, burn);
    if (this.combo > 0) this._breakCombo(); // 오입력 시 콤보 리셋 (기획서 4.1)
  };

  // 일반 참격 피해: 기본 공격력 (치명타 시 critMultiplier배) + 참격 추가 피해 버프
  // 치명타: 비요른 패시브 확정 치명타 우선, 아니면 치명타 확률(장비 미구현, 0이면 난수를 쓰지 않음)
  StageCombat.prototype._slashDamage = function () {
    var crit = false;
    if (this.critNext) {
      crit = true;
      this.critNext = false;
      this.bus.emit(E.PARTNER_PASSIVE, this.critSlot);
    } else {
      crit = this._rollCrit();
    }
    this.lastHitCrit = crit;
    var dmg = this.playerAttack() * (crit ? this.cfg.critMultiplier : 1);
    if (this.slashBuffTimer > 0) dmg += this.slashBuffAdd;
    return round2(dmg);
  };

  // 치명타 확률 추첨 (일반 공격과 동료 피해 스킬 공용): 장비 + 록사나 패시브. 확률이 0이면 난수를 쓰지 않는다
  StageCombat.prototype._rollCrit = function () {
    var critChance = this.cfg.critChance + this.equip.crit;
    var weakSlot = this._weakCritSlot();
    var weakAdd = weakSlot >= 0 ? this.party[weakSlot].passive.critAdd : 0;
    if (critChance + weakAdd <= 0) return false;
    var roll = this.random();
    var crit = roll < critChance + weakAdd;
    // 패시브가 더해 준 확률 덕분에 치명타가 됐을 때만 발동 표시
    if (crit && roll >= critChance) this.bus.emit(E.PARTNER_PASSIVE, weakSlot);
    return crit;
  };

  // 공격력에 비례하는 동료 스킬 피해. 치명타면 critMultiplier배 (2027-01-01 사용자 결정)
  // 비요른의 확정 치명타(critNext)는 일반 공격 전용이라 쓰지 않는다
  StageCombat.prototype._skillAttack = function (pct) {
    this.lastSkillCrit = this._rollCrit();
    this.lastSkillFixed = false;
    return Math.round(this.playerAttack() * pct * (this.lastSkillCrit ? this.cfg.critMultiplier : 1));
  };

  // 적 체력이 낮을 때 치명타 확률을 올리는 동료 슬롯 (록사나). 조건이 아니면 -1
  StageCombat.prototype._weakCritSlot = function () {
    for (var i = 0; i < this.party.length; i++) {
      var pd = this.party[i];
      if (pd && pd.passive.type === 'weakCrit' && this.hp <= this.maxHp * pd.passive.hpBelow) return i;
    }
    return -1;
  };

  StageCombat.prototype._resetSkills = function () {
    this.skillCutin = 0;
    this.skillSlot = -1;
    this.missImmune = 0;
    this.slashBuffTimer = 0;
    this.slashBuffAdd = 0;
    this.defBuffTimer = 0;
    this.critNext = false;
    this.critSlot = -1;
    this.lastHitCrit = false;
    this.lastSkillCrit = false;
    this.lastSkillFixed = false;
    this.invulnTimer = 0;
    this.freezeTimer = 0;
    this.stunTimer = 0;
    this.vulnTimer = 0;
    this.vulnCarry = 0;
    this.ropeMult = 1;
    this.timeSlowTimer = 0;
    for (var r = 0; r < this.regenTimer.length; r++) this.regenTimer[r] = 0;
    this.comboKept = false;
    this._chargeOnce();
  };

  // 전투당 1회인 패시브를 가득 채운다: 실수 무효, 생존, 피격 방어는 남은 횟수에 더하지 않고, 시작 에너지는 지금 에너지에 더한다 (최대치까지)
  StageCombat.prototype._chargeOnce = function () {
    this._chargeMissShield();
    for (var i = 0; i < this.party.length; i++) {
      var pd = this.party[i];
      this.surviveLeft[i] = pd && pd.passive.type === 'survive' ? pd.passive.count : 0;
      this.attackShield[i] = pd && pd.passive.type === 'attackShield' ? pd.passive.count : 0;
      if (pd && pd.passive.type === 'startEnergy') this._giveEnergy(i, pd.passive.startPct);
    }
  };

  // 슬롯 에너지를 게이지 최대치의 pct만큼 채운다 (최대치까지)
  StageCombat.prototype._giveEnergy = function (slot, pct) {
    var cap = this.energyCap[slot];
    this.energy[slot] = Math.min(cap, round2(this.energy[slot] + cap * pct));
    this.bus.emit(E.ENERGY, slot, this.energy[slot]);
  };

  // 적 공격을 무적·실드로 막는다. 막았으면 true. 무적 중에는 실드를 쓰지 않는다
  StageCombat.prototype._blockAttack = function () {
    if (this.invulnTimer > 0) {
      this.bus.emit(E.ATTACK_BLOCKED, this.invulnSlot);
      return true;
    }
    for (var i = 0; i < this.attackShield.length; i++) {
      if (this.attackShield[i] > 0) {
        this.attackShield[i]--;
        this.bus.emit(E.ATTACK_BLOCKED, i);
        this.bus.emit(E.PARTNER_PASSIVE, i);
        return true;
      }
    }
    return false;
  };

  // 밧줄 시간 배수. 카탈리나와 에이다 효과가 겹치면 큰 쪽만 쓴다
  StageCombat.prototype.ropeSlow = function () {
    return this.timeSlowTimer > 0 ? Math.max(this.ropeMult, this.timeSlowMult) : this.ropeMult;
  };

  // 그 패시브를 가진 편성 동료 슬롯 (없으면 -1)
  StageCombat.prototype._passiveSlot = function (type) {
    for (var i = 0; i < this.party.length; i++) if (this.party[i] && this.party[i].passive.type === type) return i;
    return -1;
  };

  // 플레이어 체력을 공격력 x pct만큼 회복 (정수, 최대 체력까지. 2026-12-28 사용자 결정: 고정값에서 변경)
  StageCombat.prototype._heal = function (slot, pct) {
    var before = this.playerHp;
    var amount = Math.round(this.playerAttack() * pct);
    this.playerHp = round2(Math.min(this.playerMaxHp(), this.playerHp + amount));
    this.bus.emit(E.PLAYER_HP, this.playerHp, this.playerMaxHp());
    this.bus.emit(E.SKILL_HEAL, slot, round2(this.playerHp - before));
  };

  // 피버 탭 시간: 기본 + 셰헤라자드 패시브
  StageCombat.prototype.feverTapSec = function () {
    var s = this._passiveSlot('story');
    return this.feverCfg.tapSec + (s >= 0 ? this.party[s].passive.feverSec : 0);
  };

  // 기절·결빙을 한 번 걸고 그 지속시간 배율을 돌려준다. 보스는 걸 때마다 짧아진다 (Balance.boss.statusDecay)
  StageCombat.prototype._statusRatio = function () {
    if (this.kind !== KIND_BOSS) return 1;
    var list = this.bossCfg.statusDecay;
    var ratio = list[Math.min(this.statusCount, list.length - 1)];
    this.statusCount++;
    return ratio;
  };

  // 결빙·기절로 밧줄이 멈춰 있는지
  StageCombat.prototype.isRopeStopped = function () {
    return this.freezeTimer > 0 || this.stunTimer > 0;
  };

  // 실수 무효 횟수를 가득 채운다 (남은 횟수에 더하지 않는다)
  StageCombat.prototype._chargeMissShield = function () {
    for (var i = 0; i < this.party.length; i++) {
      var pd = this.party[i];
      this.missShield[i] = pd && pd.passive.type === 'missShield' ? pd.passive.count : 0;
    }
  };

  // 전투 시간이 흐르는 동안만 스킬 관련 시간 감소 (기믹 예고·보스 연출 중 정지)
  StageCombat.prototype._tickSkills = function (dt) {
    if (this.missImmune > 0) {
      this.missImmune -= dt;
      if (this.missImmune < 0) this.missImmune = 0;
    }
    if (this.slashBuffTimer > 0) {
      this.slashBuffTimer -= dt;
      if (this.slashBuffTimer < 0) this.slashBuffTimer = 0;
    }
    if (this.defBuffTimer > 0) this.defBuffTimer = Math.max(0, this.defBuffTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.vulnTimer > 0) this.vulnTimer = Math.max(0, this.vulnTimer - dt);
    if (this.timeSlowTimer > 0) this.timeSlowTimer = Math.max(0, this.timeSlowTimer - dt);
    var rs = this._passiveSlot('regen');
    if (rs >= 0) {
      var pv = this.party[rs].passive;
      this.regenTimer[rs] += dt;
      if (this.regenTimer[rs] >= pv.everySec) {
        this.regenTimer[rs] -= pv.everySec;
        if (this.playerHp < this.playerMaxHp()) this._heal(rs, pv.healPct);
      }
    }
  };

  // 동료 액티브 스킬 발동 가능 여부: 편성됨 + 게이지 완충 + 일반 전투 중 (기믹 예고·컷인 중 불가)
  StageCombat.prototype.canUseSkill = function (slot) {
    if (!this.party[slot]) return false;
    if (this.energy[slot] < this.energyCap[slot]) return false;
    return this.state === STATE_BATTLE && this.skillCutin <= 0 && !this.isWarnLocked() && this.feverPhase === 0;
  };

  // 동료 액티브 스킬 발동 (패널 터치 / 스킬 키). 컷인 동안 전투가 멈추고 컷인이 끝나면 효과가 적용된다.
  StageCombat.prototype.useSkill = function (slot) {
    if (!this.canUseSkill(slot)) return false;
    // 남은 타격 반응을 먼저 처리 (페이즈 전환·측면 강습이 시작되면 발동하지 않음)
    if (this.strikeTimer > 0) this._react();
    if (this.state !== STATE_BATTLE || this.isWarnLocked()) return false;
    this.cancelHold();
    this.energy[slot] = 0;
    this.bus.emit(E.ENERGY, slot, 0);
    this.skillSlot = slot;
    this.skillCutin = this.skillCfg.cutinSec;
    this.bus.emit(E.PARTNER_SKILL, slot);
    return true;
  };

  StageCombat.prototype.isSkillCutin = function () {
    return this.skillCutin > 0;
  };

  // 컷인 종료 시 스킬 효과 적용. 스킬 피해는 모핑·보스 이동을 일으키지 않는다. 밧줄은 타격처럼 밀린다 (기획서 4.4)
  StageCombat.prototype._applySkill = function () {
    var slot = this.skillSlot;
    var pd = this.party[slot];
    this.skillSlot = -1;
    this.missImmune = this.skillCfg.missImmuneSec;
    var act = pd.active;
    if (act.type === 'halve') {
      // 현재 체력 비율 고정 피해(올림)와 공격력 비율 피해 중 큰 값, 보스는 공격력 비율 피해만 (2026-12-27 사용자 결정, 이전 즉사)
      var boss = this.kind === KIND_BOSS;
      // 공격력 피해는 항상 치명타다 (250% x 2 = 500%). 체력 비율 피해는 치명타와 상관없는 고정 피해다 (2027-01-01 사용자 결정)
      var dmg = Math.round(this.playerAttack() * (boss ? act.bossPct : act.minPct) * this.cfg.critMultiplier);
      var fixed = boss ? 0 : Math.ceil(this.hp * act.hpPct);
      this.lastSkillFixed = fixed > dmg;
      this.lastSkillCrit = !this.lastSkillFixed;
      if (this.lastSkillFixed) dmg = fixed;
      this._skillDamage(slot, dmg);
    } else if (act.type === 'slashBuff') {
      this.slashBuffTimer = act.sec;
      this.slashBuffAdd = Math.round(this.playerAttack() * act.addPct);
    } else if (act.type === 'strike') {
      this._skillDamage(slot, this._skillAttack(act.atkPct));
      if (act.ropeMult) {
        this.ropeMult = act.ropeMult;
        this.ropeSlot = slot;
      }
      if (act.stunSec && this.hp > 0) {
        this.stunTimer = act.stunSec * this._statusRatio();
        this.stunSlot = slot;
      }
      if (act.vulnPct && this.hp > 0) {
        this.vulnTimer = act.vulnSec;
        this.vulnPct = act.vulnPct;
      }
      if (act.healPct) this._heal(slot, act.healPct);
      if (act.defPct) {
        this.defBuffTimer = act.defSec;
        this.defBuffPct = act.defPct;
      }
      if (act.chargePct) {
        if (this.feverEnabled()) this._gainPassion(this.feverCfg.passionMax * act.chargePct);
        else this._giveEnergy(slot, act.chargePct);
      }
    } else if (act.type === 'heal') {
      this._heal(slot, act.healPct);
    } else if (act.type === 'rewind') {
      this.ringTimer = this.ringMax;
      this.timeSlowTimer = act.sec;
      this.timeSlowMult = act.slowMult;
      this.timeSlowSlot = slot;
    } else if (act.type === 'freeze') {
      this.freezeTimer = act.freezeSec * (this.kind === KIND_BOSS ? act.bossMult : 1) * this._statusRatio();
      this.freezeSlot = slot;
    } else if (act.type === 'energyGive') {
      for (var o = 0; o < this.party.length; o++) {
        if (o === slot || !this.party[o]) continue;
        this._giveEnergy(o, act.givePct);
        this.bus.emit(E.ENERGY_GIVE, slot, o);
      }
    }
    // 스킬 직후 첫 참격 치명타 확정 패시브 (비요른)
    if (pd.passive.type === 'critAfterSkill') {
      this.critNext = true;
      this.critSlot = slot;
    }
    this.bus.emit(E.SKILL_APPLIED, slot);
    // 스킬 피해로 기준선에 닿으면 다음 타격을 기다리지 않고 바로 그로기로 넘어간다 (기획서 4.6)
    if (this.state === STATE_BATTLE && this._groggyDue()) this._startGroggy();
  };

  // 동료 스킬 피해: 남은 체력까지만 주고, 처치하면 일반 처치 흐름으로 넘어간다
  StageCombat.prototype._skillDamage = function (slot, dmg) {
    dmg = this._amplify(dmg);
    if (dmg > this.hp) dmg = this.hp;
    this._hurt(dmg);
    this.bus.emit(E.SKILL_HIT, slot, dmg);
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    this._addPassion(dmg);
    if (this.hp <= 0) {
      this.cancelHold();
      this.strikeTimer = this.cfg.strikeSec;
      this.state = STATE_FINISH;
      return;
    }
    if (!this.groggy) this._pushRope(); // 스킬로 준 타격도 밧줄을 민다 (2026-12-31 사용자 결정)
  };

  // 게임 모드 설정 (Balance.modes 항목). 다음 startStage부터 적용된다.
  StageCombat.prototype.setMode = function (modeCfg) {
    this.modeCfg = modeCfg;
  };

  // 현재 모드에서 열정·피버를 쓰는지
  StageCombat.prototype.feverEnabled = function () {
    return this.modeCfg.fever;
  };

  StageCombat.prototype._resetFever = function () {
    this.passion = 0;
    this.feverUsed = false;
    this.feverPending = false;
    this.feverPhase = 0;
    this.feverTimer = 0;
    this.feverTaps = 0;
    this.feverShooter = 0;
    this.bus.emit(E.PASSION, 0, this.feverCfg.passionMax);
  };

  // 몬스터에게 준 피해만큼 열정 획득: 피해 / 공격력 x passionPerAttack x (1 + 장비 열정 효율). 피버 중이거나 대기 중이면 쌓지 않는다.
  StageCombat.prototype._addPassion = function (dmg) {
    this._gainPassion(dmg / this.playerAttack() * this.feverCfg.passionPerAttack * (1 + this.feverCfg.passionEfficiency));
  };

  StageCombat.prototype._gainPassion = function (amount) {
    if (!this.modeCfg.fever) return; // 피버를 쓰지 않는 모드 (스테이지 모드, 피버는 무한 모드 전용)
    var fc = this.feverCfg;
    if (this.feverUsed || this.feverPending || amount <= 0) return;
    var v = this.passion + amount;
    if (v >= fc.passionMax) {
      v = fc.passionMax;
      this.feverPending = true;
    }
    this.passion = round2(v);
    this.bus.emit(E.PASSION, this.passion, fc.passionMax);
  };

  // 열정 충전 비율 (0 ~ 1)
  StageCombat.prototype.passionRatio = function () {
    return this.passion / this.feverCfg.passionMax;
  };

  // 피버 시작 가능: 일반 전투 중이고 타격 연출·기믹 예고·발톱 방어·스킬 컷인이 모두 끝난 상태
  StageCombat.prototype._canStartFever = function () {
    return this.state === STATE_BATTLE && this.strikeTimer <= 0 && this.gimmickWarn < 0 &&
      !this.guarding && !this.groggy && this.skillCutin <= 0;
  };

  StageCombat.prototype._startFever = function () {
    this.feverPending = false;
    this.feverUsed = true;
    this.cancelHold();
    this.feverPhase = 1;
    this.feverTimer = 0;
    this.feverTaps = 0;
    this.feverShooter = 0;
    this.bus.emit(E.FEVER_START);
  };

  StageCombat.prototype.isFever = function () {
    return this.feverPhase > 0;
  };

  // 탭 난타가 보스 등장·처치·지역 이동 연출 때문에 잠시 멈춘 상태인지 (남은 시간은 그대로)
  StageCombat.prototype.isFeverPaused = function () {
    return this.feverPhase === 2 && this.state !== STATE_BATTLE;
  };

  // 피버 진입 연출 ~ 탭 난타 중인지 (종료 연출과 멈춘 동안은 제외, 배경 속도·속도선용)
  StageCombat.prototype.isFeverActive = function () {
    return this.feverPhase === 1 || (this.feverPhase === 2 && this.state === STATE_BATTLE);
  };

  // 피버 탭 난타(2부) 중인지
  StageCombat.prototype.isFeverTouch = function () {
    return this.feverPhase === 2;
  };

  StageCombat.prototype._updateFever = function (dt) {
    var fc = this.feverCfg;
    this.feverTimer += dt;
    if (this.feverPhase === 1) {
      if (this.feverTimer >= fc.introSec) {
        // 진입 연출 종료 시 남은 dt는 버린다 (탭 구간은 온전히 tapSec)
        this.feverPhase = 2;
        this.feverTimer = 0;
        this.bus.emit(E.FEVER_TOUCH);
      }
    } else if (this.feverPhase === 2) {
      if (this.vulnTimer > 0) this.vulnTimer = Math.max(0, this.vulnTimer - dt); // 난타 피해에도 붙으므로 난타 중에도 시간이 흐른다
      if (this.feverTimer >= this.feverTapSec()) this._endFever();
    } else if (this.feverTimer >= fc.outroSec) {
      this._finishFever();
    }
  };

  // 피버 탭 1회: 주인공 → 편성 동료 순서로 번갈아 공격력 x boltAtkPct 피해 1발. 처리했으면 true.
  // 사수 번호: -1 주인공 / 0~ 동료 슬롯 (미편성 슬롯은 건너뛴다)
  StageCombat.prototype.feverTap = function () {
    if (this.feverPhase !== 2 || this.state !== STATE_BATTLE) return false;
    var shooter = this._nextShooter();
    this.feverTaps++;
    var before = this.hp;
    this._hurt(this._amplify(Math.round(this.playerAttack() * this.feverCfg.boltAtkPct)));
    this.bus.emit(E.FEVER_BOLT, shooter, round2(before - this.hp));
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    if (this.hp > 0) return true;

    if (this.kind === KIND_BOSS) {
      // 보스 처치: 일반 처치 흐름. 피버는 멈췄다가 다음 지역에서 이어진다
      this.cancelHold();
      this.strikeTimer = this.cfg.strikeSec;
      this.state = STATE_FINISH;
      return true;
    }
    // 무리 처치: 다음 웨이브를 대기 없이 바로 등장. 다음이 보스면 등장 연출 동안 피버가 멈췄다가 이어진다.
    this._countKill();
    this.bus.emit(E.MONSTER_KILLED, this.waveIndex);
    this._spawn(this.waveIndex + 1);
    return true;
  };

  // 다음 사수: 0번 주인공, 1번부터 동료 슬롯. 미편성 슬롯은 건너뛴다.
  StageCombat.prototype._nextShooter = function () {
    var count = this.party.length + 1;
    for (var k = 0; k < count; k++) {
      var idx = this.feverShooter;
      this.feverShooter = (this.feverShooter + 1) % count;
      if (idx === 0) return -1;
      if (this.party[idx - 1]) return idx - 1;
    }
    return -1;
  };

  // 탭 난타 종료: 탭 횟수 회복 보너스, 열정을 비우고 종료 연출 시작.
  // 연출 동안에도 전투는 멈춰 있고, 연타하던 입력은 버려진다 (끝난 직후의 터치가 Miss가 되지 않게, 2026-12-13 사용자 요청)
  StageCombat.prototype._endFever = function () {
    var fc = this.feverCfg;
    var healed = 0;
    if (this.feverPhase === 2 && this.feverTaps >= fc.healTaps && this.playerHp > 0) {
      var hp = this.playerHp + Math.round(this.playerAttack() * fc.healPct);
      if (hp > this.playerMaxHp()) hp = this.playerMaxHp();
      healed = round2(hp - this.playerHp);
      this.playerHp = round2(hp);
      this.bus.emit(E.PLAYER_HP, this.playerHp, this.playerMaxHp());
    }
    this.feverPhase = 3;
    this.feverTimer = 0;
    this.feverUsed = false;
    this.passion = 0;
    this.bus.emit(E.PASSION, 0, fc.passionMax);
    this.bus.emit(E.FEVER_END, healed, this.feverTaps);
  };

  // 종료 연출 끝: 전투로 돌아간다. 피버 중 보스가 기준선에 닿았으면 그로기로 이어진다
  StageCombat.prototype._finishFever = function () {
    this.feverPhase = 0;
    this.feverTimer = 0;
    this.missImmune = this.feverCfg.outroImmuneSec;
    if (this.state === STATE_BATTLE && this._groggyDue()) this._startGroggy();
  };

  StageCombat.prototype._resetCombo = function () {
    this.combo = 0;
    this.comboTimer = 0;
    this.bus.emit(E.COMBO, 0);
  };

  // 콤보가 끊길 때: 콤보 유지 패시브(카탈리나)가 있으면 일부를 남기고 유지 시간을 다시 준다. 서브 컷인은 다음 타격 전까지 1회만
  // 에이다의 시간 되감기 중에는 끊기지 않는다
  StageCombat.prototype._breakCombo = function () {
    if (this.timeSlowTimer > 0) return;
    for (var i = 0; i < this.party.length; i++) {
      var pd = this.party[i];
      if (!pd || pd.passive.type !== 'comboKeep') continue;
      var keep = Math.floor(this.combo * pd.passive.keepPct);
      if (keep < 1) break;
      this.combo = keep;
      this.comboTimer = this.comboCfg.keepSec;
      this.bus.emit(E.COMBO, keep);
      if (!this.comboKept) this.bus.emit(E.PARTNER_PASSIVE, i);
      this.comboKept = true;
      return;
    }
    this._resetCombo();
  };

  // 타격 1회: 콤보 +1, 유지 시간 갱신, 편성 동료 전원 에너지 획득 (기획서 4.2)
  StageCombat.prototype._addCombo = function () {
    var cc = this.comboCfg;
    this.combo++;
    this.comboKept = false;
    this.comboTimer = cc.keepSec;
    this.bus.emit(E.COMBO, this.combo);
    for (var i = 0; i < this.energy.length; i++) {
      var cap = this.energyCap[i];
      if (this.energy[i] >= cap) continue;
      var v = this.energy[i] + this.energyGain(this.combo, i);
      this.energy[i] = v > cap ? cap : v;
      this.bus.emit(E.ENERGY, i, this.energy[i]);
    }
  };

  // 타격 1회 에너지 획득량: (energyBase + 콤보 보너스) x (1 + 장비 에너지 효율 + 그 동료의 돌파 효율)
  StageCombat.prototype.energyGain = function (combo, slot) {
    var cc = this.comboCfg;
    var pd = slot >= 0 ? this.party[slot] : null;
    var add = 0;
    for (var i = 0; i < cc.bonusFrom.length; i++) {
      if (combo >= cc.bonusFrom[i]) add = cc.bonusAdd[i];
    }
    return (cc.energyBase + add) * (1 + cc.energyEfficiency + this.equip.energyEff + (pd && pd.energyEff || 0));
  };

  // 동료 슬롯 에너지 충전 비율 (0 ~ 1)
  StageCombat.prototype.energyRatio = function (slot) {
    return this.energyCap[slot] > 0 ? this.energy[slot] / this.energyCap[slot] : 0;
  };

  // 콤보 유지 남은 비율 (0 ~ 1, 콤보 없으면 0)
  StageCombat.prototype.comboRatio = function () {
    return this.combo > 0 ? this.comboTimer / this.comboCfg.keepSec : 0;
  };

  // 쓰러질 피해를 받았을 때 생존 패시브(아이아스): 정해진 체력으로 버티고 잠시 무적
  StageCombat.prototype._survive = function () {
    for (var i = 0; i < this.surviveLeft.length; i++) {
      if (this.surviveLeft[i] <= 0) continue;
      var pv = this.party[i].passive;
      this.surviveLeft[i]--;
      this._heal(i, pv.healPct);
      this.invulnTimer = pv.invulnSec;
      this.invulnSlot = i;
      this.bus.emit(E.PARTNER_PASSIVE, i);
      return;
    }
  };

  StageCombat.prototype._damagePlayer = function (amount) {
    this.playerHp = round2(this.playerHp - amount);
    if (this.playerHp < 0) this.playerHp = 0;
    if (this.playerHp === 0) this._survive();
    this.bus.emit(E.PLAYER_HP, this.playerHp, this.playerMaxHp());

    if (this.playerHp <= 0) {
      this.state = STATE_DEAD;
      this.resultTimer = this.cfg.resultDelaySec;
      this.cancelHold();
      this.bus.emit(E.PLAYER_DEAD, this.stageIndex);
    }
  };

  // 디버그: 현재 스테이지의 보스 웨이브로 바로 이동
  StageCombat.prototype.debugSkipToBoss = function () {
    if (this.state !== STATE_BATTLE && this.state !== STATE_SPAWN && this.state !== STATE_FINISH &&
        this.state !== STATE_INTRO && this.state !== STATE_PHASE && this.state !== STATE_ASSAULT && this.state !== STATE_GROGGY) return;
    if (this.endless && this.state === STATE_SPAWN && this.kind === KIND_BOSS) return; // 다음 지역으로 넘어가는 중
    if (this.feverPhase > 0) {
      this.feverPhase = 0;
      this.feverTimer = 0;
      this.feverUsed = false;
      this.passion = 0;
      this.bus.emit(E.PASSION, 0, this.feverCfg.passionMax);
      this.bus.emit(E.FEVER_END, 0, this.feverTaps);
    }
    this._spawn(this.waveCount - 1);
  };

  POF.StageCombat = StageCombat;
})(window.POF = window.POF || {});
