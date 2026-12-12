// 무리 대형 무작위 생성 (기획서 6.1)
// - 로드 시 3x3 노드 조합 중 "다른 노드를 밟지 않고 이을 수 있는" 대형만 미리 계산하고 모양 종류별로 분류한다.
//   (중간 노드 자동 포함 규칙: 두 노드 사이 직선 위의 노드가 대형에 없으면 이을 수 없다)
// - 추첨: 종류를 가중치로 뽑은 뒤 종류 안에서 균등 추첨. 직전 대형은 제외할 수 있다.
// - 런타임 추첨은 미리 만든 배열의 인덱스만 다루므로 객체를 생성하지 않는다.
// 의존: PatternGrid.middleOf
(function (POF) {
  'use strict';

  // 형태 변환 기믹 노드 변환표 (인덱스 = 노드 번호, 숫자패드 배치). 보스 궤적과 무리 대형이 함께 쓴다.
  var XFORMS = {
    flipH: [0, 3, 2, 1, 6, 5, 4, 9, 8, 7], // 좌우 반전: 1<->3, 4<->6, 7<->9
    rotCW: [0, 7, 4, 1, 8, 5, 2, 9, 6, 3],  // 화면 기준 시계 방향 90° 회전: 7->9->3->1->7, 8->6->2->4->8
    rotCCW: [0, 3, 6, 9, 2, 5, 8, 1, 4, 7]  // 반시계 방향 90° 회전 (rotCW의 역변환)
  };

  // 기믹 종류별 변환표 이름 목록 (발동 시 하나를 고른다) / 변환표별 역변환 (원래 형태로 되돌릴 때)
  // rotate90: 좌/우 90° 중 무작위 (180°는 정/역방향 대칭 무효화 때문에 쓰지 않는다, 기획서 6.3)
  var GIMMICK_XFORMS = {
    flipH: ['flipH'],
    flipChain: ['flipH'], // 반전 연격: 좌우 반전을 여러 타격에 걸쳐 연속으로 (4스테이지)
    rotate90: ['rotCW', 'rotCCW']
  };
  var XFORM_INVERSE = {
    flipH: 'flipH',
    rotCW: 'rotCCW',
    rotCCW: 'rotCW'
  };

  function col(n) { return (n - 1) % 3; }
  function row(n) { return ((n - 1) / 3) | 0; }

  // 가로·세로·대각 이웃 칸
  function adjacent(a, b) {
    return Math.abs(col(a) - col(b)) <= 1 && Math.abs(row(a) - row(b)) <= 1;
  }

  function contains(set, n) {
    for (var i = 0; i < set.length; i++) {
      if (set[i] === n) return true;
    }
    return false;
  }

  // set의 노드를 순서대로 모두 이을 수 있는 순열이 있는지 검사한다.
  // stepOk(a, b, set): 한 구간 a -> b 허용 여부
  function existsOrder(set, stepOk) {
    var used = new Uint8Array(set.length);
    function dfs(prev, depth) {
      if (depth === set.length) return true;
      for (var i = 0; i < set.length; i++) {
        if (used[i]) continue;
        if (prev !== 0 && !stepOk(prev, set[i], set)) continue;
        used[i] = 1;
        if (dfs(set[i], depth + 1)) return true;
        used[i] = 0;
      }
      return false;
    }
    return dfs(0, 0);
  }

  // 구간 사이 중간 노드가 없거나 대형에 포함됨 (빈 노드를 밟지 않음)
  function stepNoEmpty(a, b, set) {
    var m = POF.PatternGrid.middleOf(a, b);
    return m === 0 || contains(set, m);
  }

  function stepAdjacent(a, b) {
    return adjacent(a, b);
  }

  function connectable(set) {
    return existsOrder(set, stepNoEmpty);
  }

  // 이웃 칸으로만 잇는 순서 중 pathOk(order)를 만족하는 것이 있는지 검사 (로드 시 전용, 할당 허용)
  function anyAdjacentOrder(set, pathOk) {
    var order = [];
    var used = new Uint8Array(set.length);
    function dfs() {
      if (order.length === set.length) return pathOk(order);
      for (var i = 0; i < set.length; i++) {
        if (used[i]) continue;
        if (order.length > 0 && !adjacent(order[order.length - 1], set[i])) continue;
        used[i] = 1;
        order.push(set[i]);
        if (dfs()) return true;
        order.pop();
        used[i] = 0;
      }
      return false;
    }
    return dfs();
  }

  // 계단 지그재그: 서로 수직인 두 방향(둘 다 가로·세로 또는 둘 다 대각)을 번갈아 밟는 순서
  function alternatingTwoDirs(order) {
    if (order.length < 3) return false;
    var ac = col(order[1]) - col(order[0]), ar = row(order[1]) - row(order[0]);
    var bc = col(order[2]) - col(order[1]), br = row(order[2]) - row(order[1]);
    if (ac * bc + ar * br !== 0) return false;              // 수직
    if ((ac * ar === 0) !== (bc * br === 0)) return false;  // 같은 종류 (가로세로 / 대각)
    for (var i = 1; i < order.length; i++) {
      var dc = col(order[i]) - col(order[i - 1]);
      var dr = row(order[i]) - row(order[i - 1]);
      var odd = (i - 1) % 2 === 1;
      if (dc !== (odd ? bc : ac) || dr !== (odd ? br : ar)) return false;
    }
    return true;
  }

  function isZigzag(set) {
    return anyAdjacentOrder(set, alternatingTwoDirs);
  }

  // set에서 노드 1개를 뺀 부분 대형 중 test를 만족하는 것이 있는지
  function anySubsetMinusOne(set, test) {
    for (var skip = 0; skip < set.length; skip++) {
      var sub = [];
      for (var i = 0; i < set.length; i++) {
        if (i !== skip) sub.push(set[i]);
      }
      if (test(sub)) return true;
    }
    return false;
  }

  var BLOCKS = [[1, 2, 4, 5], [2, 3, 5, 6], [4, 5, 7, 8], [5, 6, 8, 9]];
  var DIAGONALS = [[1, 5, 9], [3, 5, 7]];

  function containsAll(set, part) {
    for (var i = 0; i < part.length; i++) {
      if (!contains(set, part[i])) return false;
    }
    return true;
  }

  // 모양 판별기. 대형은 설정 목록 순서대로 처음 맞는 종류에 속한다.
  var CLASSIFIERS = {
    // 직선: 모든 노드가 한 직선 위 (3노드 기준 가로 3 / 세로 3 / 대각 2)
    line: function (set) {
      if (set.length < 3) return false;
      var dc = col(set[1]) - col(set[0]);
      var dr = row(set[1]) - row(set[0]);
      for (var i = 2; i < set.length; i++) {
        var ec = col(set[i]) - col(set[0]);
        var er = row(set[i]) - row(set[0]);
        if (dc * er - dr * ec !== 0) return false;
      }
      return true;
    },
    // 꺾임: 이웃 칸으로만 이어지는 대형
    bend: function (set) {
      return existsOrder(set, stepAdjacent);
    },
    // 도약: 이을 수 있는 나머지 전부 (이웃이 아닌 칸으로 건너뛰는 구간 포함)
    jump: function () {
      return true;
    },
    // 네모: 2x2 블록을 포함
    square: function (set) {
      for (var i = 0; i < BLOCKS.length; i++) {
        if (containsAll(set, BLOCKS[i])) return true;
      }
      return false;
    },
    // 붙은 블록: 가로·세로 이웃만으로 모두 맞붙음 (대각으로만 닿는 노드 없음)
    orth: function (set) {
      var seen = new Uint8Array(set.length);
      var stack = [0];
      var count = 1;
      seen[0] = 1;
      while (stack.length > 0) {
        var a = set[stack.pop()];
        for (var i = 0; i < set.length; i++) {
          if (seen[i]) continue;
          if (Math.abs(col(a) - col(set[i])) + Math.abs(row(a) - row(set[i])) === 1) {
            seen[i] = 1;
            count++;
            stack.push(i);
          }
        }
      }
      return count === set.length;
    },
    // 계단 지그재그 (4노드: S·Z자, 5노드: 계단)
    zigzag: isZigzag,
    // 지그재그 포함: 노드 1개를 빼면 계단 지그재그가 되는 대형
    zigzagPart: function (set) {
      return set.length >= 4 && anySubsetMinusOne(set, isZigzag);
    },
    // 대각 베기: 가운데를 관통하는 대각선(1-5-9 또는 3-5-7) 포함 + 이웃 칸으로만 이어짐
    // (1-3-5-7처럼 5번을 되짚어 지나야 하는 대형은 제외)
    diagSlash: function (set) {
      return (containsAll(set, DIAGONALS[0]) || containsAll(set, DIAGONALS[1])) && existsOrder(set, stepAdjacent);
    }
  };

  // size개 노드 조합 중 이을 수 있는 대형 전체 (노드 오름차순)
  function enumerate(size) {
    var out = [];
    var cur = [];
    function rec(start) {
      if (cur.length === size) {
        var set = cur.slice();
        if (connectable(set)) out.push(set);
        return;
      }
      for (var n = start; n <= 9; n++) {
        cur.push(n);
        rec(n + 1);
        cur.pop();
      }
    }
    rec(1);
    return out;
  }

  // 대형 프로필 생성 (로드 시 1회). shapes 목록의 어느 종류에도 맞지 않는 대형은 프로필에서 제외된다.
  // cfg: { size, stayProb: [...], shapes: [{ shape, label, weight }, ...], exclude: [모양, ...] (선택) }
  //   exclude에 적힌 모양에 맞는 대형은 제외한다 (예: 강습·암살에서 중갑 전용 네모 제외)
  // xform: 기믹 종류 이름 (선택, GIMMICK_XFORMS 키, 예: 'flipH' / 'rotate90'). 주면 변환표 중 하나라도 변환해도 같은
  //   대칭 대형을 제외하고 (기획서 6.4) profile.xformMaps[변환표][sets 인덱스] = 변환된 대형의 sets 인덱스를 만든다.
  //   profile.xformMap은 첫 변환표의 대응표 (변환표가 1개인 좌우 반전용).
  // 반환: { sets, setShape, pools(종류별 sets 인덱스 목록), weights, labels, stayProb }
  function createProfile(cfg, xform) {
    var shapes = cfg.shapes;
    var tables = [];
    if (xform) {
      var names = GIMMICK_XFORMS[xform];
      if (!names) throw new Error('FormationGen: 알 수 없는 기믹 변환 ' + xform);
      for (var t = 0; t < names.length; t++) tables.push(XFORMS[names[t]]);
    }
    var excludes = cfg.exclude || [];
    var all = enumerate(cfg.size);
    var profile = {
      sets: [],
      setShape: [],
      pools: [],
      weights: [],
      labels: [],
      stayProb: cfg.stayProb
    };
    var i;
    for (i = 0; i < excludes.length; i++) {
      if (!CLASSIFIERS[excludes[i]]) throw new Error('FormationGen: 알 수 없는 모양 ' + excludes[i]);
    }
    for (i = 0; i < shapes.length; i++) {
      if (!CLASSIFIERS[shapes[i].shape]) throw new Error('FormationGen: 알 수 없는 모양 ' + shapes[i].shape);
      profile.pools.push([]);
      profile.weights.push(shapes[i].weight);
      profile.labels.push(shapes[i].label);
    }
    for (var s = 0; s < all.length; s++) {
      var excluded = false;
      for (i = 0; i < excludes.length; i++) {
        if (CLASSIFIERS[excludes[i]](all[s])) excluded = true;
      }
      for (i = 0; i < tables.length; i++) {
        if (setKey(transform(all[s], tables[i])) === setKey(all[s])) excluded = true; // 대칭 대형
      }
      if (excluded) continue;
      for (i = 0; i < shapes.length; i++) {
        if (CLASSIFIERS[shapes[i].shape](all[s])) {
          profile.pools[i].push(profile.sets.length);
          profile.sets.push(all[s]);
          profile.setShape.push(i);
          break;
        }
      }
    }
    profile.xformMap = null;
    profile.xformMaps = null;
    if (tables.length > 0) {
      var index = {};
      for (s = 0; s < profile.sets.length; s++) index[setKey(profile.sets[s])] = s;
      profile.xformMaps = [];
      for (i = 0; i < tables.length; i++) {
        var map = new Int16Array(profile.sets.length);
        for (s = 0; s < profile.sets.length; s++) {
          var to = index[setKey(transform(profile.sets[s], tables[i]))];
          if (to === undefined) throw new Error('FormationGen: 변환된 대형이 프로필에 없음 ' + profile.sets[s].join('-'));
          map[s] = to;
        }
        profile.xformMaps.push(map);
      }
      profile.xformMap = profile.xformMaps[0];
    }
    return profile;
  }

  function transform(set, table) {
    var out = [];
    for (var i = 0; i < set.length; i++) out.push(table[set[i]]);
    return out;
  }

  // 노드 순서와 무관한 대형 키 (로드 시 전용)
  function setKey(set) {
    return set.slice().sort().join(',');
  }

  // 대형 추첨. exclude: 제외할 sets 인덱스 (-1이면 제외 없음). 반환: sets 인덱스
  // random 호출 순서: 종류 1회, 종류 안 인덱스 1회
  function pick(profile, random, exclude) {
    var weights = profile.weights;
    var pools = profile.pools;
    var total = 0;
    var i;
    for (i = 0; i < pools.length; i++) {
      if (usableCount(pools[i], exclude) > 0) total += weights[i];
    }
    var r = random() * total;
    var shape = -1;
    for (i = 0; i < pools.length; i++) {
      if (usableCount(pools[i], exclude) === 0) continue;
      shape = i;
      r -= weights[i];
      if (r < 0) break;
    }
    var pool = pools[shape];
    var k = (random() * usableCount(pool, exclude)) | 0;
    for (i = 0; i < pool.length; i++) {
      if (pool[i] === exclude) continue;
      if (k === 0) return pool[i];
      k--;
    }
    return pool[pool.length - 1];
  }

  function usableCount(pool, exclude) {
    var n = pool.length;
    if (exclude >= 0) {
      for (var i = 0; i < pool.length; i++) {
        if (pool[i] === exclude) return n - 1;
      }
    }
    return n;
  }

  POF.FormationGen = {
    XFORMS: XFORMS,
    GIMMICK_XFORMS: GIMMICK_XFORMS,
    XFORM_INVERSE: XFORM_INVERSE,
    connectable: connectable,
    enumerate: enumerate,
    createProfile: createProfile,
    pick: pick
  };
})(window.POF = window.POF || {});
