/**
 * jira-china-theme.js  v2.1
 * 行政办公风格主题 — 前端核心逻辑
 *
 * 改动 v2.1：
 *  1. 二级菜单：等待 Jira dropdown2 渲染完毕后用 MutationObserver 追加子项
 *  2. Logo 替换：侧边栏 + 原 header Logo 文字统一改为"项目管理"
 *  3. 配置页风格由后端模板负责，JS 仅做交互增强
 */
;(function (AJS, $) {
    'use strict';

    /* ------------------------------------------------------------------ 常量 */
    var PLUGIN_KEY   = 'com.jingao.jira.theme.jira-china-theme';
    var REST_BASE    = AJS.contextPath() + '/rest/jira-china-theme/1.0';
    var LS_THEME     = PLUGIN_KEY + '.activeTheme';
    var LS_COLLAPSED = PLUGIN_KEY + '.navCollapsed';
    var LOGO_TEXT    = '项目管理';

    /* ------------------------------------------------------------------ 工具 */
    function log(msg) {
        if (window.console && console.log) {
            console.log('[JCT] ' + msg);
        }
    }

    function isLoginPage() {
        return document.body.classList.contains('login-page') ||
               !!document.getElementById('login-form');
    }

    function escapeHTML(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escapeAttr(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ 配置加载 */
    function loadConfig(callback) {
        $.ajax({
            url: REST_BASE + '/config',
            type: 'GET',
            dataType: 'json',
            success: function (config) { callback(null, config); },
            error: function () {
                callback(null, {
                    activeTheme: 'palace-red',
                    songFontEnabled: true,
                    sideNavEnabled: true,
                    loginThemeEnabled: true
                });
            }
        });
    }

    /* ------------------------------------------------------------------ body 属性应用 */
    function applyTheme(config) {
        var body = document.body;
        var themeName = localStorage.getItem(LS_THEME) || config.activeTheme || 'palace-red';
        body.setAttribute('data-jct-theme', themeName);

        if (config.songFontEnabled) {
            body.classList.add('jct-font-enabled');
        } else {
            body.classList.remove('jct-font-enabled');
        }

        if (config.sideNavEnabled && !isLoginPage()) {
            body.classList.add('jct-sidenav-active');
        }

        if (localStorage.getItem(LS_COLLAPSED) === 'true') {
            body.classList.add('jct-nav-collapsed');
        }

        log('主题已应用: ' + themeName);
    }

    /* ================================================================
       Logo 替换
       将原 header 中所有 Jira Logo 文本节点替换为"项目管理"
       ================================================================ */
    function replaceLogo() {
        // 替换 header 中的 logo 文字（多种选择器兼容 Jira 8.x）
        var selectors = [
            '#header .aui-header-logo-text',
            '#logo .logo-text',
            '.aui-header-logo .aui-header-logo-text',
            '#header-logo span'
        ];
        selectors.forEach(function (sel) {
            document.querySelectorAll(sel).forEach(function (el) {
                if (el.textContent.trim()) {
                    el.textContent = LOGO_TEXT;
                }
            });
        });

        // 替换 <title> 中的 "JIRA" 前缀（保留页面名称部分）
        if (document.title && document.title.indexOf('Jira') !== -1) {
            document.title = document.title.replace(/^Jira\s*[-|–]\s*/i, LOGO_TEXT + ' - ');
        }

        // 替换 header logo 链接上的 title 属性
        var logoLink = document.querySelector('#header a.aui-header-logo, #logo a');
        if (logoLink) {
            logoLink.setAttribute('title', LOGO_TEXT);
        }

        log('Logo 已替换为: ' + LOGO_TEXT);
    }

    /* ================================================================
       左侧导航构建
       核心策略：
         1. 先用静态兜底数据快速渲染（确保 DOM 可见）
         2. 用 MutationObserver 监听 Jira dropdown2 面板渲染
         3. 每当发现新 dropdown2 内容时，回填对应侧边栏子项
       ================================================================ */
    function buildSideNav(config) {
        if (document.getElementById('jct-side-nav')) return;

        var nav = document.createElement('nav');
        nav.id = 'jct-side-nav';
        nav.setAttribute('aria-label', '主导航');
        nav.innerHTML = buildNavHTML();
        document.body.insertBefore(nav, document.body.firstChild);

        // 折叠按钮
        var toggleBtn = document.getElementById('jct-nav-toggle');
        if (toggleBtn) toggleBtn.addEventListener('click', toggleNavCollapse);

        // 主题切换按钮高亮
        var currentTheme = document.body.getAttribute('data-jct-theme') || 'palace-red';
        document.querySelectorAll('.jct-theme-btn').forEach(function (btn) {
            if (btn.getAttribute('data-theme') === currentTheme) {
                btn.classList.add('jct-theme-btn-active');
            }
        });

        // 等 Jira 的 header nav 渲染完毕后提取二级菜单
        waitForHeaderNav(function () {
            populateSubMenusFromHeader();
            highlightActiveNavItem();
        });

        bindSubMenuToggle();
        log('左侧导航已构建');
    }

    /* ---- 等待 #header .aui-nav 出现（最多 5 秒）---- */
    function waitForHeaderNav(callback) {
        var maxWait = 5000;
        var interval = 200;
        var elapsed = 0;
        function check() {
            var nav = document.querySelector('#header .aui-nav');
            if (nav && nav.children.length > 0) {
                callback();
                return;
            }
            elapsed += interval;
            if (elapsed < maxWait) {
                setTimeout(check, interval);
            } else {
                // 超时也调一下，用静态兜底
                callback();
            }
        }
        check();
    }

    /* ---- 从 header 抓取二级菜单并填入侧边栏 ---- */
    function populateSubMenusFromHeader() {
        // Jira 8.x header 一级导航结构：
        //   #header .aui-nav > li > a[aria-controls="xxx"]
        //   #xxx .aui-dropdown2-section a  (异步注入)
        var headerItems = document.querySelectorAll('#header .aui-nav > li');
        if (!headerItems.length) {
            log('header nav 为空，使用静态导航');
            return;
        }

        headerItems.forEach(function (li) {
            var topLink = li.querySelector(':scope > a, :scope > span > a');
            if (!topLink) return;

            var label = topLink.textContent.trim();
            if (!label) return;

            // 在侧边栏中找到对应的 li（通过标签文字匹配）
            var sideItem = findSideNavItemByLabel(label);
            if (!sideItem) return;

            // 查找已经渲染出的下拉内容
            var dropdownId = topLink.getAttribute('aria-controls') ||
                             topLink.getAttribute('data-dropdown2-trigger');
            if (dropdownId) {
                var dropdownEl = document.getElementById(dropdownId);
                if (dropdownEl) {
                    appendSubItemsFromDropdown(sideItem, dropdownEl);
                } else {
                    // 未渲染时用 MutationObserver 等待
                    observeDropdown(dropdownId, sideItem, topLink);
                }
            }

            // 兜底：直接抓 li 下的所有 a
            var directLinks = li.querySelectorAll('.aui-dropdown2 a, .dropdown-menu a, [role="menu"] a');
            if (directLinks.length > 0) {
                appendSubItemsFromLinks(sideItem, directLinks);
            }
        });
    }

    /* ---- 将 dropdown 内的链接转为侧边栏子项 ---- */
    function appendSubItemsFromDropdown(sideItem, dropdownEl) {
        var links = dropdownEl.querySelectorAll('a[href]');
        if (!links.length) return;
        appendSubItemsFromLinks(sideItem, links);
    }

    function appendSubItemsFromLinks(sideItem, links) {
        // 找或创建子列表
        var sub = sideItem.querySelector(':scope > .jct-nav-sub');
        if (!sub) {
            sub = document.createElement('ul');
            sub.className = 'jct-nav-sub';
            sub.setAttribute('role', 'menu');
            sideItem.appendChild(sub);
            // 父项变为可展开
            sideItem.classList.add('jct-has-children');
            var parentLink = sideItem.querySelector(':scope > a');
            if (parentLink) {
                parentLink.setAttribute('aria-haspopup', 'true');
                parentLink.setAttribute('aria-expanded', 'false');
                // 箭头
                if (!parentLink.querySelector('.jct-nav-arrow')) {
                    var arrow = document.createElement('span');
                    arrow.className = 'jct-nav-arrow jct-nav-label';
                    arrow.innerHTML = '&#9660;';
                    arrow.style.marginLeft = 'auto';
                    parentLink.appendChild(arrow);
                }
            }
        } else {
            // 清空旧子项，避免重复
            sub.innerHTML = '';
        }

        // 去重：记录已加入的 href
        var seen = {};
        links.forEach(function (a) {
            var href = a.href || '';
            var text = a.textContent.trim();
            if (!text || !href || seen[href]) return;
            // 过滤分隔线和无意义文字
            if (text === '-' || text === '') return;
            seen[href] = true;

            var li = document.createElement('li');
            li.className = 'jct-nav-item';
            li.setAttribute('data-url', href);

            var link = document.createElement('a');
            link.href = href;
            link.setAttribute('role', 'menuitem');
            link.innerHTML =
                '<span class="aui-icon aui-icon-small aui-iconfont-nav-bullets jct-nav-icon"></span>' +
                '<span class="jct-nav-label">' + escapeHTML(text) + '</span>';
            li.appendChild(link);
            sub.appendChild(li);
        });

        log('子菜单已填充: ' + links.length + ' 项');
    }

    /* ---- 用 MutationObserver 等待 dropdown DOM 注入 ---- */
    function observeDropdown(dropdownId, sideItem, triggerLink) {
        // 先模拟一次悬停触发 Jira 懒加载
        if (triggerLink) {
            try {
                triggerLink.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
                triggerLink.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
            } catch (e) { /* ignore */ }
        }

        var observer = new MutationObserver(function (mutations, obs) {
            var dropdownEl = document.getElementById(dropdownId);
            if (dropdownEl && dropdownEl.querySelectorAll('a[href]').length > 0) {
                appendSubItemsFromDropdown(sideItem, dropdownEl);
                obs.disconnect();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });

        // 10 秒后自动停止观察
        setTimeout(function () { observer.disconnect(); }, 10000);
    }

    /* ---- 通过标签文字在侧边栏找对应 li ---- */
    function findSideNavItemByLabel(label) {
        var items = document.querySelectorAll('#jct-side-nav .jct-nav-item');
        for (var i = 0; i < items.length; i++) {
            var labelEl = items[i].querySelector(':scope > a .jct-nav-label');
            if (labelEl && labelEl.textContent.trim() === label) {
                return items[i];
            }
        }
        return null;
    }

    /* ---- 构建初始导航 HTML（一级项，二级项稍后填充）---- */
    function buildNavHTML() {
        var ctx = AJS.contextPath();
        var html = '';

        // LOGO 区
        html += '<div class="jct-nav-logo">';
        html += '  <a href="' + escapeAttr(ctx + '/secure/Dashboard.jspa') + '" style="display:flex;align-items:center;text-decoration:none;overflow:hidden">';
        html += '    <span class="jct-nav-logo-icon">&#xe613;</span>';
        html += '    <span class="jct-nav-logo-text">' + escapeHTML(LOGO_TEXT) + '</span>';
        html += '  </a>';
        html += '  <button id="jct-nav-toggle" title="折叠/展开" aria-label="折叠导航">&#9664;</button>';
        html += '</div>';

        // 主导航列表（从 header 提取一级条目，兜底用静态数据）
        html += '<ul class="jct-nav-list" role="menubar">';
        html += buildPrimaryNavItems(ctx);
        html += '</ul>';

        // 底部：主题切换
        html += '<div class="jct-nav-footer">';
        html += '  <div class="jct-nav-theme-label jct-nav-group-title jct-nav-label">主题</div>';
        html += '  <div class="jct-theme-switcher">';
        html += '    <button class="jct-theme-btn" data-theme="palace-red">故宫红</button>';
        html += '    <button class="jct-theme-btn" data-theme="tech-gray">科技灰</button>';
        html += '  </div>';
        html += '</div>';

        return html;
    }

    /* ---- 一级导航项：优先从 header DOM 提取，兜底静态 ---- */
    function buildPrimaryNavItems(ctx) {
        var html = '';

        // 从 header 提取
        var headerItems = document.querySelectorAll('#header .aui-nav > li');
        if (headerItems.length > 0) {
            headerItems.forEach(function (li) {
                var a = li.querySelector(':scope > a, :scope > span > a');
                if (!a) return;
                var label = a.textContent.trim();
                if (!label) return;
                html += buildNavItemHTML({ label: label, url: a.href, icon: resolveIcon(label) });
            });
            return html;
        }

        // 静态兜底（Jira 8.20 标准菜单）
        var staticItems = [
            { label: 'Dashboard',    url: ctx + '/secure/Dashboard.jspa',           icon: 'aui-iconfont-home-filled' },
            { label: '项目',         url: ctx + '/secure/BrowseProjects.jspa',      icon: 'aui-iconfont-roadmap' },
            { label: '问题',         url: ctx + '/issues/?jql=',                    icon: 'aui-iconfont-issue' },
            { label: '看板',         url: ctx + '/secure/ManageRapidViews.jspa',    icon: 'aui-iconfont-sprint' }
        ];
        staticItems.forEach(function (item) {
            html += buildNavItemHTML(item);
        });
        return html;
    }

    function buildNavItemHTML(item) {
        var html = '<li class="jct-nav-item" data-url="' + escapeAttr(item.url || '') + '">';
        html += '<a href="' + escapeAttr(item.url || '#') + '" role="menuitem">';
        html += '<span class="aui-icon aui-icon-small ' + escapeAttr(item.icon || 'aui-iconfont-nav-bullets') + ' jct-nav-icon"></span>';
        html += '<span class="jct-nav-label">' + escapeHTML(item.label) + '</span>';
        html += '</a>';
        html += '</li>';
        return html;
    }

    /* ---- 根据常见标签推断图标 ---- */
    function resolveIcon(label) {
        var map = {
            'Dashboard': 'aui-iconfont-home-filled',
            '项目': 'aui-iconfont-roadmap',
            'Projects': 'aui-iconfont-roadmap',
            '问题': 'aui-iconfont-issue',
            'Issues': 'aui-iconfont-issue',
            '看板': 'aui-iconfont-sprint',
            'Boards': 'aui-iconfont-sprint',
            '搜索': 'aui-iconfont-search',
            'Components': 'aui-iconfont-component',
            'Releases': 'aui-iconfont-version',
            'People': 'aui-iconfont-people',
            'Apps': 'aui-iconfont-addon'
        };
        return map[label] || 'aui-iconfont-nav-bullets';
    }

    /* ------------------------------------------------------------------ 高亮当前项 */
    function highlightActiveNavItem() {
        var current = window.location.pathname + window.location.search;
        document.querySelectorAll('#jct-side-nav .jct-nav-item[data-url]').forEach(function (li) {
            var url = li.getAttribute('data-url') || '';
            try {
                var path = new URL(url, window.location.origin).pathname;
                if (path.length > 1 && current.indexOf(path) === 0) {
                    li.classList.add('active');
                }
            } catch (e) { /* ignore */ }
        });

        // 展开包含激活子项的父项
        document.querySelectorAll('#jct-side-nav .jct-nav-sub .jct-nav-item.active').forEach(function (li) {
            var parent = li.closest('#jct-side-nav > ul > .jct-nav-item');
            if (parent) {
                parent.classList.add('open');
                var arrow = parent.querySelector('.jct-nav-arrow');
                if (arrow) arrow.innerHTML = '&#9650;';
                var parentLink = parent.querySelector(':scope > a');
                if (parentLink) parentLink.setAttribute('aria-expanded', 'true');
            }
        });
    }

    /* ------------------------------------------------------------------ 二级菜单展开 */
    function bindSubMenuToggle() {
        document.addEventListener('click', function (e) {
            var sideNav = document.getElementById('jct-side-nav');
            if (!sideNav) return;

            var navItem = e.target.closest && e.target.closest('#jct-side-nav > ul > .jct-nav-item');
            if (!navItem) return;

            var sub = navItem.querySelector(':scope > .jct-nav-sub');
            if (!sub) {
                // 该项还没子菜单 → 允许正常跳转
                return;
            }

            // 有子菜单 → 阻止跳转，展开/折叠
            var link = e.target.closest('a');
            if (link) {
                e.preventDefault();
                var isOpen = navItem.classList.toggle('open');
                var arrow = navItem.querySelector(':scope > a .jct-nav-arrow');
                if (arrow) arrow.innerHTML = isOpen ? '&#9650;' : '&#9660;';
                var topLink = navItem.querySelector(':scope > a');
                if (topLink) topLink.setAttribute('aria-expanded', String(isOpen));

                // 如果展开时子项还未填充，主动触发一次 header dropdown
                if (isOpen && sub.children.length === 0) {
                    triggerHeaderDropdownForItem(navItem);
                }
            }
        });
    }

    /* 触发 header 对应菜单的 mouseover，让 Jira 懒加载内容 */
    function triggerHeaderDropdownForItem(sideItem) {
        var sideLabel = (sideItem.querySelector(':scope > a .jct-nav-label') || {}).textContent || '';
        if (!sideLabel) return;

        var headerItems = document.querySelectorAll('#header .aui-nav > li');
        headerItems.forEach(function (li) {
            var a = li.querySelector(':scope > a, :scope > span > a');
            if (!a) return;
            if (a.textContent.trim() !== sideLabel) return;

            try {
                a.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
                a.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                a.click(); // 触发 dropdown2 内容加载
            } catch (ex) { /* ignore */ }

            // 300ms 后重新抓取
            setTimeout(function () {
                populateSubMenusFromHeader();
                highlightActiveNavItem();
            }, 300);
        });
    }

    /* ------------------------------------------------------------------ 折叠导航 */
    function toggleNavCollapse() {
        var collapsed = document.body.classList.toggle('jct-nav-collapsed');
        localStorage.setItem(LS_COLLAPSED, String(collapsed));
        var btn = document.getElementById('jct-nav-toggle');
        if (btn) btn.innerHTML = collapsed ? '&#9654;' : '&#9664;';
    }

    /* ------------------------------------------------------------------ 主题切换 */
    function bindThemeSwitcher() {
        document.addEventListener('click', function (e) {
            var btn = e.target.closest && e.target.closest('.jct-theme-btn');
            if (!btn) return;
            var newTheme = btn.getAttribute('data-theme');
            if (!newTheme) return;

            document.body.setAttribute('data-jct-theme', newTheme);
            localStorage.setItem(LS_THEME, newTheme);

            // 按钮高亮切换
            document.querySelectorAll('.jct-theme-btn').forEach(function (b) {
                b.classList.toggle('jct-theme-btn-active', b.getAttribute('data-theme') === newTheme);
            });

            $.ajax({
                url: REST_BASE + '/config',
                type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ activeTheme: newTheme }),
                error: function () { log('主题同步服务端失败（本地已生效）'); }
            });
        });
    }

    /* ------------------------------------------------------------------ 登录页增强 */
    function enhanceLoginPage() {
        var errorMsgs = document.querySelectorAll('.aui-message-error, .error-area, #usernameerror, #passworderror');
        errorMsgs.forEach(function (el) {
            el.style.display = el.textContent.trim() ? 'block' : 'none';
        });
        log('登录页增强完成');
    }

    /* ================================================================
       入口
       ================================================================ */
    function init() {
        loadConfig(function (err, config) {
            applyTheme(config);

            if (isLoginPage()) {
                if (config.loginThemeEnabled) enhanceLoginPage();
                return;
            }

            // 替换 Logo
            replaceLogo();

            if (config.sideNavEnabled) {
                if (document.readyState === 'complete' || document.readyState === 'interactive') {
                    buildSideNav(config);
                } else {
                    document.addEventListener('DOMContentLoaded', function () { buildSideNav(config); });
                }
                bindThemeSwitcher();
            }
        });
    }

    if (AJS && AJS.toInit) {
        AJS.toInit(init);
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

}(window.AJS || {}, window.jQuery || window.$));
