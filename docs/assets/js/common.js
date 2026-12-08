/* ==========================================================
   全站公共脚本
   主题切换 / 导航栏 / 页脚 / 星空背景 / 点击星尘 / 灯箱 / 轻提示
   Markdown 渲染 / 代码高亮 / 文章卡片 / Giscus / Live2D
   所有功能都挂在 window.Blog 命名空间下，供各页面脚本调用
   ========================================================== */
(function () {
  'use strict';

  const SITE = window.SITE || {};
  const root = document.documentElement;
  const THEME_KEY = 'blog-theme';

  let reducedMotion = false;
  try {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    reducedMotion = false;
  }

  /* ---------------- 工具函数 ---------------- */

  // 转义 HTML 特殊字符，所有来自数据文件的文本输出前都要经过这里
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // 加载外部脚本，返回 Promise
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(s);
      s.onerror = () => reject(new Error('脚本加载失败: ' + src));
      document.head.appendChild(s);
    });
  }

  // 取当前 URL 的查询参数
  function getQuery(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function isDark() {
    return root.getAttribute('data-theme') !== 'light';
  }

  function postUrl(id) {
    return 'post.html?id=' + encodeURIComponent(id);
  }

  // 全站统一的文章顺序：置顶优先，其余按日期倒序（日期格式固定为 YYYY-MM-DD HH:MM，可直接比较）
  function sortPosts(list) {
    return list.slice().sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }

  function setPageTitle(title) {
    document.title = SITE.title ? title + ' · ' + SITE.title : title;
  }

  // 复制文本：优先剪贴板 API，失败时退回到 execCommand
  function copyText(text, okMsg) {
    function done(ok) {
      toast(ok ? okMsg || '已复制到剪贴板' : '复制失败，请手动选择');
    }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => done(true), fallback);
    } else {
      fallback();
    }
  }

  /* ---------------- 内联图标 ---------------- */

  const ICONS = {
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    left: '<polyline points="15 18 9 12 15 6"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    bilibili: '<rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    wechat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    // 作品页用到的图标（2026年12月7日 作品分类型时加的）
    image: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  };

  function icon(name, cls) {
    const body = ICONS[name] || ICONS.link;
    return (
      '<svg class="' +
      (cls || 'icon-' + name) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body +
      '</svg>'
    );
  }

  /* ---------------- 主题 ---------------- */

  function setTheme(theme, save) {
    const t = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', t);
    if (save) {
      try {
        localStorage.setItem(THEME_KEY, t);
      } catch (e) {
        /* 隐私模式下 localStorage 不可写，忽略 */
      }
    }
    const btn = document.getElementById('themeBtn');
    if (btn) btn.title = t === 'dark' ? '切换到亮色模式' : '切换到暗色模式';
    notifyGiscus();
  }

  function toggleTheme() {
    setTheme(isDark() ? 'light' : 'dark', true);
  }

  // 把主题变化通知给 Giscus 评论框
  function notifyGiscus() {
    const frame = document.querySelector('iframe.giscus-frame');
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage(
        { giscus: { setConfig: { theme: isDark() ? 'dark' : 'light' } } },
        'https://giscus.app'
      );
    } catch (e) {
      /* 跨域受限时忽略 */
    }
  }

  /* ---------------- 导航栏 / 页脚 ---------------- */

  const NAV_LINKS = [
    { page: 'index', href: 'index.html', text: '首页' },
    { page: 'posts', href: 'posts.html', text: '文章' },
    { page: 'archive', href: 'archive.html', text: '归档' },
    { page: 'works', href: 'works.html', text: '作品' },
    { page: 'about', href: 'about.html', text: '关于' },
  ];

  function buildNav() {
    if (document.getElementById('nav')) return;
    const current = document.body.getAttribute('data-page') || '';
    const links = NAV_LINKS.map(
      (l) =>
        '<a href="' +
        l.href +
        '"' +
        (l.page === current ? ' class="active"' : '') +
        '>' +
        l.text +
        '</a>'
    ).join('');
    const avatar = SITE.avatar
      ? '<img class="brand-avatar" src="' + escapeHtml(SITE.avatar) + '" alt="">'
      : '';
    const html =
      '<header class="nav" id="nav">' +
      '<div class="container nav-inner">' +
      '<a class="brand" href="index.html">' +
      avatar +
      '<span class="brand-name">' +
      escapeHtml(SITE.title || '') +
      '</span></a>' +
      '<nav class="nav-links" id="navLinks">' +
      links +
      '</nav>' +
      '<div class="nav-actions">' +
      '<button class="icon-btn" id="searchBtn" type="button" title="搜索 (Ctrl+K)" aria-label="搜索">' +
      icon('search') +
      '</button>' +
      '<button class="icon-btn" id="themeBtn" type="button" title="切换主题" aria-label="切换主题">' +
      icon('sun') +
      icon('moon') +
      '</button>' +
      '<button class="icon-btn nav-menu-btn" id="menuBtn" type="button" title="菜单" aria-label="菜单">' +
      icon('menu') +
      '</button>' +
      '</div></div></header>';
    document.body.insertAdjacentHTML('afterbegin', html);

    const nav = document.getElementById('nav');
    const menuBtn = document.getElementById('menuBtn');
    const themeBtn = document.getElementById('themeBtn');

    // 滚动后给导航加阴影
    const onScroll = () => {
      if (window.scrollY > 10) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      nav.classList.toggle('nav-open');
    });
    document.getElementById('navLinks').addEventListener('click', (e) => {
      if (e.target.tagName === 'A') nav.classList.remove('nav-open');
    });
    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('nav-open')) return;
      if (nav.contains(e.target)) return;
      nav.classList.remove('nav-open');
    });
    themeBtn.addEventListener('click', toggleTheme);
    themeBtn.title = isDark() ? '切换到亮色模式' : '切换到暗色模式';
  }

  function buildFooter() {
    if (document.getElementById('footer')) return;
    const year = new Date().getFullYear();
    const html =
      '<footer class="footer" id="footer">' +
      '<div class="footer-line">' +
      escapeHtml(SITE.footerText || '') +
      '</div>' +
      '<div class="footer-line">© ' +
      year +
      ' ' +
      escapeHtml(SITE.author || '') +
      ' · 星空蓝紫 · 纯静态搭建</div>' +
      '</footer>';
    document.body.insertAdjacentHTML('beforeend', html);
  }

  // 社交链接：站点设置里 url 为空的自动跳过
  function socialLinksHtml(cls) {
    const list = Array.isArray(SITE.socials) ? SITE.socials : [];
    const items = [];
    list.forEach((s) => {
      if (!s || !s.url) return;
      const name = s.name || '链接';
      const lower = name.toLowerCase();
      let ic = 'link';
      if (lower.indexOf('github') >= 0) ic = 'github';
      else if (lower.indexOf('bili') >= 0 || name.indexOf('B站') >= 0) ic = 'bilibili';
      else if (lower.indexOf('mail') >= 0 || name.indexOf('邮') >= 0) ic = 'mail';
      else if (lower.indexOf('wechat') >= 0 || name.indexOf('微信') >= 0) ic = 'wechat';
      let url = s.url;
      if (ic === 'mail' && url.indexOf('mailto:') !== 0 && url.indexOf('//') < 0) url = 'mailto:' + url;
      items.push(
        '<a class="' +
          (cls || 'social-btn') +
          '" href="' +
          escapeHtml(url) +
          '" target="_blank" rel="noopener" title="' +
          escapeHtml(name) +
          '" aria-label="' +
          escapeHtml(name) +
          '">' +
          icon(ic) +
          '<span>' +
          escapeHtml(name) +
          '</span></a>'
      );
    });
    return items.join('');
  }

  /* ---------------- 轻提示 ---------------- */

  function toast(msg) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.parentNode && el.parentNode.removeChild(el), 320);
    }, 1600);
  }

  /* ---------------- 星空背景 ---------------- */

  let starfieldRedraw = null;

  function initStarfield() {
    const fx = SITE.effects || {};
    if (fx.stars === false) return;
    let canvas = document.getElementById('starfield');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'starfield';
      document.body.insertBefore(canvas, document.body.firstChild);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#ffffff', '#ffffff', '#c4b5fd', '#7dd3fc', '#f9a8d4'];
    let W = 0;
    let H = 0;
    let stars = [];
    const meteors = [];
    let nextMeteor = 2500;
    let raf = null;
    let running = true;
    let last = 0;

    function build() {
      const count = Math.min(240, Math.round((W * H) / 5500));
      stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.3 + 0.3,
          base: Math.random() * 0.5 + 0.25,
          amp: Math.random() * 0.4 + 0.1,
          speed: Math.random() * 0.8 + 0.3,
          phase: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.012,
          vy: (Math.random() - 0.5) * 0.012,
          color: palette[Math.floor(Math.random() * palette.length)],
          ray: Math.random() < 0.12,
        });
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reducedMotion) draw(0, 0);
    }

    function spawnMeteor() {
      const angle = Math.PI * 0.78; // 朝左下方划过
      meteors.push({
        x: W * 0.2 + Math.random() * W * 0.8,
        y: Math.random() * H * 0.4,
        vx: Math.cos(angle) * 0.55,
        vy: Math.sin(angle) * 0.55,
        life: 0,
        maxLife: 1100,
        len: 130,
      });
    }

    function draw(time, dt) {
      ctx.clearRect(0, 0, W, H);
      const light = !isDark();

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < -5) s.x = W + 5;
        if (s.x > W + 5) s.x = -5;
        if (s.y < -5) s.y = H + 5;
        if (s.y > H + 5) s.y = -5;
        let a = s.base + s.amp * Math.sin(time * s.speed + s.phase);
        if (light) a *= 0.5;
        ctx.globalAlpha = Math.max(0, Math.min(1, a));
        ctx.fillStyle = light && s.color === '#ffffff' ? '#a5b4fc' : s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.ray) {
          ctx.globalAlpha *= 0.5;
          ctx.fillRect(s.x - s.r * 4, s.y - 0.5, s.r * 8, 1);
          ctx.fillRect(s.x - 0.5, s.y - s.r * 4, 1, s.r * 8);
        }
      }

      // 流星：亮色模式和"减少动画"下不画
      nextMeteor -= dt;
      if (nextMeteor <= 0) {
        if (!reducedMotion && !light) spawnMeteor();
        nextMeteor = 4000 + Math.random() * 7000;
      }
      for (let j = meteors.length - 1; j >= 0; j--) {
        const m = meteors[j];
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const p = m.life / m.maxLife;
        if (p >= 1) {
          meteors.splice(j, 1);
          continue;
        }
        const alpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
        const tailX = m.x - (m.vx / 0.55) * m.len;
        const tailY = m.y - (m.vy / 0.55) * m.len;
        const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        grad.addColorStop(0, 'rgba(139,124,246,0)');
        grad.addColorStop(1, 'rgba(255,255,255,' + 0.85 * alpha + ')');
        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,' + alpha + ')';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function frame(t) {
      if (!running) return;
      if (!last) last = t;
      const dt = Math.min(t - last, 50);
      last = t;
      draw(t / 1000, dt);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf) cancelAnimationFrame(raf);
      last = 0;
      running = true;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    starfieldRedraw = () => {
      if (reducedMotion) draw(0, 0);
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (!reducedMotion) start();
    });
    resize();
    if (!reducedMotion) start();
  }

  /* ---------------- 点击星尘 ---------------- */

  function initParticles() {
    const fx = SITE.effects || {};
    if (fx.particles === false || reducedMotion) return;
    let canvas = document.getElementById('particle-layer');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'particle-layer';
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#b4a8ff', '#7dd3fc', '#f9a8d4', '#ffffff'];
    const sprites = {};
    const parts = [];
    let W = 0;
    let H = 0;
    let raf = null;

    // 预渲染一枚发光的四角星贴图
    function makeSprite(color) {
      const size = 32;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      g.translate(size / 2, size / 2);
      g.fillStyle = color;
      g.shadowColor = color;
      g.shadowBlur = 6;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? 14 : 3.5;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
      return c;
    }
    colors.forEach((c) => (sprites[c] = makeSprite(c)));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function burst(x, y) {
      for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = Math.random() * 0.28 + 0.06;
        parts.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 0.05,
          life: 0,
          max: 550 + Math.random() * 350,
          size: 6 + Math.random() * 10,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.01,
          color: colors[i % colors.length],
        });
      }
    }

    function frame() {
      if (!parts.length) {
        raf = null;
        ctx.clearRect(0, 0, W, H);
        return;
      }
      const dt = 16;
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00035 * dt;
        p.rot += p.vr * dt;
        const k = 1 - p.life / p.max;
        if (k <= 0) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, k * 1.5);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size * (0.5 + k * 0.5);
        ctx.drawImage(sprites[p.color], -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    document.addEventListener('click', (e) => {
      burst(e.clientX, e.clientY);
      if (!raf) raf = requestAnimationFrame(frame);
    });
    window.addEventListener('resize', resize);
    resize();
  }

  /* ---------------- 回到顶部 / 阅读进度 ---------------- */

  function initToTop() {
    const btn = document.createElement('button');
    btn.className = 'to-top';
    btn.id = 'toTop';
    btn.type = 'button';
    btn.title = '回到顶部';
    btn.setAttribute('aria-label', '回到顶部');
    btn.innerHTML = icon('up');
    document.body.appendChild(btn);
    const onScroll = () => {
      btn.classList.toggle('show', window.scrollY > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));
  }

  function initProgressBar() {
    const bar = document.createElement('div');
    bar.className = 'progress-bar';
    document.body.appendChild(bar);
    const update = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = total > 0 ? Math.min(100, (window.scrollY / total) * 100) + '%' : '0%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------------- 灯箱 ---------------- */

  const Lightbox = {
    el: null,
    list: [],
    index: 0,
    ensure() {
      if (this.el) return;
      const el = document.createElement('div');
      el.className = 'lightbox';
      el.innerHTML =
        '<div class="lightbox-counter"></div>' +
        '<button class="lightbox-btn lightbox-close" type="button" aria-label="关闭">×</button>' +
        '<button class="lightbox-btn lightbox-prev" type="button" aria-label="上一张">' +
        icon('left') +
        '</button>' +
        '<img alt="">' +
        '<button class="lightbox-btn lightbox-next" type="button" aria-label="下一张">' +
        icon('right') +
        '</button>' +
        '<div class="lightbox-caption"></div>';
      document.body.appendChild(el);
      this.el = el;
      this.img = el.querySelector('img');
      this.cap = el.querySelector('.lightbox-caption');
      this.counter = el.querySelector('.lightbox-counter');
      el.querySelector('.lightbox-close').addEventListener('click', () => this.close());
      el.querySelector('.lightbox-prev').addEventListener('click', () => this.prev());
      el.querySelector('.lightbox-next').addEventListener('click', () => this.next());
      // 点在遮罩空白处关闭
      el.addEventListener('click', (e) => {
        if (e.target === el) this.close();
      });
      document.addEventListener('keydown', (e) => {
        if (!el.classList.contains('open')) return;
        if (e.key === 'Escape') this.close();
        else if (e.key === 'ArrowLeft') this.prev();
        else if (e.key === 'ArrowRight') this.next();
      });
    },
    open(list, index) {
      if (!Array.isArray(list) || !list.length) return;
      this.ensure();
      this.list = list;
      this.index = Math.max(0, Math.min(index || 0, list.length - 1));
      this.el.classList.toggle('has-list', list.length > 1);
      this.render();
      this.el.classList.add('open');
      document.body.style.overflow = 'hidden';
    },
    close() {
      this.el.classList.remove('open');
      document.body.style.overflow = '';
    },
    render() {
      const item = this.list[this.index] || {};
      this.img.src = item.src || '';
      this.img.alt = item.title || '';
      this.cap.textContent = item.title ? item.title + (item.desc ? ' · ' + item.desc : '') : '';
      this.counter.textContent = this.index + 1 + ' / ' + this.list.length;
    },
    prev() {
      if (this.list.length < 2) return;
      this.index = (this.index - 1 + this.list.length) % this.list.length;
      this.render();
    },
    next() {
      if (this.list.length < 2) return;
      this.index = (this.index + 1) % this.list.length;
      this.render();
    },
  };

  /* ---------------- Markdown / 代码高亮 ---------------- */

  function markdownToHtml(md) {
    if (window.marked && typeof marked.parse === 'function') {
      try {
        if (typeof marked.setOptions === 'function') marked.setOptions({ gfm: true, breaks: true });
      } catch (e) {
        /* 用默认配置 */
      }
      return marked.parse(String(md == null ? '' : md));
    }
    // 没有加载到 marked 时，至少把原文显示出来
    return '<pre>' + escapeHtml(md) + '</pre>';
  }

  // 给容器里的代码块做高亮，并加上语言标签和复制按钮
  function highlightCode(container) {
    const blocks = container.querySelectorAll('pre > code');
    blocks.forEach((code) => {
      const m = /(?:^|\s)language-([\w+-]+)/.exec(code.className || '');
      const lang = m ? m[1] : '';
      if (window.hljs) {
        try {
          // highlightElement 接收 DOM 元素，会自己读取 language-xxx 类名；没有语言名时自动检测
          hljs.highlightElement(code);
        } catch (e) {
          code.classList.add('hljs');
        }
      } else {
        code.classList.add('hljs');
      }
      const pre = code.parentNode;
      if (lang) {
        const label = document.createElement('span');
        label.className = 'code-lang';
        label.textContent = lang;
        pre.appendChild(label);
      }
      const btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.type = 'button';
      btn.innerHTML = icon('copy') + '<span>复制</span>';
      btn.addEventListener('click', () => copyText(code.innerText, '代码已复制'));
      pre.appendChild(btn);
    });
  }

  /* ---------------- 作品（2026年12月7日：从只有图片扩展成四种类型） ---------------- */

  // 作品的四种类型。以前的数据没有 type 字段，都是图片
  const WORK_TYPES = {
    image: { name: '图片', icon: 'image' },
    app: { name: '程序', icon: 'code' },
    video: { name: '视频', icon: 'play' },
    link: { name: '链接', icon: 'link' },
  };

  function workType(work) {
    return work && WORK_TYPES[work.type] ? work.type : 'image';
  }

  // 封面图。以前图片类作品把图存在 src 字段里，没有 cover 的旧数据要认得
  function workCover(work) {
    return (work && (work.cover || work.src)) || '';
  }

  // 在作品页点一件作品会去哪儿：图片在当前页放大（href 为空），
  // 程序和视频进详情页，链接直接在新标签页打开目标网址
  function workTarget(work) {
    const type = workType(work);
    if (type === 'image') return { href: '', external: false };
    if (type === 'link' && work.link) return { href: work.link, external: true };
    return { href: 'work.html?id=' + encodeURIComponent(work.id), external: false };
  }

  // 文件大小：字节数 → "12.3 MB"
  function formatSize(bytes) {
    const n = Number(bytes);
    if (!n || n < 0 || !isFinite(n)) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
    return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  // 视频地址 → 能直接嵌进页面的播放器（认得 B 站、YouTube 和常见的视频文件）。
  // 认不得的返回空字符串，页面上只给"去原站观看"的按钮。
  // 这里写完整的 https：协议相对地址（// 开头）在本地直接打开文件时会指错地方
  function embedVideo(url) {
    const s = String(url || '').trim();
    const frame = (src) =>
      '<div class="video-frame"><iframe src="' +
      escapeHtml(src) +
      '" scrolling="no" border="0" frameborder="no" framespacing="0" allowfullscreen="true" referrerpolicy="no-referrer"></iframe></div>';
    const bili = /bilibili\.com\/video\/(BV[0-9A-Za-z]+)/i.exec(s);
    if (bili) return frame('https://player.bilibili.com/player.html?bvid=' + bili[1] + '&autoplay=0');
    const youtube = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([0-9A-Za-z_-]{6,})/.exec(s);
    if (youtube) return frame('https://www.youtube.com/embed/' + youtube[1]);
    if (/\.(mp4|webm|ogg|mov)([?#].*)?$/i.test(s)) {
      return '<video class="video-file" src="' + escapeHtml(s) + '" controls playsinline preload="metadata"></video>';
    }
    return '';
  }

  /* ---------------- 文章卡片 ---------------- */

  // 按分类名生成固定的色相，让同类文章的占位封面颜色一致
  function categoryHue(name) {
    const s = String(name || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return h;
  }

  function coverHtml(post) {
    if (post.cover) {
      return '<img class="post-cover" src="' + escapeHtml(post.cover) + '" alt="" loading="lazy">';
    }
    const cat = post.category || '随笔';
    const h = categoryHue(cat);
    const bg =
      'linear-gradient(135deg, hsl(' + h + ', 58%, 40%), hsl(' + ((h + 45) % 360) + ', 68%, 22%))';
    return (
      '<div class="post-cover-ph" style="background:' + bg + '"><span>' + escapeHtml(cat) + '</span></div>'
    );
  }

  function postCard(post) {
    const tags = (post.tags || [])
      .map((t) => '<a class="tag" href="posts.html?tag=' + encodeURIComponent(t) + '">' + escapeHtml(t) + '</a>')
      .join('');
    // 外层不能再用 <a>：卡片里的标签本身是链接，<a> 嵌套会被浏览器提前闭合而拆散结构。
    // 改用 article + 标题上的"拉伸链接"（.post-link::after 铺满整张卡片）来实现整卡可点。
    const url = postUrl(post.id);
    return (
      '<article class="post-card reveal">' +
      coverHtml(post) +
      '<div class="post-body">' +
      '<div class="post-meta">' +
      (post.pinned ? '<span class="badge-pin">置顶</span>' : '') +
      '<span class="badge-cat">' +
      escapeHtml(post.category || '未分类') +
      '</span>' +
      '<span>' +
      icon('calendar') +
      escapeHtml(post.date || '') +
      '</span>' +
      '</div>' +
      '<h3 class="post-title"><a class="post-link" href="' +
      url +
      '">' +
      escapeHtml(post.title) +
      '</a></h3>' +
      '<p class="post-summary">' +
      escapeHtml(post.summary || '') +
      '</p>' +
      (tags ? '<div class="post-tags">' + tags + '</div>' : '') +
      '</div></article>'
    );
  }

  /* ---------------- 进入动画 ---------------- */

  let revealObserver = null;

  function observeReveal(scope) {
    const els = Array.prototype.slice.call((scope || document).querySelectorAll('.reveal:not(.visible)'));
    if (!els.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('visible'));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add('visible');
              revealObserver.unobserve(en.target);
            }
          });
        },
        { rootMargin: '0px 0px -40px 0px', threshold: 0.05 }
      );
    }
    els.forEach((el, i) => {
      el.style.transitionDelay = (i % 4) * 60 + 'ms';
      revealObserver.observe(el);
    });
  }

  /* ---------------- Giscus 评论 ---------------- */

  // 评论区只在正式网站上显示：本地双击打开（file://），或用管理工具在本机预览（127.0.0.1 / localhost），都隐藏
  function commentsAllowed(protocol, hostname) {
    if (!/^https?:$/.test(protocol)) return false;
    return !/^(127\.0\.0\.1|localhost)$/.test(hostname);
  }

  // 站点设置里四项参数齐全才加载评论
  function loadGiscus(container) {
    const g = SITE.giscus || {};
    if (!g.repo || !g.repoId || !g.category || !g.categoryId) return false;
    const s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.setAttribute('data-repo', g.repo);
    s.setAttribute('data-repo-id', g.repoId);
    s.setAttribute('data-category', g.category);
    s.setAttribute('data-category-id', g.categoryId);
    // 所有文章的页面路径都是 post.html（只有 ?id= 不同），必须按 og:title（文章标题）来对应讨论区
    s.setAttribute('data-mapping', 'og:title');
    s.setAttribute('data-strict', '1');
    s.setAttribute('data-reactions-enabled', '1');
    s.setAttribute('data-emit-metadata', '0');
    s.setAttribute('data-input-position', 'top');
    s.setAttribute('data-theme', isDark() ? 'dark' : 'light');
    s.setAttribute('data-lang', 'zh-CN');
    s.setAttribute('data-loading', 'lazy');
    s.crossOrigin = 'anonymous';
    s.async = true;
    container.appendChild(s);
    return true;
  }

  /* ---------------- Live2D 看板娘 ---------------- */

  function initLive2D() {
    const fx = SITE.effects || {};
    if (fx.live2d === false) return;
    // 手机屏幕太窄，看板娘会挡住内容，只在平板及以上宽度加载
    if (window.innerWidth < 900) return;
    loadScript('https://cdn.jsdelivr.net/gh/stevenjoezhang/live2d-widget@latest/autoload.js').catch(
      () => {}
    );
  }

  /* ---------------- 对外接口 ---------------- */

  window.Blog = {
    SITE,
    escapeHtml,
    escapeRegExp,
    loadScript,
    getQuery,
    isDark,
    setTheme,
    toggleTheme,
    postUrl,
    sortPosts,
    setPageTitle,
    copyText,
    icon,
    socialLinksHtml,
    toast,
    Lightbox,
    markdownToHtml,
    highlightCode,
    postCard,
    coverHtml,
    WORK_TYPES,
    workType,
    workCover,
    workTarget,
    formatSize,
    embedVideo,
    categoryHue,
    observeReveal,
    initProgressBar,
    commentsAllowed,
    loadGiscus,
    redrawStars: () => {
      if (starfieldRedraw) starfieldRedraw();
    },
  };

  /* ---------------- 启动 ---------------- */

  function init() {
    buildNav();
    buildFooter();
    initToTop();
    initStarfield();
    initParticles();
    initLive2D();
    // "减少动画"模式下星空是静止的，切换主题后需要手动重绘一次
    const themeBtn = document.getElementById('themeBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        if (reducedMotion && starfieldRedraw) starfieldRedraw();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
