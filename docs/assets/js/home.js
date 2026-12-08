/* ==========================================================
   首页脚本：门面（头像、博客名、打字机副标题、入口按钮、分类小按钮、社交链接）
   文章列表在 posts.html（posts.js）；2026年12月7日 从首页搬了过去
   依赖：common.js（window.Blog）、data/posts.js（window.POSTS）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;
  const SITE = B.SITE;

  /* ---------------- 旧网址兼容 ---------------- */

  // 首页以前带着文章列表，index.html?category=xx / ?tag=xx / ?page=2 是筛选过的列表。
  // 别人收藏过的这种网址不能失效：原样转到文章页
  function redirectOldListUrl() {
    const params = new URLSearchParams(window.location.search);
    const kept = new URLSearchParams();
    ['category', 'tag', 'page'].forEach((key) => {
      if (params.has(key)) kept.set(key, params.get(key));
    });
    const query = kept.toString();
    if (query) window.location.replace('posts.html?' + query);
  }

  /* ---------------- 门面 ---------------- */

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

    // 三个入口按钮
    document.getElementById('heroActions').innerHTML =
      '<a class="btn" href="posts.html">文章</a>' +
      '<a class="btn btn-ghost" href="works.html">作品</a>' +
      '<a class="btn btn-ghost" href="about.html">关于我</a>';

    // 分类小按钮：点了进入文章页的对应分类（没有文章时这一排不显示）
    const cats = [];
    (window.POSTS || []).forEach((p) => {
      const c = p.category || '未分类';
      if (cats.indexOf(c) < 0) cats.push(c);
    });
    const chips = document.getElementById('heroChips');
    chips.innerHTML = cats
      .map((c) => '<a class="chip" href="posts.html?category=' + encodeURIComponent(c) + '">' + B.escapeHtml(c) + '</a>')
      .join('');
    if (!cats.length) chips.style.display = 'none';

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

  /* ---------------- 启动 ---------------- */

  function main() {
    redirectOldListUrl();
    initHero();
    document.title = SITE.title ? SITE.title + (SITE.subtitle ? ' · ' + SITE.subtitle : '') : document.title;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
