/* ==========================================================
   文章页脚本
   加载正文 → 渲染 Markdown → 代码高亮 → 目录 → 上下篇 → 评论
   依赖：common.js（window.Blog）、marked、highlight.js、data/posts.js
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;

  /* ---------------- 文章头部 ---------------- */

  function renderHeader(post) {
    const tags = (post.tags || [])
      .map(
        (t) =>
          '<a class="tag" href="posts.html?tag=' + encodeURIComponent(t) + '">' + B.escapeHtml(t) + '</a>'
      )
      .join('');
    document.getElementById('postHeader').innerHTML =
      '<div class="post-header-tags">' +
      '<a class="badge-cat" href="posts.html?category=' +
      encodeURIComponent(post.category || '') +
      '">' +
      B.escapeHtml(post.category || '未分类') +
      '</a>' +
      tags +
      '</div>' +
      '<h1 class="post-title-big gradient-text">' +
      B.escapeHtml(post.title || '') +
      '</h1>' +
      '<div class="post-meta"><span>' +
      B.icon('calendar') +
      B.escapeHtml(post.date || '') +
      '</span>' +
      (post.pinned ? '<span class="badge-pin">置顶</span>' : '') +
      '<span id="readTime"></span>' +
      '</div>' +
      (post.cover
        ? '<img class="post-cover-big" src="' + B.escapeHtml(post.cover) + '" alt="">'
        : '');
  }

  /* ---------------- 正文 ---------------- */

  // 正文里的图片点击后用灯箱放大
  function decorateImages(content) {
    const imgs = Array.prototype.slice.call(content.querySelectorAll('img'));
    const list = imgs.map((img) => ({ src: img.getAttribute('src') || '', title: img.alt || '' }));
    imgs.forEach((img, i) => img.addEventListener('click', () => B.Lightbox.open(list, i)));
  }

  // 根据二级、三级标题生成目录，并在滚动时高亮当前小节
  function buildToc(content) {
    const toc = document.getElementById('toc');
    const heads = Array.prototype.slice.call(content.querySelectorAll('h2, h3'));
    if (!heads.length) {
      toc.hidden = true;
      return;
    }
    let html = '<div class="toc-title">' + B.icon('list') + '目录</div>';
    heads.forEach((h, i) => {
      if (!h.id) h.id = 'h-' + (i + 1);
      html +=
        '<a class="' +
        (h.tagName === 'H3' ? 'lvl-3' : '') +
        '" href="#' +
        h.id +
        '" data-target="' +
        h.id +
        '">' +
        B.escapeHtml(h.textContent) +
        '</a>';
    });
    toc.innerHTML = html;
    toc.hidden = false;

    let ticking = false;
    function update() {
      ticking = false;
      let current = heads[0];
      const line = window.scrollY + 110;
      heads.forEach((h) => {
        if (h.getBoundingClientRect().top + window.scrollY <= line) current = h;
      });
      toc.querySelectorAll('a').forEach((a) => {
        a.classList.toggle('active', a.getAttribute('data-target') === current.id);
      });
    }
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  function loadBody(post) {
    const content = document.getElementById('postContent');
    content.innerHTML = '<div class="empty-tip">正文加载中…</div>';
    B.loadScript('data/posts/' + encodeURIComponent(post.id) + '.js')
      .then(() => {
        const body = window.POST_BODY ? window.POST_BODY[post.id] : null;
        if (typeof body !== 'string') throw new Error('正文缺失');

        content.innerHTML = B.markdownToHtml(body);
        B.highlightCode(content);
        decorateImages(content);
        buildToc(content);

        // 正文里的站外链接在新标签页打开
        content.querySelectorAll('a[href^="http"]').forEach((a) => {
          a.target = '_blank';
          a.rel = 'noopener';
        });

        // 预计阅读时间：按每分钟约 400 字估算
        const rt = document.getElementById('readTime');
        if (rt) rt.textContent = '· 预计阅读 ' + Math.max(1, Math.round(body.length / 400)) + ' 分钟';

        // 带 #锚点 打开时定位到对应标题
        if (window.location.hash) {
          try {
            const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
            if (target) setTimeout(() => target.scrollIntoView(), 50);
          } catch (e) {
            /* 锚点格式异常时忽略 */
          }
        }
      })
      .catch(() => {
        content.innerHTML =
          '<div class="empty-tip">正文加载失败，请<a href="index.html">返回首页</a>后重试。</div>';
      });
  }

  /* ---------------- 上下篇 ---------------- */

  function renderPostNav(index, posts) {
    const nav = document.getElementById('postNav');
    const older = posts[index + 1]; // 上一篇：更早发布的
    const newer = posts[index - 1]; // 下一篇：更晚发布的
    if (!older && !newer) {
      nav.hidden = true;
      return;
    }
    const item = (post, cls, label) =>
      post
        ? '<a class="' +
          cls +
          '" href="' +
          B.postUrl(post.id) +
          '"><span class="label">' +
          label +
          '</span><span class="nav-post-title">' +
          B.escapeHtml(post.title || '') +
          '</span></a>'
        : '<span></span>';
    nav.innerHTML = item(older, 'prev', '← 上一篇') + item(newer, 'next', '下一篇 →');
  }

  /* ---------------- 评论 ---------------- */

  function renderComments() {
    const box = document.getElementById('comments');
    // 评论只在线上才有意义：本地双击打开、或用管理工具在本机预览时，都隐藏评论区
    if (!B.commentsAllowed(window.location.protocol, window.location.hostname)) {
      box.hidden = true;
      return;
    }
    box.innerHTML = '<h2 class="comments-title">' + B.icon('sparkles') + '评论</h2>';
    // 站点设置里没填 Giscus 参数时 loadGiscus 返回 false，同样隐藏
    if (!B.loadGiscus(box)) box.hidden = true;
  }

  /* ---------------- 找不到文章 ---------------- */

  function renderNotFound() {
    document.getElementById('postHeader').innerHTML = '<h1 class="post-title-big gradient-text">404</h1>';
    document.getElementById('postContent').innerHTML =
      '<div class="empty-tip">没有找到这篇文章，它可能已经被删除了。<br><br><a class="btn" href="index.html">返回首页</a></div>';
    document.getElementById('postNav').hidden = true;
    document.getElementById('comments').hidden = true;
    B.setPageTitle('文章不存在');
  }

  /* ---------------- 启动 ---------------- */

  function main() {
    const id = B.getQuery('id');
    const posts = B.sortPosts(window.POSTS || []);
    let index = -1;
    posts.forEach((p, i) => {
      if (p.id === id) index = i;
    });
    if (!id || index < 0) {
      renderNotFound();
      return;
    }
    const post = posts[index];
    B.setPageTitle(post.title || '');

    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', post.summary || '');

    // Giscus 按 og:title（文章标题）对应讨论区，每篇文章都要写入这个 meta
    let og = document.querySelector('meta[property="og:title"]');
    if (!og) {
      og = document.createElement('meta');
      og.setAttribute('property', 'og:title');
      document.head.appendChild(og);
    }
    og.setAttribute('content', post.title || '');

    renderHeader(post);
    renderPostNav(index, posts);
    renderComments();
    B.initProgressBar();
    loadBody(post);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
