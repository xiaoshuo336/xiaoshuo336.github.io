/* ==========================================================
   文章列表页脚本：分类 / 标签筛选、分页
   2026年12月7日 从首页搬到这一页（首页只留门面）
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
      : '共 ' + list.length + ' 篇 · 可按分类和标签筛选';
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
      history.replaceState(null, '', q ? 'posts.html?' + q : 'posts.html');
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
    B.setPageTitle('文章');

    // 支持带参数进来：posts.html?category=xx、?tag=xx、?page=2（首页的分类小按钮、文章里的标签都这样跳过来）
    const qc = B.getQuery('category');
    const qt = B.getQuery('tag');
    const qp = parseInt(B.getQuery('page'), 10);
    if (qc) state.category = qc;
    if (qt) state.tag = qt;
    if (qp > 1) state.page = qp;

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
      // 翻页后回到列表标题处（导航栏是悬浮的，留出它的高度）
      const head = document.querySelector('.page-head');
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 64;
      window.scrollTo({ top: Math.max(0, head.getBoundingClientRect().top + window.scrollY - navH - 16), behavior: 'smooth' });
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
