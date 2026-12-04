/* 暴力摩托 安卓版增强模块：余额修改 / 虚拟按键编辑 / 按键震动
 * 纯前端注入，不改动游戏本体逻辑。配置存 localStorage。 */
(function () {
  'use strict';
  if (window.__MOTO_MODS__) return;
  window.__MOTO_MODS__ = true;

  var LS = window.localStorage;
  var CFG_KEY = 'moto.mods.config.v1';
  var defaultCfg = {
    padScale: 1,        // 按键缩放 0.6 ~ 2.0
    padOpacity: 0.85,   // 按键透明度 0.2 ~ 1
    vibration: 18,      // 震动毫秒，0 关闭
    positions: {}       // 每个按键的自定义 {x,y} 百分比
  };
  var cfg = loadCfg();

  function loadCfg() {
    try {
      var raw = LS.getItem(CFG_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      var c = {};
      c.padScale = num(parsed.padScale, defaultCfg.padScale);
      c.padOpacity = num(parsed.padOpacity, defaultCfg.padOpacity);
      c.vibration = num(parsed.vibration, defaultCfg.vibration);
      c.positions = parsed.positions && typeof parsed.positions === 'object' ? parsed.positions : {};
      return c;
    } catch (e) { return JSON.parse(JSON.stringify(defaultCfg)); }
  }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function saveCfg() { try { LS.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }

  // ---------- 余额修改 ----------
  function detectMode() {
    // NYC 战役优先（默认模式），经典模式靠 URL ?classic=1
    var isClassic = /[?&]classic=1/.test(location.search);
    return isClassic ? 'classic' : 'nyc';
  }
  function readBalance() {
    var mode = detectMode();
    try {
      if (mode === 'nyc') {
        var raw = LS.getItem('moto.nyc.campaign.v1');
        if (!raw) return { mode: mode, value: null, note: '尚无长岛市存档' };
        var p = JSON.parse(raw);
        return { mode: mode, value: p.wallet, note: '长岛市余额（点）' };
      } else {
        var c = LS.getItem('roadrash.pc.biggame.v1');
        if (!c) return { mode: mode, value: null, note: '尚无经典模式存档' };
        var car = JSON.parse(c);
        return { mode: mode, value: car.cash, note: '经典模式现金' };
      }
    } catch (e) { return { mode: mode, value: null, note: '读取失败：' + e.message }; }
  }
  function writeBalance(value) {
    var mode = detectMode();
    var n = Math.floor(Number(value));
    if (!isFinite(n) || n < 0 || n > 9007199254740991) return '请输入 0 到 9e15 之间的整数';
    try {
      if (mode === 'nyc') {
        var raw = LS.getItem('moto.nyc.campaign.v1');
        if (!raw) return '请先进入一次长岛市模式生成存档';
        var p = JSON.parse(raw);
        p.wallet = n;
        LS.setItem('moto.nyc.campaign.v1', JSON.stringify(p));
      } else {
        var c = LS.getItem('roadrash.pc.biggame.v1');
        if (!c) return '请先进入一次经典模式生成存档';
        var car = JSON.parse(c);
        car.cash = n;
        LS.setItem('roadrash.pc.biggame.v1', JSON.stringify(car));
      }
      return null;
    } catch (e) { return '写入失败：' + e.message; }
  }

  // ---------- 虚拟按键 ----------
  function padButtons() {
    return Array.prototype.slice.call(document.querySelectorAll('.touch-controls [data-control]'));
  }
  function applyPad() {
    padButtons().forEach(function (b) {
      var key = b.getAttribute('data-control');
      b.style.setProperty('--pad-scale', cfg.padScale);
      b.style.opacity = cfg.padOpacity;
      // 尺寸：原始 54px 基准 * 缩放
      var base = 54 * cfg.padScale;
      b.style.height = base + 'px';
      b.style.minWidth = base + 'px';
      var pos = cfg.positions[key];
      if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
        b.style.position = 'fixed';
        b.style.left = pos.x + '%';
        b.style.top = pos.y + '%';
        b.style.zIndex = 999;
      }
    });
  }

  function enableEditing(on) {
    var btns = padButtons();
    editing = on;
    btns.forEach(function (b) {
      b.classList.toggle('mods-editing', !!on);
      if (on) {
        b.setAttribute('data-mods-key', b.getAttribute('data-control'));
        attachDrag(b);
      } else {
        detachDrag(b);
      }
    });
    var hint = document.getElementById('mods-edit-hint');
    if (hint) hint.textContent = on ? '编辑中：拖动按键到想要的位置，然后用面板调整大小/透明度。' : '';
  }

  var editing = false, dragState = null;
  function attachDrag(b) {
    if (b.__modsDrag) return;
    function down(e) {
      if (!editing) return;
      e.preventDefault();
      var r = b.getBoundingClientRect();
      dragState = { el: b, dx: e.clientX - r.left, dy: e.clientY - r.top };
      b.setPointerCapture && b.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!dragState || dragState.el !== b) return;
      e.preventDefault();
      var x = e.clientX - dragState.dx, y = e.clientY - dragState.dy;
      b.style.position = 'fixed';
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      b.style.right = 'auto';
      b.style.bottom = 'auto';
      b.style.margin = '0';
      b.style.zIndex = 1000;
    }
    function up(e) {
      if (!dragState || dragState.el !== b) return;
      var r = b.getBoundingClientRect();
      var key = b.getAttribute('data-control');
      cfg.positions[key] = {
        x: +(r.left / window.innerWidth * 100).toFixed(2),
        y: +(r.top / window.innerHeight * 100).toFixed(2)
      };
      saveCfg();
      // 重新按比例定位，避免屏幕旋转后错位
      b.style.left = cfg.positions[key].x + '%';
      b.style.top = cfg.positions[key].y + '%';
      dragState = null;
    }
    b.addEventListener('pointerdown', down, true);
    b.addEventListener('pointermove', move, true);
    b.addEventListener('pointerup', up, true);
    b.addEventListener('pointercancel', up, true);
    b.__modsDrag = { down: down, move: move, up: up };
  }
  function detachDrag(b) {
    if (!b.__modsDrag) return;
    b.removeEventListener('pointerdown', b.__modsDrag.down, true);
    b.removeEventListener('pointermove', b.__modsDrag.move, true);
    b.removeEventListener('pointerup', b.__modsDrag.up, true);
    b.removeEventListener('pointercancel', b.__modsDrag.up, true);
    b.__modsDrag = null;
  }

  // ---------- 震动 ----------
  function vibrate() {
    if (!cfg.vibration || cfg.vibration <= 0) return;
    // 优先用原生桥接（可靠），否则回退到 WebView 的 navigator.vibrate
    try {
      if (window.MotoVibrator && typeof window.MotoVibrator.vibrate === 'function') {
        window.MotoVibrator.vibrate(cfg.vibration);
        return;
      }
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(cfg.vibration); } catch (e) {}
  }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('.touch-controls [data-control]')) vibrate();
  }, true);

  // ---------- UI ----------
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'style') n.setAttribute('style', attrs[k]);
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (children) children.forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  var panel, balanceInput, balanceNote, scaleRange, scaleVal, opacityRange, opacityVal, vibRange, vibVal;

  function buildUI() {
    var ball = el('div', {
      id: 'mods-ball',
      style: 'position:fixed;right:10px;top:10px;z-index:2147483000;width:44px;height:44px;' +
        'border-radius:50%;background:#ffa952;color:#111;font:bold 20px/44px system-ui;text-align:center;' +
        'box-shadow:0 2px 10px #0008;cursor:pointer;user-select:none;touch-action:none;'
    }, []);
    ball.textContent = '⚙';
    document.body.appendChild(ball);

    panel = el('div', {
      id: 'mods-panel',
      style: 'position:fixed;right:10px;top:62px;z-index:2147483000;width:min(90vw,340px);' +
        'max-height:80vh;overflow:auto;background:#1b2128ee;color:#edf1f2;border:1px solid #3a4450;' +
        'border-radius:12px;padding:16px;font:14px/1.6 system-ui;box-shadow:0 6px 30px #000a;display:none;'
    }, []);
    document.body.appendChild(panel);

    var title = el('div', { text: '游戏增强面板', style: 'font-size:17px;font-weight:bold;margin-bottom:12px;color:#ffa952;' });
    panel.appendChild(title);

    // ---- 余额 ----
    var b = readBalance();
    var sec1 = el('div', { style: 'border-top:1px solid #39424d;padding-top:12px;margin-top:8px;' });
    sec1.appendChild(el('div', { text: '① 余额修改器', style: 'font-weight:bold;margin-bottom:6px;' }));
    balanceNote = el('div', { text: b.note + (b.value === null ? '' : '：' + b.value), style: 'font-size:12px;color:#b9c2cc;margin-bottom:8px;' });
    sec1.appendChild(balanceNote);
    balanceInput = el('input', {
      type: 'number', min: '0', step: '1', placeholder: '输入新余额',
      value: b.value === null ? '' : String(b.value),
      style: 'width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #46515e;background:#11161b;color:#fff;'
    });
    sec1.appendChild(balanceInput);
    var modeHint = el('div', { text: '当前模式：' + (b.mode === 'nyc' ? '长岛市战役' : '经典模式') + '（切换模式需在游戏主菜单操作）', style: 'font-size:11px;color:#8e9aa7;margin:6px 0;' });
    sec1.appendChild(modeHint);
    var setBtn = el('button', { text: '写入余额并刷新', style: btnStyle() });
    setBtn.onclick = function () {
      var err = writeBalance(balanceInput.value);
      if (err) { alert(err); return; }
      location.reload();
    };
    sec1.appendChild(setBtn);
    panel.appendChild(sec1);

    // ---- 虚拟按键 ----
    var sec2 = el('div', { style: 'border-top:1px solid #39424d;padding-top:12px;margin-top:12px;' });
    sec2.appendChild(el('div', { text: '② 虚拟按键编辑', style: 'font-weight:bold;margin-bottom:6px;' }));
    var editBtn = el('button', { text: '开启按键编辑', style: btnStyle() });
    editBtn.onclick = function () {
      editing = !editing;
      enableEditing(editing);
      editBtn.textContent = editing ? '完成编辑' : '开启按键编辑';
    };
    sec2.appendChild(editBtn);
    var hint = el('div', { id: 'mods-edit-hint', style: 'font-size:11px;color:#8e9aa7;margin:6px 0;' });
    sec2.appendChild(hint);

    scaleRange = el('input', { type: 'range', min: '0.6', max: '2', step: '0.05', value: String(cfg.padScale), style: 'width:100%;' });
    scaleVal = el('span', { text: cfg.padScale.toFixed(2) + '×' });
    sec2.appendChild(row('按键大小', scaleRange, scaleVal));
    scaleRange.oninput = function () {
      cfg.padScale = Number(scaleRange.value);
      scaleVal.textContent = cfg.padScale.toFixed(2) + '×';
      applyPad(); saveCfg();
    };

    opacityRange = el('input', { type: 'range', min: '0.2', max: '1', step: '0.05', value: String(cfg.padOpacity), style: 'width:100%;' });
    opacityVal = el('span', { text: Math.round(cfg.padOpacity * 100) + '%' });
    sec2.appendChild(row('透明度', opacityRange, opacityVal));
    opacityRange.oninput = function () {
      cfg.padOpacity = Number(opacityRange.value);
      opacityVal.textContent = Math.round(cfg.padOpacity * 100) + '%';
      applyPad(); saveCfg();
    };

    var resetBtn = el('button', { text: '恢复按键默认布局', style: btnStyle('#7a4b3a') });
    resetBtn.onclick = function () {
      cfg.positions = {};
      cfg.padScale = defaultCfg.padScale;
      cfg.padOpacity = defaultCfg.padOpacity;
      saveCfg();
      padButtons().forEach(function (b) {
        ['left', 'top', 'right', 'bottom', 'position', 'z-index', 'margin', 'opacity'].forEach(function (p) { b.style.removeProperty(p); });
      });
      scaleRange.value = String(cfg.padScale); scaleVal.textContent = cfg.padScale.toFixed(2) + '×';
      opacityRange.value = String(cfg.padOpacity); opacityVal.textContent = Math.round(cfg.padOpacity * 100) + '%';
    };
    sec2.appendChild(resetBtn);
    panel.appendChild(sec2);

    // ---- 震动 ----
    var sec3 = el('div', { style: 'border-top:1px solid #39424d;padding-top:12px;margin-top:12px;' });
    sec3.appendChild(el('div', { text: '③ 虚拟按键震动', style: 'font-weight:bold;margin-bottom:6px;' }));
    vibRange = el('input', { type: 'range', min: '0', max: '80', step: '5', value: String(cfg.vibration), style: 'width:100%;' });
    vibVal = el('span', { text: cfg.vibration ? cfg.vibration + ' ms' : '关闭' });
    sec3.appendChild(row('震动时长', vibRange, vibVal));
    vibRange.oninput = function () {
      cfg.vibration = Number(vibRange.value);
      vibVal.textContent = cfg.vibration ? cfg.vibration + ' ms' : '关闭';
      saveCfg();
    };
    var testBtn = el('button', { text: '测试震动', style: btnStyle() });
    testBtn.onclick = function () {
      var old = cfg.vibration; cfg.vibration = old || 30; vibrate(); cfg.vibration = old;
    };
    sec3.appendChild(testBtn);
    sec3.appendChild(el('div', { text: '（需手机支持震动，且系统未静音）', style: 'font-size:11px;color:#8e9aa7;margin-top:6px;' }));
    panel.appendChild(sec3);

    ball.addEventListener('click', function () {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
    // 拖动悬浮球
    var bs = null;
    ball.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      var r = ball.getBoundingClientRect();
      bs = { x: e.clientX - r.left, y: e.clientY - r.top };
      ball.setPointerCapture && ball.setPointerCapture(e.pointerId);
    });
    ball.addEventListener('pointermove', function (e) {
      if (!bs) return;
      ball.style.right = 'auto';
      ball.style.left = (e.clientX - bs.x) + 'px';
      ball.style.top = (e.clientY - bs.y) + 'px';
    });
    ball.addEventListener('pointerup', function () { bs = null; });
  }

  function btnStyle(bg) {
    return 'display:block;width:100%;padding:9px;margin-top:8px;border:0;border-radius:6px;' +
      'background:' + (bg || '#ffa952') + ';color:#111;font-weight:bold;cursor:pointer;';
  }
  function row(label, input, val) {
    return el('div', { style: 'margin:8px 0;' }, [
      el('div', { style: 'display:flex;justify-content:space-between;font-size:12px;color:#c4cdd6;' }, [
        el('span', { text: label }), val
      ]), input
    ]);
  }

  function init() {
    buildUI();
    // 游戏按键是静态 DOM，页面就绪即可应用
    applyPad();
    // 有些按键样式晚加载，延迟再应用一次
    setTimeout(applyPad, 1200);
    window.addEventListener('resize', applyPad);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
