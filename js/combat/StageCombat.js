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
  var STATE_ASSAULT = 8; // 보스 측면 강습 이탈·진입 연출 중 (입력 잠금, 타이머 정지)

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

  // 후보 궤적 목록에서 cur를 table로 변환한 궤적의 인덱스 (없으면 0, 기믹 발동 시에만 호출)
  function findXformed(list, cur, table) {
    for (var k = 0; k < list.length; k++) {
      var ok = list[k].length === cur.length;
      for (var i = 0; ok && i < cur.length; i++) {
        if (list[k][i] !== table[cur[i]]) ok = false;
      }
      if (ok) return k;
    }
    return 0;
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

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  // random: 0 이상 1 미만 난수 함수 (테스트 시 주입, 기본 Math.random)
  function StageCombat(balance, stages, bosses, bus, random) {
    this.cfg = balance.combat;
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
    this._bossXform = [];
    this._bossXformNames = [];
    for (var b = 0; b < bosses.length; b++) {
      var gm = bosses[b].gimmick;
      var names = gm ? POF.FormationGen.GIMMICK_XFORMS[gm.type] : null;
      // 모양 변환이 아닌 기믹 (측면 강습 등)
      if (gm && !names && gm.type !== 'sideAssault') throw new Error('StageCombat: 알 수 없는 보스 기믹 ' + gm.type);
      this._bossXformNames.push(names || null);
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

    var mix = this.stageCfg.waveMix;
    this.waveCount = mix.normal + mix.elite + mix.assault + 1;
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
    this.ringMax = 0;
    this.ringTimer = 0;
    this.strikeTimer = 0;    // > 0: 타격 반응 대기 중
    this.strikeNode = 0;     // 타격 시작 노드 (홀딩 연타 시 재사용)
    this.directTimer = 0;    // 보스 등장 / 페이즈 전환 연출 경과 시간
    this.bossXformed = false; // 보스 형태 변환 기믹 적용 중 (좌우 반전 등)
    this.bossXformIndex = -1; // 적용 중인 변환표 인덱스 (_bossXformNames 기준, 90° 회전: 0 시계 / 1 반시계)
    this.chainLeft = 0;       // 반전 연격(flipChain) 구간의 남은 타격 수 (0: 구간 아님)
    this.gimmickHits = 0;     // 현재 페이즈에서 기믹 발동 후 누적 타격 수
    this.gimmickWarn = -1;    // 기믹 예고 경과 시간 (-1: 예고 없음)
    this.gimmickPending = false; // 페이즈 전환 연출 후 발동할 기믹
    this.guarding = false;    // 발톱 방어 중
    this.guardNodes = null;   // 방어 궤적 (GUARD_RIGHT / GUARD_LEFT)
    this.assaultDir = 0;      // 측면 강습 진행 방향 (+1 오른쪽 / -1 왼쪽)
    this.assaultFromCol = 0;  // 측면 강습 시작 위치 칸
    this.assaultToCol = 0;    // 측면 강습 도착 위치 칸 (보스는 진입 완료 시 posCol에 반영)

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
  StageCombat.KIND_NORMAL = KIND_NORMAL;
  StageCombat.KIND_ELITE = KIND_ELITE;
  StageCombat.KIND_ASSAULT = KIND_ASSAULT;
  StageCombat.KIND_BOSS = KIND_BOSS;
  StageCombat.STROKE_PROGRESS = STROKE_PROGRESS;
  StageCombat.STROKE_HIT = STROKE_HIT;
  StageCombat.STROKE_MISS = STROKE_MISS;
  StageCombat.STROKE_IGNORED = STROKE_IGNORED;
  StageCombat.STROKE_BLOCK = STROKE_BLOCK;

  StageCombat.prototype.startStage = function (index) {
    this.stageIndex = index;
    this.stage = this.stages[index];
    this.boss = this.bosses[index];
    this.playerHp = this.cfg.playerMaxHp;
    this.elapsed = 0;
    this.resultTimer = 0;
    this._buildWaves();

    this.bus.emit(E.STAGE_STARTED, index);
    this.bus.emit(E.PLAYER_HP, this.playerHp, this.cfg.playerMaxHp);
    this._spawn(0);
  };

  // 1 ~ 9 웨이브: 등급 비율대로 채운 뒤 무작위 섞기, 마지막은 보스
  // 첫 openingNormal 웨이브는 일반 몬스터로 고정하고 그 뒤만 섞는다 (시작부터 강습 등장 방지)
  StageCombat.prototype._buildWaves = function () {
    var mix = this.stageCfg.waveMix;
    var kinds = this.waveKinds;
    var n = 0;
    var i;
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

    if (this.kind === KIND_BOSS) {
      this.def = this.boss;
      this.grade = this.grades.boss;
    } else if (this.kind === KIND_ELITE) {
      this.def = this.stage.elite;
      this.grade = this.grades[this.def.grade];
    } else if (this.kind === KIND_ASSAULT) {
      this.def = this.stage.assault;
      this.grade = this.grades[this.def.grade];
    } else {
      this.def = this.stage.normal;
      this.grade = this.grades[this.def.grade];
    }

    this.maxHp = this.def.maxHp;
    this.hp = this.maxHp;
    this.ringMax = this.grade.ringSec;
    this.ringTimer = this.ringMax;
    this.formStreak = 0;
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

    this.bus.emit(E.MONSTER_SPAWNED, waveIndex, this.kind);
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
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
    if (this.kind !== KIND_BOSS) return null;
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

  StageCombat.prototype.isBoss = function () {
    return this.kind === KIND_BOSS;
  };

  // 닫힌 궤적(시작점 복귀)은 보스에만 쓴다 (기획서 4.1). 무리 대형에서는 복귀를 무시한다.
  StageCombat.prototype.allowsClose = function () {
    return this.kind === KIND_BOSS;
  };

  // 목표 궤적: 발톱 방어 중이면 방어 궤적, 아니면 적 본래 궤적(basePattern)
  StageCombat.prototype.currentPattern = function () {
    if (this.guarding) return this.guardNodes;
    return this.basePattern();
  };

  // 적 본래 궤적 (보스 페이즈 궤적·기믹 변환 반영 / 무리 대형). 방어와 무관하게 화면의 몬스터 배치에 쓴다.
  StageCombat.prototype.basePattern = function () {
    if (!this.def) return null;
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
    if (this.guarding) return '발톱 방어';
    if (this.kind === KIND_BOSS) return this.def.phases[this.phaseIndex].name;
    if (this.profile) return this.profile.labels[this.profile.setShape[this.formIndex]];
    return this.def.forms[this.formIndex].name;
  };

  StageCombat.prototype._resetGimmick = function () {
    this.bossXformed = false;
    this.bossXformIndex = -1;
    this.chainLeft = 0;
    this.gimmickHits = 0;
    this.gimmickWarn = -1;
    this.gimmickPending = false;
    this.guarding = false;
    this.guardNodes = null;
  };

  StageCombat.prototype.isGuarding = function () {
    return this.guarding;
  };

  // 기믹 발동 예고 경과 시간 (초). 예고 중이 아니면 -1.
  StageCombat.prototype.gimmickWarnTime = function () {
    return this.gimmickWarn;
  };

  // 현재 몬스터 기믹 종류 (없으면 '')
  StageCombat.prototype.gimmickType = function () {
    return this.gimmick ? this.gimmick.type : '';
  };

  // 보스 등장 / 페이즈 전환 연출 경과 시간 (초). 연출 중이 아니면 -1.
  StageCombat.prototype.directionTime = function () {
    return this.state === STATE_INTRO || this.state === STATE_PHASE || this.state === STATE_ASSAULT ? this.directTimer : -1;
  };

  StageCombat.prototype.ringRatio = function () {
    return this.ringMax > 0 ? this.ringTimer / this.ringMax : 0;
  };

  StageCombat.prototype.update = function (dt) {
    if (this.state === STATE_BATTLE) {
      // 기믹 예고 중에는 스테이지·밧줄 공격 타이머 정지
      if (this.gimmickWarn < 0) {
        this.elapsed += dt;
        this.ringTimer -= dt;
      }
      if (this.ringTimer <= 0) {
        this.ringTimer = this.ringMax;
        this.bus.emit(E.MONSTER_ATTACK, this.grade.attackDamage);
        this._damagePlayer(this.grade.attackDamage);
        // 발톱 방어 실패: 공격을 맞고 본래 궤적으로 복귀
        if (this.guarding && this.state === STATE_BATTLE) this._endGuard();
      }
      // 기믹 예고는 타격 반응보다 먼저 진행한다 (반응에서 시작된 예고는 다음 프레임부터 흐름)
      if (this.gimmickWarn >= 0 && this.state === STATE_BATTLE) {
        this.gimmickWarn += dt;
        if (this.gimmickWarn >= this.bossCfg.gimmickWarnSec) this._applyGimmick();
      }
      if (this.strikeTimer > 0 && this.state === STATE_BATTLE) {
        this.strikeTimer -= dt;
        if (this.strikeTimer <= 0) this._react();
      }
      if (this.holding && this.state === STATE_BATTLE && this.gimmickWarn < 0) this._updateHold(dt);
    } else if (this.state === STATE_INTRO) {
      // 연출 종료 시 남은 dt는 버린다 (전투 첫 프레임부터 공격 타이머 시작)
      this.directTimer += dt;
      if (this.directTimer >= this.bossCfg.introSec) this.state = STATE_BATTLE;
    } else if (this.state === STATE_PHASE) {
      this.directTimer += dt;
      if (this.directTimer >= this.bossCfg.phaseShiftSec) {
        this.state = STATE_BATTLE;
        if (this.gimmickPending) {
          this.gimmickPending = false;
          this._fireGimmick();
        }
      }
    } else if (this.state === STATE_ASSAULT) {
      this.directTimer += dt;
      var sa = this.bossCfg.sideAssault;
      if (this.directTimer >= sa.exitSec + sa.enterSec) {
        this.posCol = this.assaultToCol;
        this.state = STATE_BATTLE;
        this._startGuard(sa.guardRingSec);
      }
    } else if (this.state === STATE_FINISH) {
      this.elapsed += dt;
      this.strikeTimer -= dt;
      if (this.strikeTimer <= 0) this._finishKill();
    } else if (this.state === STATE_SPAWN) {
      this.elapsed += dt;
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) this._spawn(this.waveIndex + 1);
    } else if (this.state === STATE_CLEAR || this.state === STATE_DEAD) {
      this.resultTimer -= dt;
      if (this.resultTimer <= 0) {
        if (this.state === STATE_CLEAR) {
          this.startStage((this.stageIndex + 1) % this.stages.length);
        } else {
          this.startStage(this.stageIndex);
        }
      }
    }
  };

  // 드로잉 중 궤적이 바뀔 때마다 호출 (nodes: 궤적 버퍼, len: 유효 길이)
  StageCombat.prototype.judgeStroke = function (nodes, len) {
    if (this.state !== STATE_BATTLE || this.gimmickWarn >= 0) return STROKE_IGNORED;

    var M = POF.PatternMatcher;
    // 보스: 궤적 순서 판정(정/역방향), 무리 대형: 순서 무관 판정
    var r = this.kind === KIND_BOSS
      ? M.progress(nodes, len, this.currentPattern())
      : M.progressSet(nodes, len, this.currentPattern());
    if (r === M.PROGRESS) return STROKE_PROGRESS;
    if (r === M.DEVIATE) {
      this._miss();
      return STROKE_MISS;
    }

    // 발톱 방어 성공: 타격·홀딩 없음, 적 체력 변화 없음
    if (this.guarding) {
      this._blockGuard();
      return STROKE_BLOCK;
    }

    // On-Reach: 마지막 노드 도달 즉시 타격 후 홀딩 대기
    this.strikeNode = nodes[0];
    this.heldPattern = this.currentPattern();
    this._applyHit();
    if (this.state === STATE_BATTLE) {
      this.holding = true;
      this.holdTimer = 0;
    }
    return STROKE_HIT;
  };

  // 목표 궤적 완성 전 릴리즈 (len: 릴리즈 시점 궤적 길이). 노드를 하나라도 거쳤으면 Miss.
  StageCombat.prototype.releaseStroke = function (len) {
    if (this.state !== STATE_BATTLE || this.gimmickWarn >= 0) return;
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

    var dmg = this.cfg.baseAttack;
    this.hp = round2(this.hp - dmg);
    if (this.hp < 0) this.hp = 0;
    this.bus.emit(E.PATTERN_HIT, dmg, this.strikeNode);
    this.bus.emit(E.MONSTER_HP, this.hp, this.maxHp);
    this.strikeTimer = this.cfg.strikeSec;

    if (this.hp <= 0) {
      // 처치: 타격 연출 동안 입력·적 공격 정지, 연출 후 처치 처리
      this.cancelHold();
      this.state = STATE_FINISH;
      return;
    }

    // 공격 딜레이 보상: 잔여 시간 가산, 등급 최대치 상한
    this.ringTimer += this.cfg.staggerAddSec;
    if (this.ringTimer > this.ringMax) this.ringTimer = this.ringMax;
  };

  StageCombat.prototype._finishKill = function () {
    this.strikeTimer = 0;
    this.bus.emit(E.MONSTER_KILLED, this.waveIndex);
    if (this.kind === KIND_BOSS) {
      this.state = STATE_CLEAR;
      this.resultTimer = this.cfg.resultDelaySec;
      this.bus.emit(E.STAGE_CLEARED, this.stageIndex, this.elapsed);
    } else {
      this.state = STATE_SPAWN;
      this.spawnTimer = this.stageCfg.spawnDelaySec;
    }
  };

  // 타격 연출 종료 후 생존한 적의 반응: 보스 페이즈 전환·위치 이동 / 무리 대형 재추첨
  StageCombat.prototype._react = function () {
    this.strikeTimer = 0;
    this.bus.emit(E.MONSTER_REACT);
    if (this.kind === KIND_BOSS) {
      var phase = this._calcPhase();
      if (phase !== this.phaseIndex) {
        this.phaseIndex = phase;
        this.shiftIndex = 0;
        // 새 페이즈는 원래 형태로 시작. 기믹 타격 횟수는 누적 유지하며, 이 타격도 센다 (조건 충족 시 연출 후 발동)
        this.bossXformed = false;
        this.bossXformIndex = -1;
        this.chainLeft = 0;
        this.gimmickWarn = -1;
        this.gimmickPending = this._addGimmickHit();
        // 모양이 강제로 바뀌므로 대비할 시간을 주도록 밧줄 공격 타이머 초기화 (2026-12-12 사용자 결정)
        this.ringTimer = this.ringMax;
        // 페이즈 전환 연출: 입력 잠금, 타이머 정지 (홀딩은 유지한 채 정지)
        this.state = STATE_PHASE;
        this.directTimer = 0;
        this.bus.emit(E.MONSTER_PATTERN, phase);
      } else if (this.chainLeft > 0) {
        this._chainHit();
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
    } else if (!this._countGimmickHit()) {
      // 기믹이 발동한 타격에서는 대형 재추첨을 건너뛴다 (반전만 보여주기)
      this._rollForm();
    }
  };

  // 반전 연격 구간의 타격 (flipChain): 타격마다 좌우 반전, 기믹 타격 횟수는 세지 않는다.
  // 보스: 구간이 끝나는 타격에서 원래 형태로 돌아온다. 무리: 남은 횟수만큼 반전 대형으로 즉시 이동한다.
  StageCombat.prototype._chainHit = function () {
    this.chainLeft--;
    if (this.kind === KIND_BOSS) {
      if (this.chainLeft > 0 || this.bossXformed) this._toggleBossXform();
      this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
      return;
    }
    this._swarmXform();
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
  StageCombat.prototype._countGimmickHit = function () {
    if (!this._addGimmickHit()) return false;
    this._fireGimmick();
    return true;
  };

  // 기믹 발동: 측면 강습 / 무리 대형 변환(즉시) / 보스 형태 변환 예고 시작
  StageCombat.prototype._fireGimmick = function () {
    var gm = this.gimmick;
    if (gm.type === 'sideAssault') {
      this._startSideAssault();
      return;
    }
    if (this.kind !== KIND_BOSS) {
      this._swarmXform();
      // 반전 연격(flipChain): 발동 후 chainHits 타격 동안 타격마다 다시 반전
      if (gm.type === 'flipChain') this.chainLeft = gm.chainHits;
      return;
    }
    this.gimmickWarn = 0;
    this.bus.emit(E.BOSS_GIMMICK_WARN, this.bossCfg.gimmickWarnSec);
  };

  // 측면 강습 시작: 가까운 쪽 가장자리로 빠져 반대편 위치로 이동한다.
  // 보스는 이탈·진입 연출 후 방어 시작, 무리는 즉시 반대편으로 돌진하고 방어 시작.
  StageCombat.prototype._startSideAssault = function () {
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
    this.bus.emit(E.SIDE_ASSAULT, this.assaultDir);
    if (this.kind === KIND_BOSS) {
      this.state = STATE_ASSAULT;
      this.directTimer = 0;
      return;
    }
    this.posCol = this.assaultToCol;
    this._startGuard(this.bossCfg.sideAssault.swarmGuardRingSec);
  };

  StageCombat.prototype._startGuard = function (ringSec) {
    this.guarding = true;
    this.ringTimer = ringSec < this.ringMax ? ringSec : this.ringMax;
    this.bus.emit(E.GUARD_START, this.assaultDir);
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
  };

  // 방어 성공: 적 체력 변화 없이 본래 궤적으로 복귀, 밧줄 최대치
  StageCombat.prototype._blockGuard = function () {
    this.ringTimer = this.ringMax;
    this.bus.emit(E.GUARD_BLOCK, this.guardNodes[1]);
    this._endGuard();
  };

  StageCombat.prototype._endGuard = function () {
    this.guarding = false;
    this.guardNodes = null;
    this.bus.emit(E.MONSTER_PATTERN, this.kind === KIND_BOSS ? this.phaseIndex : this.formIndex);
  };

  // 보스 예고 종료: 형태 변환 적용. 변환된 상태에서 다시 발동하면 원래대로 돌아온다
  // (좌우 반전 토글 / 90° 회전은 원래 형태에서 좌·우 무작위, 회전 상태에서는 역회전으로 복귀 — 180° 없음)
  // 평행이동 배치 중이면 화면의 궤적을 3x3 중심 기준으로 변환한 위치를 이어서 쓴다 (프레임 위치 유지).
  // 반전 연격(flipChain)은 반전과 함께 연격 구간(chainHits 타격)을 시작한다.
  StageCombat.prototype._applyGimmick = function () {
    this.gimmickWarn = -1;
    this._toggleBossXform();
    if (this.gimmick.type === 'flipChain') this.chainLeft = this.gimmick.chainHits;
    // 모양이 강제로 바뀌므로 대비할 시간을 주도록 밧줄 공격 타이머 초기화 (2026-12-12 사용자 결정)
    this.ringTimer = this.ringMax;
    this.bus.emit(E.MONSTER_PATTERN, this.phaseIndex);
  };

  // 보스 형태 변환 토글 (원래 형태 <-> 변환 형태). 평행이동 배치 중이면 화면의 궤적을 변환한 위치를 이어서 쓴다.
  StageCombat.prototype._toggleBossXform = function () {
    var names = this._bossXformNames[this.stageIndex];
    var cur = this.basePattern();
    var name;
    if (this.bossXformed) {
      name = POF.FormationGen.XFORM_INVERSE[names[this.bossXformIndex]];
      this.bossXformed = false;
      this.bossXformIndex = -1;
    } else {
      var xi = names.length > 1 ? (this.random() * names.length) | 0 : 0;
      name = names[xi];
      this.bossXformed = true;
      this.bossXformIndex = xi;
    }
    var sh = this._shifts();
    if (sh) this.shiftIndex = findXformed(sh.nodes, cur, POF.FormationGen.XFORMS[name]);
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

  // 오입력 페널티: 하트 차감 대신 밧줄 공격 타이머를 태운다 (2026-12-12 사용자 결정, 기획서 4.1은 하트 1.0)
  // 0까지 타면 다음 update에서 적 공격이 즉시 발동한다.
  StageCombat.prototype._miss = function () {
    var burn = this.cfg.missRopeBurnSec;
    this.ringTimer -= burn;
    if (this.ringTimer < 0) this.ringTimer = 0;
    this.bus.emit(E.PATTERN_MISS, burn);
  };

  StageCombat.prototype._damagePlayer = function (amount) {
    this.playerHp = round2(this.playerHp - amount);
    if (this.playerHp < 0) this.playerHp = 0;
    this.bus.emit(E.PLAYER_HP, this.playerHp, this.cfg.playerMaxHp);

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
        this.state !== STATE_INTRO && this.state !== STATE_PHASE && this.state !== STATE_ASSAULT) return;
    this._spawn(this.waveCount - 1);
  };

  POF.StageCombat = StageCombat;
})(window.POF = window.POF || {});
