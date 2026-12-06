/* ==========================================================
   作品页脚本：标签筛选 + 瀑布流画廊 + 灯箱放大
   依赖：common.js（window.Blog）、data/works.js（window.WORKS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;

  let WORKS = [];
  let current = []; // 当前筛选后的作品，灯箱左右切换时用
  let state = { tag: '' };

  function renderTagBar() {
    const counts = {};
    WORKS.forEach((w) => (w.tags || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
    const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const chip = (name, value, active, n) =>
      '<button type="button" class="chip' +
      (active ? ' active' : '') +
      '" data-tag="' +
      B.escapeHtml(value) +
      '">' +
      B.escapeHtml(name) +
      '<span class="chip-count">' +
      n +
      '</span></button>';
    let html = chip('全部', '', !state.tag, WORKS.length);
    keys.forEach((t) => {
      html += chip(t, t, state.tag === t, counts[t]);
    });
    document.getElementById('tagBar').innerHTML = html;
  }

  function renderGrid() {
    const grid = document.getElementById('worksGrid');
    document.getElementById('worksDesc').textContent = WORKS.length
      ? '共 ' + WORKS.length + ' 件作品 · 点击图片可放大查看'
      : '还没有作品，可以在「博客管理工具」的"作品管理"里导入图片';
    grid.innerHTML = current.length
      ? current
          .map((w) => {
            const tags = (w.tags || []).map((t) => '#' + B.escapeHtml(t)).join(' ');
            return (
              '<button type="button" class="work-item reveal" data-id="' +
              B.escapeHtml(w.id) +
              '" aria-label="放大查看 ' +
              B.escapeHtml(w.title || '') +
              '">' +
              '<img src="' +
              B.escapeHtml(w.src) +
              '" alt="' +
              B.escapeHtml(w.title || '') +
              '" loading="lazy">' +
              '<span class="work-caption"><strong>' +
              B.escapeHtml(w.title || '') +
              '</strong>' +
              (w.desc ? '<small>' + B.escapeHtml(w.desc) + '</small>' : '') +
              (tags ? '<small>' + tags + '</small>' : '') +
              '</span>' +
              '</button>'
            );
          })
          .join('')
      : '<div class="empty-tip" style="grid-column: 1 / -1">这个标签下还没有作品</div>';
    B.observeReveal(grid);
  }

  function update() {
    current = WORKS.filter((w) => !state.tag || (w.tags || []).indexOf(state.tag) >= 0);
    renderTagBar();
    renderGrid();
    const p = new URLSearchParams();
    if (state.tag) p.set('tag', state.tag);
    const q = p.toString();
    try {
      history.replaceState(null, '', q ? 'works.html?' + q : 'works.html');
    } catch (e) {
      /* 本地 file:// 打开时不支持就静默跳过 */
    }
  }

  function main() {
    WORKS = (window.WORKS || [])
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    B.setPageTitle('作品');
    state.tag = B.getQuery('tag') || '';

    document.getElementById('tagBar').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tag]');
      if (!btn) return;
      state.tag = btn.getAttribute('data-tag');
      update();
    });

    // 点击作品打开灯箱；左右切换只在当前筛选结果内进行
    document.getElementById('worksGrid').addEventListener('click', (e) => {
      const item = e.target.closest('.work-item');
      if (!item) return;
      const id = item.getAttribute('data-id');
      let index = 0;
      const list = current.map((w, i) => {
        if (w.id === id) index = i;
        return { src: w.src, title: w.title || '', desc: w.desc || '' };
      });
      B.Lightbox.open(list, index);
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
