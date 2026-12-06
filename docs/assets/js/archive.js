/* ==========================================================
   归档页脚本：统计卡片、分类筛选、标签云、按年的时间线
   依赖：common.js（window.Blog）、data/posts.js（window.POSTS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;

  let POSTS = [];
  let state = { category: '', tag: '' };

  function countBy(keyFn) {
    const map = {};
    POSTS.forEach((p) => {
      const v = keyFn(p);
      if (!v) return;
      map[v] = (map[v] || 0) + 1;
    });
    return map;
  }

  /* ---------------- 统计卡片 ---------------- */

  function renderStats() {
    const cats = countBy((p) => p.category || '未分类');
    const tagSet = {};
    POSTS.forEach((p) => (p.tags || []).forEach((t) => (tagSet[t] = 1)));

    const dates = POSTS.map((p) => String(p.date || '')).sort();
    document.getElementById('archiveDesc').textContent = POSTS.length
      ? '共 ' + POSTS.length + ' 篇文章' + (dates[0] ? ' · 始于 ' + dates[0].slice(0, 4) + ' 年' : '')
      : '还没有文章';

    const card = (num, label) =>
      '<div class="card stat-card"><div class="stat-num gradient-text">' + num + '</div><div class="stat-label">' + label + '</div></div>';
    document.getElementById('statGrid').innerHTML =
      card(POSTS.length, '文章') + card(Object.keys(cats).length, '分类') + card(Object.keys(tagSet).length, '标签');
  }

  /* ---------------- 分类筛选 ---------------- */

  function renderCategoryBar() {
    const counts = countBy((p) => p.category || '未分类');
    const chip = (name, value, active, n) =>
      '<button type="button" class="chip' +
      (active ? ' active' : '') +
      '" data-cat="' +
      B.escapeHtml(value) +
      '">' +
      B.escapeHtml(name) +
      '<span class="chip-count">' +
      n +
      '</span></button>';
    let html = chip('全部', '', !state.category, POSTS.length);
    Object.keys(counts).forEach((c) => {
      html += chip(c, c, state.category === c, counts[c]);
    });
    document.getElementById('categoryBar').innerHTML = html;
  }

  /* ---------------- 标签云 ---------------- */

  // 用得多的标签字号更大：--w 取 0~3，对应 CSS 里 13px + w*3px
  function renderTagCloud() {
    const counts = {};
    POSTS.forEach((p) => (p.tags || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
    const cloud = document.getElementById('tagCloud');
    if (!keys.length) {
      cloud.innerHTML = '<span class="section-sub">还没有标签</span>';
      return;
    }
    const max = counts[keys[0]] || 1;
    cloud.innerHTML = keys
      .map((t) => {
        const w = Math.round((counts[t] / max) * 3);
        return (
          '<button type="button" class="tag' +
          (state.tag === t ? ' active' : '') +
          '" style="--w:' +
          w +
          '" data-tag="' +
          B.escapeHtml(t) +
          '"># ' +
          B.escapeHtml(t) +
          '</button>'
        );
      })
      .join('');
  }

  /* ---------------- 时间线 ---------------- */

  function renderTimeline() {
    const list = POSTS.filter(
      (p) =>
        (!state.category || (p.category || '未分类') === state.category) &&
        (!state.tag || (p.tags || []).indexOf(state.tag) >= 0)
    );
    const tl = document.getElementById('timeline');
    document.getElementById('timelineCount').textContent = list.length ? list.length + ' 篇' : '';
    if (!list.length) {
      tl.innerHTML = '<div class="empty-tip">没有符合条件的文章</div>';
      return;
    }

    // POSTS 已按日期倒序，分组出现的顺序就是年份从新到旧
    const groups = {};
    const years = [];
    list.forEach((p) => {
      const y = String(p.date || '').slice(0, 4) || '未知时间';
      if (!groups[y]) {
        groups[y] = [];
        years.push(y);
      }
      groups[y].push(p);
    });

    tl.innerHTML = years
      .map((y) => {
        const items = groups[y]
          .map((p) => {
            const md = String(p.date || '').slice(5, 10); // 只显示 月-日
            return (
              '<a class="timeline-item" href="' +
              B.postUrl(p.id) +
              '">' +
              '<span class="timeline-date">' +
              B.escapeHtml(md) +
              '</span>' +
              '<span class="timeline-title">' +
              B.escapeHtml(p.title || '') +
              '</span>' +
              (p.pinned ? '<span class="badge-pin">置顶</span>' : '') +
              '<span class="timeline-cat">' +
              B.escapeHtml(p.category || '') +
              '</span>' +
              '</a>'
            );
          })
          .join('');
        return (
          '<div class="year-group"><h3 class="year-title">' +
          B.escapeHtml(y) +
          '<span class="year-count">' +
          groups[y].length +
          ' 篇</span></h3>' +
          items +
          '</div>'
        );
      })
      .join('');
  }

  function update() {
    renderCategoryBar();
    renderTagCloud();
    renderTimeline();
    const p = new URLSearchParams();
    if (state.category) p.set('category', state.category);
    if (state.tag) p.set('tag', state.tag);
    const q = p.toString();
    try {
      history.replaceState(null, '', q ? 'archive.html?' + q : 'archive.html');
    } catch (e) {
      /* 本地 file:// 打开时不支持就静默跳过 */
    }
  }

  function main() {
    POSTS = B.sortPosts(window.POSTS || []);
    B.setPageTitle('归档');

    // 支持带参数进入：archive.html?category=xx 或 ?tag=xx
    state.category = B.getQuery('category') || '';
    state.tag = B.getQuery('tag') || '';

    renderStats();

    document.getElementById('categoryBar').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-cat]');
      if (!btn) return;
      state.category = btn.getAttribute('data-cat');
      update();
    });
    document.getElementById('tagCloud').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tag]');
      if (!btn) return;
      const t = btn.getAttribute('data-tag');
      state.tag = state.tag === t ? '' : t; // 再点一次同一个标签 = 取消筛选
      update();
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
