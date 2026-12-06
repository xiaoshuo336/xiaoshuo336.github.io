/* ==========================================================
   首页脚本：头图、打字机、分类 / 标签筛选、分页
   依赖：common.js（window.Blog）、data/posts.js（window.POSTS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;
  const SITE = B.SITE;

  let POSTS = [];
  let state = { category: '', tag: '', page: 1 };
  let grid;
  let filterBar;
  let pagerEl;

  /* ---------------- 头图 ---------------- */

  function initHero() {
    const hero = document.getElementById('hero');
    if (!hero) return;

    // 站点设置里选了头图时，叠加在星空上面
    if (SITE.heroImage) {
      const mask = document.createElement('div');
      mask.className = 'hero-mask';
      const img = document.createElement('div');
      img.className = 'hero-image';
      img.style.backgroundImage = 'url("' + SITE.heroImage + '")';
      hero.prepend(mask);
      hero.prepend(img);
    }

    const avatar = document.getElementById('heroAvatar');
    if (avatar && SITE.avatar) avatar.src = SITE.avatar;
    document.getElementById('heroTitle').textContent = SITE.title || '';

    // 社交链接（为空时整个隐藏）
    const socialEl = document.getElementById('heroSocial');
    const socialHtml = B.socialLinksHtml('social-btn');
    socialEl.innerHTML = socialHtml;
    if (!socialHtml) socialEl.style.display = 'none';

    // 分类快捷入口
    const cats = [];
    POSTS.forEach((p) => {
      const c = p.category || '未分类';
      if (cats.indexOf(c) < 0) cats.push(c);
    });
    document.getElementById('heroChips').innerHTML = cats
      .map(
        (c) =>
          '<a class="chip" href="index.html?category=' + encodeURIComponent(c) + '">' + B.escapeHtml(c) + '</a>'
      )
      .join('');

    typewriter(
      document.getElementById('heroSub'),
      [SITE.subtitle || '', '✦ 记录技术 · 生活 · 作品', '✦ 欢迎来到我的小宇宙'].filter(Boolean)
    );
  }

  // 副标题打字机：逐字打出 → 停顿 → 逐字删除 → 下一句
  function typewriter(el, phrases) {
    if (!el) return;
    if (!phrases.length) return;
    let still = false;
    try {
      still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      still = false;
    }
    if (still) {
      el.textContent = phrases[0];
      return;
    }
    const cursor = '<span class="type-cursor"></span>';
    let pi = 0;
    let ci = 0;
    let deleting = false;
    let timer = null;

    function tick() {
      clearTimeout(timer);
      const text = phrases[pi];
      ci += deleting ? -1 : 1;
      el.innerHTML = B.escapeHtml(text.slice(0, ci)) + cursor;
      let delay = deleting ? 40 : 110;
      if (!deleting && ci === text.length) {
        delay = 2200;
        deleting = true;
      } else if (deleting && ci === 0) {
        deleting = false;
        pi = (pi + 1) % phrases.length;
        delay = 500;
      }
      timer = setTimeout(tick, delay);
    }

    // 切到后台时暂停打字，回来再继续
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer);
      else tick();
    });
    tick();
  }

  /* ---------------- 筛选 ---------------- */

  function counts() {
    const cats = {};
    const tags = {};
    POSTS.forEach((p) => {
      const c = p.category || '未分类';
      cats[c] = (cats[c] || 0) + 1;
      (p.tags || []).forEach((t) => (tags[t] = (tags[t] || 0) + 1));
    });
    return { cats, tags };
  }

  function renderFilter() {
    const c = counts();
    let html =
      '<button type="button" class="chip' +
      (state.category ? '' : ' active') +
      '" data-cat="">全部<span class="chip-count">' +
      POSTS.length +
      '</span></button>';
    Object.keys(c.cats).forEach((name) => {
      html +=
        '<button type="button" class="chip' +
        (state.category === name ? ' active' : '') +
        '" data-cat="' +
        B.escapeHtml(name) +
        '">' +
        B.escapeHtml(name) +
        '<span class="chip-count">' +
        c.cats[name] +
        '</span></button>';
    });
    const tagKeys = Object.keys(c.tags).sort((a, b) => c.tags[b] - c.tags[a]);
    if (tagKeys.length) {
      html += '<span class="filter-divider"></span>';
      tagKeys.forEach((t) => {
        html +=
          '<button type="button" class="chip' +
          (state.tag === t ? ' active' : '') +
          '" data-tag="' +
          B.escapeHtml(t) +
          '"># ' +
          B.escapeHtml(t) +
          '</button>';
      });
    }
    filterBar.innerHTML = html;
  }

  function filtered() {
    return POSTS.filter(
      (p) =>
        (!state.category || (p.category || '未分类') === state.category) &&
        (!state.tag || (p.tags || []).indexOf(state.tag) >= 0)
    );
  }

  function renderPager(pages) {
    if (pages <= 1) {
      pagerEl.innerHTML = '';
      return;
    }
    const parts = [];
    let lastShown = 0;
    for (let i = 1; i <= pages; i++) {
      const show = i === 1 || i === pages || Math.abs(i - state.page) <= 1;
      if (!show) continue;
      if (lastShown && i - lastShown > 1) parts.push('<span class="pager-gap">…</span>');
      parts.push(
        '<button type="button"' +
          (i === state.page ? ' class="active"' : '') +
          ' data-page="' +
          i +
          '">' +
          i +
          '</button>'
      );
      lastShown = i;
    }
    const prev =
      '<button type="button" data-page="' +
      (state.page - 1) +
      '"' +
      (state.page === 1 ? ' disabled' : '') +
      ' aria-label="上一页">‹</button>';
    const next =
      '<button type="button" data-page="' +
      (state.page + 1) +
      '"' +
      (state.page === pages ? ' disabled' : '') +
      ' aria-label="下一页">›</button>';
    pagerEl.innerHTML = prev + parts.join('') + next;
  }

  function update() {
    renderFilter();
    const perPage = Math.max(1, parseInt(SITE.postsPerPage, 10) || 8);
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / perPage));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * perPage;
    const pageItems = list.slice(start, start + perPage);

    document.getElementById('postCount').textContent = state.category || state.tag
      ? '筛选出 ' + list.length + ' 篇'
      : '共 ' + list.length + ' 篇';
    grid.innerHTML = pageItems.length
      ? pageItems.map(B.postCard).join('')
      : '<div class="empty-tip" style="grid-column: 1 / -1">这里还空空的，快去写一篇吧～</div>';
    renderPager(pages);
    B.observeReveal(grid);
    syncUrl();
  }

  // 把筛选状态同步到地址栏，方便分享（本地 file:// 打开时不支持就静默跳过）
  function syncUrl() {
    const p = new URLSearchParams();
    if (state.category) p.set('category', state.category);
    if (state.tag) p.set('tag', state.tag);
    if (state.page > 1) p.set('page', String(state.page));
    const q = p.toString();
    try {
      history.replaceState(null, '', q ? 'index.html?' + q : 'index.html');
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 启动 ---------------- */

  function main() {
    POSTS = B.sortPosts(window.POSTS || []);
    grid = document.getElementById('postGrid');
    filterBar = document.getElementById('filterBar');
    pagerEl = document.getElementById('pager');

    document.title = SITE.title ? SITE.title + (SITE.subtitle ? ' · ' + SITE.subtitle : '') : document.title;

    // 支持从其它页面带参数跳过来：index.html?category=xx 或 ?tag=xx
    const qc = B.getQuery('category');
    const qt = B.getQuery('tag');
    const qp = parseInt(B.getQuery('page'), 10);
    if (qc) state.category = qc;
    if (qt) state.tag = qt;
    if (qp > 1) state.page = qp;

    initHero();

    filterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('button.chip');
      if (!btn) return;
      if (btn.hasAttribute('data-cat')) {
        state.category = btn.getAttribute('data-cat');
      } else if (btn.hasAttribute('data-tag')) {
        const t = btn.getAttribute('data-tag');
        state.tag = state.tag === t ? '' : t;
      } else {
        return;
      }
      state.page = 1;
      update();
    });

    pagerEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-page]');
      if (!btn || btn.disabled) return;
      state.page = parseInt(btn.getAttribute('data-page'), 10);
      update();
      // 滚到列表标题处（导航栏是悬浮的，留出它的高度）
      const target = document.getElementById('listSection');
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 64;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - navH - 16, behavior: 'smooth' });
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
