/* ==========================================================
   作品详情页脚本：封面 / 视频、介绍、截图、下载按钮、详细介绍
   地址：work.html?id=作品编号（没带编号、或作品已被删除时给出提示）
   依赖：common.js（window.Blog）、marked、highlight.js、data/works.js
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;
  const TYPES = B.WORK_TYPES;

  function metaItem(iconName, text) {
    return '<span>' + B.icon(iconName) + B.escapeHtml(text) + '</span>';
  }

  // 找不到作品：隐藏详情、给出说明和回去的按钮
  function showMissing(message) {
    B.setPageTitle('作品不存在');
    document.getElementById('workDetail').hidden = true;
    const tip = document.getElementById('workMissing');
    tip.querySelector('p').textContent = message;
    tip.hidden = false;
  }

  // 左边的大图：视频类放播放器（地址认不得时退回用封面），其它类型放封面
  function renderMedia(work, type) {
    const box = document.getElementById('workMedia');
    const cover = B.workCover(work);
    let html = '';
    if (type === 'video') html = B.embedVideo(work.link) || (cover ? '<img src="' + B.escapeHtml(cover) + '" alt="">' : '');
    else if (cover) html = '<img src="' + B.escapeHtml(cover) + '" alt="">';
    box.innerHTML = html;
    box.hidden = !html;
  }

  // 下载按钮：直接上传的文件 → 下载；填的地址 → 新标签页打开
  function renderActions(work, type) {
    const actions = [];
    const link = String(work.link || '').trim();
    const file = String(work.file || '').trim();
    if (file && type !== 'video' && type !== 'link') {
      const size = B.formatSize(work.size);
      actions.push(
        '<a class="btn" href="' + B.escapeHtml(file) + '" download>' +
          B.icon('download') + '下载' + (size ? ' · ' + size : '') + '</a>'
      );
    }
    if (link) {
      const label = type === 'video' ? '去原站观看' : type === 'link' ? '打开网站' : '下载页 / 项目主页';
      actions.push(
        '<a class="btn ' + (actions.length ? 'btn-ghost' : '') + '" href="' + B.escapeHtml(link) +
          '" target="_blank" rel="noopener noreferrer">' + B.icon('link') + label + '</a>'
      );
    }
    const box = document.getElementById('workActions');
    box.innerHTML = actions.join('');
    box.hidden = !actions.length;
  }

  // 截图：点开放大，左右切换
  function renderShots(work) {
    const shots = (Array.isArray(work.shots) ? work.shots : []).filter(Boolean);
    const section = document.getElementById('workShots');
    const grid = document.getElementById('workShotsGrid');
    section.hidden = !shots.length;
    if (!shots.length) return;
    grid.innerHTML = shots
      .map(
        (src, i) =>
          '<button type="button" data-index="' + i + '" aria-label="放大第 ' + (i + 1) + ' 张截图">' +
          '<img src="' + B.escapeHtml(src) + '" alt="截图 ' + (i + 1) + '" loading="lazy"></button>'
      )
      .join('');
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-index]');
      if (!btn) return;
      B.Lightbox.open(
        shots.map((src, i) => ({ src: src, title: (work.title || '') + ' · 截图 ' + (i + 1), desc: '' })),
        parseInt(btn.getAttribute('data-index'), 10)
      );
    });
  }

  function render(work) {
    const type = B.workType(work);
    B.setPageTitle(work.title || '作品');
    document.getElementById('workType').innerHTML = B.icon(TYPES[type].icon) + TYPES[type].name;
    document.getElementById('workTitle').textContent = work.title || '未命名作品';

    const meta = [];
    if (work.date) meta.push(metaItem('calendar', work.date));
    if (type === 'app') {
      if (work.version) meta.push(metaItem('code', '版本 ' + work.version));
      if (work.platform) meta.push(metaItem('box', work.platform));
    }
    document.getElementById('workMeta').innerHTML = meta.join('');

    const desc = document.getElementById('workDesc');
    desc.textContent = work.desc || '';
    desc.hidden = !work.desc;
    document.getElementById('workTags').innerHTML = (work.tags || [])
      .map((t) => '<a class="tag" href="works.html?tag=' + encodeURIComponent(t) + '">' + B.escapeHtml(t) + '</a>')
      .join('');

    renderMedia(work, type);
    renderActions(work, type);
    renderShots(work);

    // 详细介绍是 Markdown，和文章正文用同一套排版
    const body = document.getElementById('workBody');
    const hasBody = String(work.body || '').trim();
    body.innerHTML = hasBody ? B.markdownToHtml(work.body) : '';
    body.hidden = !hasBody;
    if (hasBody) {
      B.highlightCode(body);
      // 介绍里的链接在新标签页打开，别把人从博客带走
      body.querySelectorAll('a[href^="http"]').forEach((a) => {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      });
    }
  }

  function main() {
    // 从作品页的筛选结果点进来时，"返回"回到那个筛选结果
    if (/works\.html/.test(document.referrer || '')) {
      document.getElementById('backLink').href = document.referrer;
    }
    const id = B.getQuery('id');
    const work = (window.WORKS || []).find((w) => w.id === id);
    if (!work) {
      showMissing(id ? '没有找到编号为「' + id + '」的作品，它可能已经被删除了。' : '这个网址没有指明是哪一件作品，请从「作品」页点进来。');
      return;
    }
    render(work);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
