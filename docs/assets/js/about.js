/* ==========================================================
   关于页脚本：头像、昵称、简介、社交链接 + Markdown 正文
   依赖：common.js（window.Blog）、marked、data/about.js（window.ABOUT）
   ========================================================== */
(function () {
  'use strict';

  const B = window.Blog;
  const SITE = B.SITE;

  function main() {
    B.setPageTitle('关于');

    if (SITE.avatar) document.getElementById('aboutAvatar').src = SITE.avatar;
    document.getElementById('aboutName').textContent = SITE.author || SITE.title || '';
    document.getElementById('aboutBio').textContent = SITE.subtitle || '';

    const social = document.getElementById('aboutSocial');
    const socialHtml = B.socialLinksHtml('social-btn');
    social.innerHTML = socialHtml;
    if (!socialHtml) social.style.display = 'none';

    const content = document.getElementById('aboutContent');
    const md = window.ABOUT ? window.ABOUT.markdown : '';
    content.innerHTML =
      typeof md === 'string' && md.trim()
        ? B.markdownToHtml(md)
        : '<div class="empty-tip">还没有填写内容，请在「博客管理工具」的"关于页"选项卡中编辑。</div>';
    B.highlightCode(content);

    // 站外链接在新标签页打开
    content.querySelectorAll('a[href^="http"]').forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
