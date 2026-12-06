/* ==========================================================
   全站搜索弹窗：点导航栏搜索图标或按 Ctrl+K 唤起
   搜索范围：标题、摘要、标签、分类（只用到 posts.js 里的元数据，不加载正文）
   依赖：common.js（window.Blog）、data/posts.js（window.POSTS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;

  let modal = null;
  let input = null;
  let results = null;
  let total = null;
  let items = [];
  let activeIndex = -1;

  function ensure() {
    if (modal) return;
    modal = document.createElement('div');
    modal.className = 'search-modal';
    modal.id = 'searchModal';
    modal.innerHTML =
      '<div class="search-panel" role="dialog" aria-label="搜索文章">' +
      '<div class="search-input-wrap">' +
      B.icon('search') +
      '<input class="search-input" type="text" placeholder="搜索文章标题、摘要、标签…" autocomplete="off">' +
      '<kbd>Esc</kbd>' +
      '</div>' +
      '<div class="search-results"></div>' +
      '<div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span class="search-total"></span></div>' +
      '</div>';
    document.body.appendChild(modal);
    input = modal.querySelector('input');
    results = modal.querySelector('.search-results');
    total = modal.querySelector('.search-total');

    input.addEventListener('input', render);
    input.addEventListener('keydown', onKey);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        if (modal.classList.contains('open')) close();
        else open();
      } else if (e.key === 'Escape' && modal.classList.contains('open')) {
        close();
      }
    });
    const btn = document.getElementById('searchBtn');
    if (btn) btn.addEventListener('click', open);
  }

  function open() {
    ensure();
    modal.classList.add('open');
    input.value = '';
    render();
    setTimeout(() => input.focus(), 30);
  }

  function close() {
    if (!modal) return;
    modal.classList.remove('open');
    input.blur();
  }

  // 关键词高亮：先在原文上定位，再分段转义，避免破坏 HTML 实体
  function highlight(text, kw) {
    const src = String(text == null ? '' : text);
    if (!kw) return B.escapeHtml(src);
    const re = new RegExp(B.escapeRegExp(kw), 'gi');
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      out += B.escapeHtml(src.slice(last, m.index)) + '<mark>' + B.escapeHtml(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + B.escapeHtml(src.slice(last));
  }

  // 空关键词时列出最新文章；有关键词时按命中位置打分排序
  function search(kw) {
    const posts = B.sortPosts(window.POSTS || []);
    const k = String(kw || '').trim().toLowerCase();
    if (!k) return posts.slice(0, 8);
    const scored = [];
    posts.forEach((p) => {
      let score = 0;
      if (String(p.title || '').toLowerCase().indexOf(k) >= 0) score += 10;
      if ((p.tags || []).join(' ').toLowerCase().indexOf(k) >= 0) score += 5;
      if (String(p.category || '').toLowerCase().indexOf(k) >= 0) score += 4;
      if (String(p.summary || '').toLowerCase().indexOf(k) >= 0) score += 2;
      if (score > 0) scored.push({ post: p, score });
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.map((s) => s.post);
  }

  function render() {
    const kw = input.value.trim();
    const list = search(kw);
    activeIndex = -1;
    results.innerHTML = list.length
      ? list
          .map((p) => {
            const tags = (p.tags || []).map((t) => '#' + B.escapeHtml(t)).join(' ');
            return (
              '<a class="search-item" href="' +
              B.postUrl(p.id) +
              '">' +
              '<div class="search-item-title">' +
              highlight(p.title || '', kw) +
              '</div>' +
              '<div class="search-item-meta">' +
              B.escapeHtml(p.category || '未分类') +
              ' · ' +
              B.escapeHtml(p.date || '') +
              (tags ? ' · ' + tags : '') +
              '</div>' +
              '<div class="search-item-summary">' +
              highlight(p.summary || '', kw) +
              '</div>' +
              '</a>'
            );
          })
          .join('')
      : '<div class="empty-tip">没有找到相关文章，换个关键词试试～</div>';
    items = Array.prototype.slice.call(results.querySelectorAll('.search-item'));
    total.textContent = kw ? '找到 ' + list.length + ' 篇' : '最新文章';
  }

  function move(step) {
    if (!items.length) return;
    activeIndex = (activeIndex + step + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
    items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  function onKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      const target = items[activeIndex] || items[0];
      if (target) window.location.href = target.getAttribute('href');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
})();
