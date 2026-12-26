/* 삼둥3합 무료 레시피 자료실 — app.js (의존성 0, 상대경로만 사용) */
(function () {
  'use strict';

  var DATA = window.S3HAP_HUB || { site: {}, episodes: [] };
  var SITE = DATA.site || {};
  var EPS = (DATA.episodes || []).slice().sort(function (a, b) { return a.no - b.no; });
  var BY_NO = {};
  EPS.forEach(function (e) { BY_NO[e.no] = e; });

  var state = { sort: 'desc', q: '', open: null, lastFocus: null };

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ───── 빠른 번호 칩 ───── */
  function renderChips() {
    var latest = EPS.slice().sort(function (a, b) { return b.no - a.no; }).slice(0, 5);
    $('quickChips').innerHTML = latest.map(function (e) {
      return '<a class="chip" href="#' + pad2(e.no) + '" data-no="' + e.no + '"><b>#' + pad2(e.no) + '</b>' + esc(e.dish) + '</a>';
    }).join('');
  }

  /* ───── 목록 렌더 ───── */
  function haystack(e) {
    var parts = [e.dish, e.name, e.tagline, e.category, '#' + e.no, e.no + '번'];
    (e.ingredients.main || []).forEach(function (x) { parts.push(x.n); });
    (e.ingredients.sauce || []).forEach(function (x) { parts.push(x.n); });
    return norm(parts.join(' '));
  }
  function renderGrid() {
    var q = norm(state.q);
    var list = EPS.filter(function (e) { return !q || haystack(e).indexOf(q) >= 0; })
      .sort(function (a, b) { return state.sort === 'desc' ? b.no - a.no : a.no - b.no; });

    $('grid').innerHTML = list.map(function (e) {
      return '' +
        '<a class="card" href="#' + pad2(e.no) + '" data-no="' + e.no + '" aria-label="#' + pad2(e.no) + ' ' + esc(e.dish) + ' 레시피 열기">' +
          '<div class="card-img">' +
            '<img loading="lazy" src="' + esc(e.image) + '" alt="' + esc(e.dish) + ' 완성 사진" width="900" height="900">' +
            '<span class="no-badge">#' + pad2(e.no) + '</span>' +
            '<span class="cat-tag">' + esc(e.category) + '</span>' +
          '</div>' +
          '<div class="card-body">' +
            '<span class="card-dish">' + esc(e.dish) + '</span>' +
            '<span class="card-tag">' + esc(e.tagline) + '</span>' +
            '<span class="card-meta">⏱ ' + esc(e.time) + '분 · ' + esc(e.servings) + '인분</span>' +
          '</div>' +
        '</a>';
    }).join('');

    $('countNum').textContent = list.length;
    $('empty').hidden = list.length > 0;
  }

  /* ───── 검색 ───── */
  function setMsg(text, ok) {
    var el = $('searchMsg');
    el.textContent = text || '';
    el.className = 'search-msg' + (ok ? ' ok' : '');
    document.querySelector('.searchbox').classList.toggle('err', !!text && !ok);
  }
  function submitSearch() {
    var raw = $('noInput').value.trim();
    if (!raw) { setMsg('번호를 입력해 주세요. (1~24)', false); $('noInput').focus(); return; }
    var m = raw.match(/\d+/);
    if (!m) { setMsg('숫자로 된 번호만 입력할 수 있어요. (예: 24)', false); $('noInput').select(); return; }
    var no = parseInt(m[0], 10);
    if (!BY_NO[no]) {
      setMsg('아직 등록되지 않은 번호예요. 아래 목록에서 골라 주세요!', false);
      $('noInput').select();
      return;
    }
    setMsg('', false);
    $('noInput').value = '';
    $('noInput').blur();
    openDetail(no, true);
  }

  /* ───── 상세 렌더 ───── */
  function ingHTML(arr) {
    return (arr || []).map(function (x) {
      return '<li><span class="iname">' + esc(x.n) + '</span><span class="iamt">' + esc(x.amount) + '</span></li>';
    }).join('');
  }
  function fillDetail(e) {
    $('dImg').src = e.image;
    $('dImg').alt = e.dish + ' 완성 사진';
    $('dNo').textContent = '#' + pad2(e.no);
    $('dCat').textContent = e.category;
    $('dDish').textContent = e.dish;
    $('dName').textContent = e.name;

    $('dMeta').innerHTML =
      '<span class="meta-pill">⏱ <b>' + esc(e.time) + '분</b></span>' +
      '<span class="meta-pill">🍽 <b>' + esc(e.servings) + '인분</b></span>' +
      '<span class="meta-pill">📂 <b>' + esc(e.category) + '</b></span>';
    $('dTagline').textContent = e.tagline ? '“' + e.tagline + '”' : '';
    $('dTagline').hidden = !e.tagline;

    $('dServNote').textContent = e.servings + '인분 기준';
    $('dIngMain').innerHTML = ingHTML(e.ingredients.main);
    var sauce = e.ingredients.sauce || [];
    $('dIngSauce').innerHTML = ingHTML(sauce);
    $('dSauceGroup').hidden = sauce.length === 0;

    $('dSteps').innerHTML = (e.steps || []).map(function (s) {
      return '<li>' +
        '<div class="st-title">' + esc(s.title) +
          (s.timerMin ? '<span class="st-timer">⏱ ' + esc(s.timerMin) + '분</span>' : '') +
        '</div>' +
        '<p class="st-desc">' + esc(s.desc) + '</p>' +
      '</li>';
    }).join('');

    if (e.shorts) {
      $('dShorts').hidden = false;
      $('dShorts').href = e.shorts;
      $('dNoShorts').hidden = true;
    } else {
      $('dShorts').hidden = true;
      $('dNoShorts').hidden = false;
    }

    if (e.shop && e.shop.url) {
      $('dShop').hidden = false;
      $('dShop').href = e.shop.url;
      $('dShopName').hidden = false;
      $('dShopName').textContent = '쌈둥하우스 · ' + e.shop.name;
      document.querySelector('.disclosure').hidden = false;
    } else {
      $('dShop').hidden = true;
      $('dShopName').hidden = true;
      document.querySelector('.disclosure').hidden = true;
    }
    $('dApp').href = SITE.appUrl || 'https://g898598-cyber.github.io/samdung-3hap/';

    var prev = BY_NO[e.no - 1], next = BY_NO[e.no + 1];
    var prevEl = $('dPrev'), nextEl = $('dNext');
    if (prev) {
      prevEl.removeAttribute('aria-disabled');
      prevEl.href = '#' + pad2(prev.no);
      prevEl.dataset.no = prev.no;
      prevEl.innerHTML = '<span class="p-label">← 이전 번호</span><span class="p-name">#' + pad2(prev.no) + ' ' + esc(prev.dish) + '</span>';
    } else {
      prevEl.setAttribute('aria-disabled', 'true');
      prevEl.removeAttribute('href');
      prevEl.removeAttribute('data-no');
      prevEl.innerHTML = '<span class="p-label">← 이전 번호</span><span class="p-name">#01 처음</span>';
    }
    if (next) {
      nextEl.removeAttribute('aria-disabled');
      nextEl.href = '#' + pad2(next.no);
      nextEl.dataset.no = next.no;
      nextEl.innerHTML = '<span class="p-label">다음 번호 →</span><span class="p-name">#' + pad2(next.no) + ' ' + esc(next.dish) + '</span>';
    } else {
      nextEl.setAttribute('aria-disabled', 'true');
      nextEl.removeAttribute('href');
      nextEl.removeAttribute('data-no');
      nextEl.innerHTML = '<span class="p-label">다음 번호 →</span><span class="p-name">#24 최신</span>';
    }
  }

  var baseTitle = document.title;
  function showDetailUI(e) {
    state.open = e.no;
    fillDetail(e);
    var d = $('detail');
    d.hidden = false;
    d.scrollTop = 0;
    document.body.classList.add('locked');
    document.title = '#' + pad2(e.no) + ' ' + e.dish + ' — 삼둥3합 무료 레시피 자료실';
  }
  function hideDetailUI() {
    if ($('detail').hidden) return;
    state.open = null;
    $('detail').hidden = true;
    document.body.classList.remove('locked');
    document.title = baseTitle;
    if (state.lastFocus && document.contains(state.lastFocus)) {
      try { state.lastFocus.focus({ preventScroll: true }); } catch (err) { /* noop */ }
    }
  }

  /* ───── URL 라우팅 (#24 / ?no=24) ───── */
  function urlNo() {
    var h = '';
    try { h = decodeURIComponent(location.hash.replace(/^#\/?/, '')).trim(); } catch (err) { h = location.hash.replace(/^#\/?/, '').trim(); }
    var m = h.match(/^(?:no=)?(\d+)$/);
    if (m) return parseInt(m[1], 10);
    var p = new URLSearchParams(location.search).get('no');
    if (p && /^\s*\d+\s*$/.test(p)) return parseInt(p.trim(), 10);
    return null;
  }
  function syncFromUrl() {
    var n = urlNo();
    if (n != null && BY_NO[n]) {
      if (state.open !== n) showDetailUI(BY_NO[n]);
    } else {
      if (n != null && !BY_NO[n]) setMsg('아직 등록되지 않은 번호예요. 아래 목록에서 골라 주세요!', false);
      hideDetailUI();
    }
  }
  function openDetail(no, push) {
    var e = BY_NO[no];
    if (!e) return;
    if (state.open == null) state.lastFocus = document.activeElement;
    showDetailUI(e);
    if (push) {
      var url = location.pathname + (location.search && !/[?&]no=/.test(location.search) ? location.search : '') + '#' + pad2(no);
      if (location.hash !== '#' + pad2(no) || /[?&]no=/.test(location.search)) {
        history.pushState({ detail: no }, '', url);
      }
    }
    var b = $('backBtn');
    try { b.focus({ preventScroll: true }); } catch (err) { /* noop */ }
  }
  function closeDetail() {
    if (state.open == null) return;
    if (history.state && history.state.detail != null) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname);
      hideDetailUI();
    }
  }

  /* ───── 이벤트 ───── */
  document.addEventListener('DOMContentLoaded', function () {
    renderChips();
    renderGrid();
    if (SITE.count) {
      var none = (SITE.noShortsNos || []).join('·');
      $('footStat').textContent = '1~' + SITE.count + '회차 전체 ' + SITE.count + '개 · 쇼츠 영상 공개 ' + SITE.shortsCount + '개'
        + (none ? ' (미공개 ' + none + '회차)' : '');
    }

    $('searchForm').addEventListener('submit', function (ev) { ev.preventDefault(); submitSearch(); });
    $('noInput').addEventListener('input', function () { if ($('searchMsg').textContent) setMsg('', false); });

    $('quickChips').addEventListener('click', function (ev) {
      var a = ev.target.closest('a[data-no]');
      if (!a) return;
      ev.preventDefault();
      openDetail(parseInt(a.dataset.no, 10), true);
    });

    $('grid').addEventListener('click', function (ev) {
      var a = ev.target.closest('a.card[data-no]');
      if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button > 0) return;
      ev.preventDefault();
      openDetail(parseInt(a.dataset.no, 10), true);
    });

    document.querySelectorAll('.sort-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sort = btn.dataset.sort;
        document.querySelectorAll('.sort-btn').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderGrid();
      });
    });
    $('filterInput').addEventListener('input', function () {
      state.q = this.value;
      renderGrid();
    });

    $('backBtn').addEventListener('click', closeDetail);
    $('dPrev').addEventListener('click', function (ev) {
      if (!this.dataset.no) return; ev.preventDefault(); openDetail(parseInt(this.dataset.no, 10), true);
    });
    $('dNext').addEventListener('click', function (ev) {
      if (!this.dataset.no) return; ev.preventDefault(); openDetail(parseInt(this.dataset.no, 10), true);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.open != null) closeDetail();
    });

    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);

    syncFromUrl();
  });
})();
