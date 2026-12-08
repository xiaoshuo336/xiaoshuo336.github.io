/* ==========================================================
   作品页脚本：按类型 / 标签筛选 + 瀑布流
   图片：点击放大（灯箱）；程序 / 视频：进入详情页 work.html；链接：在新标签页打开
   2026年12月7日 作品从"只有图片"扩展成四种类型
   依赖：common.js（window.Blog）、data/works.js（window.WORKS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;
  const TYPES = B.WORK_TYPES;

  let WORKS = [];
  let current = []; // 当前筛选后的作品（灯箱左右切换只在这些里面进行）
  let state = { type: '', tag: '' };

  /* ---------------- 筛选条 ---------------- */

  function chip(name, value, active, count, attr) {
    return (
      '<button type="button" class="chip' +
      (active ? ' active' : '') +
      '" ' +
      attr +
      '="' +
      B.escapeHtml(value) +
      '">' +
      B.escapeHtml(name) +
      (count == null ? '' : '<span class="chip-count">' + count + '</span>') +
      '</button>'
    );
  }

  // 只列出有作品的类型和标签，免得点进去是空的
  function renderFilter() {
    const typeCount = {};
    const tagCount = {};
    WORKS.forEach((w) => {
      const t = B.workType(w);
      typeCount[t] = (typeCount[t] || 0) + 1;
      (w.tags || []).forEach((t) => (tagCount[t] = (tagCount[t] || 0) + 1));
    });
    // "全部"只在类型和标签都没选时高亮：选了标签之后它还亮着，会让人分不清现在筛选了什么
    let html = chip('全部', '', !state.type && !state.tag, WORKS.length, 'data-type');
    Object.keys(TYPES).forEach((key) => {
      if (typeCount[key]) html += chip(TYPES[key].name, key, state.type === key, typeCount[key], 'data-type');
    });
    const tags = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]);
    if (tags.length) {
      html += '<span class="filter-divider"></span>';
      tags.forEach((t) => (html += chip('# ' + t, t, state.tag === t, null, 'data-tag')));
    }
    document.getElementById('workFilter').innerHTML = html;
  }

  /* ---------------- 卡片 ---------------- */

  // 封面：有图用图，没图用一块带类型名的渐变色占位
  function mediaHtml(work, type, title) {
    const cover = B.workCover(work);
    if (cover) return '<img src="' + B.escapeHtml(cover) + '" alt="' + B.escapeHtml(title) + '" loading="lazy">';
    return (
      '<span class="work-placeholder">' +
      B.icon('box') +
      '<span>' +
      B.escapeHtml(TYPES[type].name) +
      '</span></span>'
    );
  }

  function cardHtml(work) {
    const type = B.workType(work);
    const title = work.title || '未命名作品';
    const tagText = (work.tags || []).map((t) => '#' + B.escapeHtml(t)).join(' ');
    if (type === 'image') {
      // 图片：保持原来的样子——说明条悬停时浮在图片上，点击放大
      return (
        '<button type="button" class="work-item reveal" data-id="' +
        B.escapeHtml(work.id) +
        '" aria-label="放大查看 ' +
        B.escapeHtml(title) +
        '">' +
        mediaHtml(work, type, title) +
        '<span class="work-caption"><strong>' +
        B.escapeHtml(title) +
        '</strong>' +
        (work.desc ? '<small>' + B.escapeHtml(work.desc) + '</small>' : '') +
        (tagText ? '<small>' + tagText + '</small>' : '') +
        '</span></button>'
      );
    }
    // 程序 / 视频 / 链接：封面 + 类型角标 + 常显的信息区（这类作品光看图看不出是什么，说明要一直显示）
    const target = B.workTarget(work);
    const hint = type === 'video' ? '观看视频' : type === 'link' ? '打开链接' : '查看详情';
    const overlay =
      '<span class="work-badge">' + B.icon(TYPES[type].icon) + TYPES[type].name + '</span>' +
      (type === 'video' ? '<span class="work-play">' + B.icon('play') + '</span>' : '') +
      (type === 'link' ? '<span class="work-ext" title="在新标签页打开">' + B.icon('link') + '</span>' : '');
    return (
      '<a class="work-item work-card reveal" href="' +
      B.escapeHtml(target.href) +
      '"' +
      (target.external ? ' target="_blank" rel="noopener noreferrer"' : '') +
      '>' +
      '<span class="work-card-media">' +
      mediaHtml(work, type, title) +
      overlay +
      '</span>' +
      '<span class="work-card-info"><strong>' +
      B.escapeHtml(title) +
      '</strong>' +
      (work.desc ? '<span class="work-card-desc">' + B.escapeHtml(work.desc) + '</span>' : '') +
      '<span class="work-card-foot">' +
      (tagText ? '<span class="work-card-tags">' + tagText + '</span>' : '<span></span>') +
      '<span class="work-card-hint">' +
      hint +
      ' →</span>' +
      '</span>' +
      '</span></a>'
    );
  }

  function renderGrid() {
    const grid = document.getElementById('worksGrid');
    document.getElementById('worksDesc').textContent = WORKS.length
      ? '共 ' + WORKS.length + ' 件作品' + (current.length !== WORKS.length ? '，筛选出 ' + current.length + ' 件' : '')
      : '还没有作品，可以在「博客管理工具」的"作品管理"里添加';
    grid.innerHTML = current.length
      ? current.map(cardHtml).join('')
      : WORKS.length
        ? '<div class="empty-tip" style="grid-column: 1 / -1">这个筛选下还没有作品</div>'
        : '';
    B.observeReveal(grid);
  }

  function update() {
    current = WORKS.filter(
      (w) =>
        (!state.type || B.workType(w) === state.type) &&
        (!state.tag || (w.tags || []).indexOf(state.tag) >= 0)
    );
    renderFilter();
    renderGrid();
    const p = new URLSearchParams();
    if (state.type) p.set('type', state.type);
    if (state.tag) p.set('tag', state.tag);
    const q = p.toString();
    try {
      history.replaceState(null, '', q ? 'works.html?' + q : 'works.html');
    } catch (e) {
      /* 本地 file:// 打开时不支持就静默跳过 */
    }
  }

  /* ---------------- 启动 ---------------- */

  function main() {
    WORKS = (window.WORKS || [])
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    B.setPageTitle('作品');
    // 带参数进来：works.html?type=app 或 ?tag=插画（详情页的标签就这样跳回来）
    state.type = B.getQuery('type') || '';
    state.tag = B.getQuery('tag') || '';
    if (!TYPES[state.type]) state.type = '';

    document.getElementById('workFilter').addEventListener('click', (e) => {
      const btn = e.target.closest('button.chip');
      if (!btn) return;
      if (btn.hasAttribute('data-type')) {
        const t = btn.getAttribute('data-type');
        state.type = state.type === t ? '' : t;
      } else if (btn.hasAttribute('data-tag')) {
        const t = btn.getAttribute('data-tag');
        state.tag = state.tag === t ? '' : t;
      } else {
        return;
      }
      update();
    });

    // 图片：点击打开灯箱；左右切换只在当前筛选结果里的图片之间进行
    document.getElementById('worksGrid').addEventListener('click', (e) => {
      const item = e.target.closest('button.work-item[data-id]');
      if (!item) return;
      const id = item.getAttribute('data-id');
      let index = 0;
      const list = [];
      current.forEach((w) => {
        if (B.workType(w) !== 'image') return;
        if (w.id === id) index = list.length;
        list.push({ src: B.workCover(w), title: w.title || '', desc: w.desc || '' });
      });
      if (list.length) B.Lightbox.open(list, index);
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
