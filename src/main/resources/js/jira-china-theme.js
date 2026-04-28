/**
 * jira-china-theme.js  v2.2
 *
 * 修复：
 *  1. 齿轮/头像刷新后消失：改用精准选择器只处理 primary nav，
 *     secondary nav 完全不动
 *  2. 项目/问题/看板二级菜单：改用 Jira REST API 直接拉取数据，
 *     不再依赖 DOM 懒加载触发
 *  3. 配置页保留左侧菜单：配置页通过正常 Jira 页面加载，
 *     左侧菜单自动呈现
 */
;(function (AJS, $) {
    'use strict';

    var PLUGIN_KEY   = 'com.jingao.jira.theme.jira-china-theme';
    var REST_BASE    = AJS.contextPath() + '/rest/jira-china-theme/1.0';
    var LS_THEME     = PLUGIN_KEY + '.activeTheme';
    var LS_COLLAPSED = PLUGIN_KEY + '.navCollapsed';
    var LOGO_TEXT    = '项目管理';

    /* ------------------------------------------------------------------ 工具 */
    function log(msg) {
        window.console && console.log('[JCT] ' + msg);
    }

    function isLoginPage() {
        return document.body.classList.contains('login-page') ||
               !!document.getElementById('login-form');
    }

    function escapeHTML(str) {
        return String(str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escapeAttr(str) {
        return String(str)
            .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ 配置加载 */
    function loadConfig(callback) {
        $.ajax({
            url: REST_BASE + '/config', type: 'GET', dataType: 'json',
            success: function (cfg) { callback(cfg); },
            error: function () {
                callback({ activeTheme: 'palace-red', songFontEnabled: true,
                           sideNavEnabled: true, loginThemeEnabled: true });
            }
        });
    }

    /* ------------------------------------------------------------------ body 属性 */
    function applyTheme(cfg) {
        var body = document.body;
        var theme = localStorage.getItem(LS_THEME) || cfg.activeTheme || 'palace-red';
        body.setAttribute('data-jct-theme', theme);
        body.classList.toggle('jct-font-enabled', !!cfg.songFontEnabled);
        if (cfg.sideNavEnabled && !isLoginPage()) {
            body.classList.add('jct-sidenav-active');
        }
        if (localStorage.getItem(LS_COLLAPSED) === 'true') {
            body.classList.add('jct-nav-collapsed');
        }
    }

    /* ================================================================
       Logo 替换
       ================================================================ */
    function replaceLogo() {
        [
            '#header .aui-header-logo-text',
            '#logo .logo-text',
            '.aui-header-logo .aui-header-logo-text',
            '#header-logo span'
        ].forEach(function (sel) {
            document.querySelectorAll(sel).forEach(function (el) {
                if (el.textContent.trim()) el.textContent = LOGO_TEXT;
            });
        });
        if (document.title) {
            document.title = document.title.replace(/^Jira\s*[-–|]\s*/i, LOGO_TEXT + ' - ');
        }
        var logoLink = document.querySelector('#header a.aui-header-logo, #logo a');
        if (logoLink) logoLink.setAttribute('title', LOGO_TEXT);
    }

    /* ================================================================
       获取 Jira 菜单数据（REST API）
       Jira 8.20 提供：
         /rest/menu/latest/menus  → 所有顶级菜单及子菜单
       ================================================================ */
    var MENU_CACHE = null;

    function fetchJiraMenus(callback) {
        if (MENU_CACHE) { callback(MENU_CACHE); return; }
        $.ajax({
            url: AJS.contextPath() + '/rest/menu/latest/menus',
            type: 'GET',
            dataType: 'json',
            success: function (data) {
                MENU_CACHE = data;
                callback(data);
            },
            error: function () {
                // 降级：只用 DOM 抓取一级项
                callback(null);
            }
        });
    }

    /* ================================================================
       构建左侧导航
       ================================================================ */
    function buildSideNav(cfg) {
        if (document.getElementById('jct-side-nav')) return;

        // 先插入骨架（Logo + 空列表），一级项等 REST 数据后填充
        var nav = document.createElement('nav');
        nav.id = 'jct-side-nav';
        nav.setAttribute('aria-label', '主导航');
        nav.innerHTML = buildSkeletonHTML();
        document.body.insertBefore(nav, document.body.firstChild);

        var btn = document.getElementById('jct-nav-toggle');
        if (btn) btn.addEventListener('click', toggleNavCollapse);

        syncThemeBtns();
        bindSubMenuToggle();
        bindThemeSwitcher();

        // 用 REST API 拉取完整菜单树
        fetchJiraMenus(function (menus) {
            if (menus && menus.groups) {
                populateFromApiMenus(menus.groups);
            } else {
                // API 不可用，从 header DOM 抓取一级项
                waitForPrimaryNav(function () {
                    populateFromHeaderDOM();
                });
            }
            highlightActiveNavItem();
        });
    }

    /* ---- 骨架 HTML（只有 Logo + 空 ul + 主题切换器）---- */
    function buildSkeletonHTML() {
        var ctx = AJS.contextPath();
        var html = '';
        html += '<div class="jct-nav-logo">';
        html +=   '<a href="' + escapeAttr(ctx + '/secure/Dashboard.jspa') +
                  '" style="display:flex;align-items:center;text-decoration:none;overflow:hidden">';
        html +=     '<span class="jct-nav-logo-icon">&#9733;</span>';
        html +=     '<span class="jct-nav-logo-text">' + escapeHTML(LOGO_TEXT) + '</span>';
        html +=   '</a>';
        html +=   '<button id="jct-nav-toggle" title="折叠/展开" aria-label="折叠导航">&#9664;</button>';
        html += '</div>';
        html += '<ul id="jct-nav-list" class="jct-nav-list" role="menubar"></ul>';
        html += '<div class="jct-nav-footer">';
        html +=   '<div class="jct-nav-group-title jct-nav-label">主题</div>';
        html +=   '<div class="jct-theme-switcher">';
        html +=     '<button class="jct-theme-btn" data-theme="palace-red">故宫红</button>';
        html +=     '<button class="jct-theme-btn" data-theme="tech-gray">科技灰</button>';
        html +=   '</div>';
        html += '</div>';
        return html;
    }

    /* ================================================================
       方案 A：从 Jira REST /rest/menu/latest/menus 填充
       数据结构：
         { groups: [{ id, label, items: [{ id, label, url, items:[] }] }] }
       ================================================================ */
    function populateFromApiMenus(groups) {
        var list = document.getElementById('jct-nav-list');
        if (!list) return;
        list.innerHTML = '';

        groups.forEach(function (group) {
            if (!group.items || !group.items.length) return;
            // 每个 group 直接作为一级导航项（Jira menu API 的 group 就是顶级菜单）
            group.items.forEach(function (item) {
                list.appendChild(buildApiNavItem(item));
            });
        });

        log('REST菜单已填充: ' + groups.length + ' 组');
    }

    function buildApiNavItem(item) {
        var hasChildren = item.items && item.items.length > 0;
        var li = document.createElement('li');
        li.className = 'jct-nav-item';
        if (item.url) li.setAttribute('data-url', item.url);

        var a = document.createElement('a');
        a.href = item.url || '#';
        a.setAttribute('role', 'menuitem');
        if (hasChildren) {
            a.setAttribute('aria-haspopup', 'true');
            a.setAttribute('aria-expanded', 'false');
        }

        var icon = document.createElement('span');
        icon.className = 'aui-icon aui-icon-small ' + resolveIcon(item.label) + ' jct-nav-icon';

        var labelEl = document.createElement('span');
        labelEl.className = 'jct-nav-label';
        labelEl.textContent = item.label || '';

        a.appendChild(icon);
        a.appendChild(labelEl);

        if (hasChildren) {
            var arrow = document.createElement('span');
            arrow.className = 'jct-nav-arrow jct-nav-label';
            arrow.innerHTML = '&#9660;';
            arrow.style.marginLeft = 'auto';
            a.appendChild(arrow);
        }

        li.appendChild(a);

        if (hasChildren) {
            var sub = document.createElement('ul');
            sub.className = 'jct-nav-sub';
            sub.setAttribute('role', 'menu');
            item.items.forEach(function (child) {
                sub.appendChild(buildApiNavItem(child));
            });
            li.appendChild(sub);
        }

        return li;
    }

    /* ================================================================
       方案 B（降级）：从 header DOM 抓取一级项
       只抓 .aui-header-primary 内的 .aui-nav，绝对不碰 secondary
       ================================================================ */
    function waitForPrimaryNav(callback) {
        var elapsed = 0;
        function check() {
            var primaryNav = document.querySelector(
                '#header .aui-header-primary .aui-nav, ' +
                '#header .aui-header-primary > nav > ul'
            );
            if (primaryNav && primaryNav.children.length > 0) {
                callback(primaryNav);
            } else if (elapsed < 5000) {
                elapsed += 200;
                setTimeout(check, 200);
            } else {
                callback(null);
            }
        }
        check();
    }

    function populateFromHeaderDOM(primaryNav) {
        var list = document.getElementById('jct-nav-list');
        if (!list) return;
        list.innerHTML = '';

        // 只处理 primary nav 的 li，不碰 secondary
        var selector = primaryNav
            ? ':scope > li'
            : '#header .aui-header-primary .aui-nav > li, ' +
              '#header .aui-header-primary > nav > ul > li';

        var items = primaryNav
            ? primaryNav.querySelectorAll(':scope > li')
            : document.querySelectorAll(
                '#header .aui-header-primary .aui-nav > li');

        if (!items || !items.length) {
            populateFallbackNav(list);
            return;
        }

        items.forEach(function (li) {
            var a = li.querySelector(':scope > a, :scope > span > a');
            if (!a) return;
            var label = a.textContent.trim();
            if (!label) return;

            var navLi = document.createElement('li');
            navLi.className = 'jct-nav-item';
            navLi.setAttribute('data-url', a.href || '');

            var link = document.createElement('a');
            link.href = a.href || '#';
            link.setAttribute('role', 'menuitem');

            var iconEl = document.createElement('span');
            iconEl.className = 'aui-icon aui-icon-small ' + resolveIcon(label) + ' jct-nav-icon';
            var labelEl = document.createElement('span');
            labelEl.className = 'jct-nav-label';
            labelEl.textContent = label;

            link.appendChild(iconEl);
            link.appendChild(labelEl);
            navLi.appendChild(link);
            list.appendChild(navLi);

            // 尝试抓已渲染的 dropdown 子项
            var dropId = a.getAttribute('aria-controls');
            if (dropId) {
                var drop = document.getElementById(dropId);
                if (drop) {
                    appendSubItemsFromDropdown(navLi, drop);
                }
            }
        });

        log('DOM菜单已填充（降级模式）');
    }

    function populateFallbackNav(list) {
        var ctx = AJS.contextPath();
        var items = [
            { label: 'Dashboard', url: ctx + '/secure/Dashboard.jspa' },
            { label: '项目',      url: ctx + '/secure/BrowseProjects.jspa' },
            { label: '问题',      url: ctx + '/issues/?jql=' },
            { label: '看板',      url: ctx + '/secure/ManageRapidViews.jspa' }
        ];
        items.forEach(function (item) {
            var li = document.createElement('li');
            li.className = 'jct-nav-item';
            li.setAttribute('data-url', item.url);
            li.innerHTML = '<a href="' + escapeAttr(item.url) + '" role="menuitem">' +
                '<span class="aui-icon aui-icon-small ' + resolveIcon(item.label) + ' jct-nav-icon"></span>' +
                '<span class="jct-nav-label">' + escapeHTML(item.label) + '</span></a>';
            list.appendChild(li);
        });
    }

    /* ================================================================
       追加子菜单项（从已渲染的 dropdown 元素）
       ================================================================ */
    function appendSubItemsFromDropdown(sideItem, dropdownEl) {
        var links = dropdownEl.querySelectorAll('a[href]');
        if (!links.length) return;

        var sub = sideItem.querySelector(':scope > .jct-nav-sub');
        if (!sub) {
            sub = document.createElement('ul');
            sub.className = 'jct-nav-sub';
            sub.setAttribute('role', 'menu');
            sideItem.appendChild(sub);

            var parentLink = sideItem.querySelector(':scope > a');
            if (parentLink) {
                parentLink.setAttribute('aria-haspopup', 'true');
                parentLink.setAttribute('aria-expanded', 'false');
                if (!parentLink.querySelector('.jct-nav-arrow')) {
                    var arrow = document.createElement('span');
                    arrow.className = 'jct-nav-arrow jct-nav-label';
                    arrow.innerHTML = '&#9660;';
                    arrow.style.marginLeft = 'auto';
                    parentLink.appendChild(arrow);
                }
            }
        } else {
            sub.innerHTML = '';
        }

        var seen = {};
        links.forEach(function (a) {
            var href = a.href || '';
            var text = a.textContent.trim();
            if (!text || !href || seen[href] || text === '-') return;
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
    }

    /* ================================================================
       高亮当前页面对应菜单项
       ================================================================ */
    function highlightActiveNavItem() {
        var current = window.location.pathname + window.location.search;
        document.querySelectorAll('#jct-side-nav .jct-nav-item[data-url]').forEach(function (li) {
            li.classList.remove('active');
            var url = li.getAttribute('data-url') || '';
            try {
                var path = new URL(url, window.location.origin).pathname;
                if (path.length > 1 && current.indexOf(path) === 0) li.classList.add('active');
            } catch (e) { /* ignore */ }
        });
        // 展开包含激活子项的父项
        document.querySelectorAll('#jct-side-nav .jct-nav-sub .jct-nav-item.active').forEach(function (li) {
            var parent = li.closest('#jct-side-nav .jct-nav-list > .jct-nav-item');
            if (!parent) return;
            parent.classList.add('open');
            var arrow = parent.querySelector(':scope > a .jct-nav-arrow');
            if (arrow) arrow.innerHTML = '&#9650;';
            var pl = parent.querySelector(':scope > a');
            if (pl) pl.setAttribute('aria-expanded', 'true');
        });
    }

    /* ================================================================
       二级菜单展开 / 折叠
       ================================================================ */
    function bindSubMenuToggle() {
        document.addEventListener('click', function (e) {
            if (!document.getElementById('jct-side-nav')) return;

            // 只处理侧边栏一级菜单项的点击
            var navItem = e.target.closest && e.target.closest('#jct-side-nav .jct-nav-list > .jct-nav-item');
            if (!navItem) return;

            var sub = navItem.querySelector(':scope > .jct-nav-sub');
            if (!sub) return; // 没有子菜单，正常跳转

            var link = e.target.closest('a');
            if (!link) return;

            e.preventDefault();
            var isOpen = navItem.classList.toggle('open');
            var arrow = navItem.querySelector(':scope > a .jct-nav-arrow');
            if (arrow) arrow.innerHTML = isOpen ? '&#9650;' : '&#9660;';
            link.setAttribute('aria-expanded', String(isOpen));
        });
    }

    /* ================================================================
       折叠导航
       ================================================================ */
    function toggleNavCollapse() {
        var collapsed = document.body.classList.toggle('jct-nav-collapsed');
        localStorage.setItem(LS_COLLAPSED, String(collapsed));
        var btn = document.getElementById('jct-nav-toggle');
        if (btn) btn.innerHTML = collapsed ? '&#9654;' : '&#9664;';
    }

    /* ================================================================
       主题切换
       ================================================================ */
    function syncThemeBtns() {
        var current = document.body.getAttribute('data-jct-theme') || 'palace-red';
        document.querySelectorAll('.jct-theme-btn').forEach(function (b) {
            b.classList.toggle('jct-theme-btn-active', b.getAttribute('data-theme') === current);
        });
    }

    function bindThemeSwitcher() {
        document.addEventListener('click', function (e) {
            var btn = e.target.closest && e.target.closest('.jct-theme-btn');
            if (!btn) return;
            var theme = btn.getAttribute('data-theme');
            if (!theme) return;

            document.body.setAttribute('data-jct-theme', theme);
            localStorage.setItem(LS_THEME, theme);
            syncThemeBtns();

            $.ajax({
                url: REST_BASE + '/config', type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ activeTheme: theme }),
                error: function () { log('主题同步服务端失败（本地已生效）'); }
            });
        });
    }

    /* ================================================================
       登录页增强（纯视觉，不动认证逻辑）
       ================================================================ */
    function enhanceLoginPage() {
        document.querySelectorAll('.aui-message-error,.error-area,#usernameerror,#passworderror')
            .forEach(function (el) {
                el.style.display = el.textContent.trim() ? 'block' : 'none';
            });
    }

    /* ================================================================
       图标映射
       ================================================================ */
    function resolveIcon(label) {
        var map = {
            'Dashboard': 'aui-iconfont-home-filled',
            'Projects': 'aui-iconfont-roadmap', '项目': 'aui-iconfont-roadmap',
            'Issues': 'aui-iconfont-issue',     '问题': 'aui-iconfont-issue',
            'Boards': 'aui-iconfont-sprint',    '看板': 'aui-iconfont-sprint',
            'People': 'aui-iconfont-people',
            'Apps': 'aui-iconfont-addon',
            'Plans': 'aui-iconfont-calendar',
            'Components': 'aui-iconfont-component',
            'Releases': 'aui-iconfont-version',
            '搜索': 'aui-iconfont-search'
        };
        return map[label] || 'aui-iconfont-nav-bullets';
    }

    /* ================================================================
       入口
       ================================================================ */
    function init() {
        loadConfig(function (cfg) {
            applyTheme(cfg);

            if (isLoginPage()) {
                if (cfg.loginThemeEnabled) enhanceLoginPage();
                return;
            }

            replaceLogo();

            if (cfg.sideNavEnabled) {
                buildSideNav(cfg);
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
