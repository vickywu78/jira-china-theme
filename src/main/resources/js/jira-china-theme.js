/**
 * jira-china-theme.js  v3.0
 *
 * 架构变更（v3.0）：
 *  1. 侧边栏从 top:56px 开始，在 header 正下方，不与 header 重叠，
 *     header 保持全宽 → 齿轮/头像永远可见
 *  2. 只用 display:none 隐藏 primary nav 各个 <li>（不隐藏整个 .aui-nav）
 *  3. 三角按钮（▶）独立于链接，点击后从 Jira REST API 拉取子菜单
 *  4. 管理页面（body.admin-page）不注入侧边栏，避免双重导航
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

    function isAdminPage() {
        return document.body.classList.contains('admin-page') ||
               !!document.querySelector('.admin-navigation');
    }

    function esc(str) {
        return String(str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function escAttr(str) {
        return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    }

    /* ------------------------------------------------------------------ 配置 */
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

    /* ------------------------------------------------------------------ 主题 */
    function applyTheme(cfg) {
        var body = document.body;
        var theme = localStorage.getItem(LS_THEME) || cfg.activeTheme || 'palace-red';
        body.setAttribute('data-jct-theme', theme);
        body.classList.toggle('jct-font-enabled', !!cfg.songFontEnabled);
        if (cfg.sideNavEnabled && !isLoginPage() && !isAdminPage()) {
            body.classList.add('jct-sidenav-active');
        }
        if (localStorage.getItem(LS_COLLAPSED) === 'true') {
            body.classList.add('jct-nav-collapsed');
        }
    }

    /* ================================================================
       Logo 替换（顶部 header 内）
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
       隐藏 primary nav 各 <li>（不动整个 .aui-nav，保留 secondary）
       ================================================================ */
    function hidePrimaryNavItems() {
        // 等待 header 渲染完成
        var elapsed = 0;
        function tryHide() {
            var primaryNav = document.querySelector(
                '#header .aui-header-primary .aui-nav, ' +
                'nav.aui-header .aui-header-primary .aui-nav'
            );
            if (primaryNav) {
                var items = primaryNav.querySelectorAll(':scope > li');
                items.forEach(function (li) {
                    // 保留"新建"按钮，仅隐藏其他主菜单项
                    if (li.id !== 'create-menu') {
                        li.setAttribute('data-jct-hidden', 'true');
                        li.style.setProperty('display', 'none', 'important');
                    }
                });
                log('隐藏了 ' + (items.length - 1) + ' 个 primary nav 项');
                return;
            }
            if (elapsed < 5000) {
                elapsed += 100;
                setTimeout(tryHide, 100);
            }
        }
        tryHide();
    }

    /* ================================================================
       构建侧边栏骨架
       ================================================================ */
    function buildSideNav() {
        if (document.getElementById('jct-side-nav')) return;

        var nav = document.createElement('nav');
        nav.id = 'jct-side-nav';
        nav.setAttribute('aria-label', '主导航');
        nav.innerHTML =
            '<div class="jct-nav-header">' +
                '<button id="jct-nav-toggle" title="折叠/展开导航" aria-label="折叠导航">' +
                    '<span class="jct-toggle-icon">&#9776;</span>' +
                '</button>' +
                '<span class="jct-nav-title jct-nav-label">' + esc(LOGO_TEXT) + '</span>' +
            '</div>' +
            '<ul id="jct-nav-list" class="jct-nav-list" role="menubar"></ul>' +
            '<div class="jct-nav-footer">' +
                '<div class="jct-theme-switcher">' +
                    '<button class="jct-theme-btn" data-theme="palace-red" title="故宫红">&#9679;</button>' +
                    '<span class="jct-nav-label jct-theme-label">故宫红</span>' +
                    '<button class="jct-theme-btn" data-theme="tech-gray" title="科技灰"' +
                    '  style="color:#2D4059">&#9679;</button>' +
                    '<span class="jct-nav-label jct-theme-label">科技灰</span>' +
                '</div>' +
            '</div>';

        document.body.insertBefore(nav, document.body.firstChild);

        document.getElementById('jct-nav-toggle')
            .addEventListener('click', toggleNavCollapse);

        syncThemeBtns();
        bindThemeSwitcher();

        // 从 header DOM 抓取一级菜单项
        waitForPrimaryNav(function (primaryNav) {
            if (primaryNav) {
                populateFromHeaderDOM(primaryNav);
            } else {
                populateFallbackNav();
            }
            highlightActiveNavItem();
        });
    }

    /* ================================================================
       等待 primary nav 渲染
       ================================================================ */
    function waitForPrimaryNav(callback) {
        var elapsed = 0;
        function check() {
            var nav = document.querySelector(
                '#header .aui-header-primary .aui-nav'
            );
            if (nav && nav.children.length > 0) {
                callback(nav);
            } else if (elapsed < 5000) {
                elapsed += 150;
                setTimeout(check, 150);
            } else {
                callback(null);
            }
        }
        check();
    }

    /* ================================================================
       从 header DOM 填充一级项（含三角按钮）
       ================================================================ */
    function populateFromHeaderDOM(primaryNav) {
        var list = document.getElementById('jct-nav-list');
        if (!list) return;
        list.innerHTML = '';

        var items = primaryNav.querySelectorAll(':scope > li');
        items.forEach(function (headerLi) {
            var a = headerLi.querySelector(':scope > a, :scope > span > a');
            if (!a) return;
            var label = a.textContent.trim();
            if (!label) return;

            // "新建"按钮放进侧边栏顶部独立区域
            if (headerLi.id === 'create-menu') {
                var createWrap = document.createElement('div');
                createWrap.className = 'jct-create-wrap';
                var createBtn = document.createElement('a');
                createBtn.href = a.href || '#';
                createBtn.className = 'jct-create-btn';
                createBtn.textContent = '+ 新建';
                createBtn.setAttribute('id', 'jct-create-link');
                createWrap.appendChild(createBtn);
                list.parentNode.insertBefore(createWrap, list);
                return;
            }

            var li = document.createElement('li');
            li.className = 'jct-nav-item';
            li.setAttribute('data-nav-id', a.id || '');
            li.setAttribute('data-aui-key', a.getAttribute('data-aui-dropdown2-ajax-key') || '');

            // 主链接
            var link = document.createElement('a');
            link.href = a.href || '#';
            link.className = 'jct-nav-link';
            link.setAttribute('role', 'menuitem');

            var iconEl = document.createElement('span');
            iconEl.className = 'jct-nav-icon ' + resolveIcon(label);

            var labelEl = document.createElement('span');
            labelEl.className = 'jct-nav-label';
            labelEl.textContent = label;

            link.appendChild(iconEl);
            link.appendChild(labelEl);
            li.appendChild(link);

            // 三角展开按钮（"新建"无子菜单故跳过）
            var expandBtn = document.createElement('button');
            expandBtn.className = 'jct-expand-btn';
            expandBtn.setAttribute('aria-label', '展开' + label + '子菜单');
            expandBtn.setAttribute('title', '展开');
            expandBtn.innerHTML = '&#9654;'; // ▶
            expandBtn.setAttribute('data-loaded', 'false');
            li.appendChild(expandBtn);

            // 占位子菜单 ul
            var sub = document.createElement('ul');
            sub.className = 'jct-nav-sub';
            sub.setAttribute('role', 'menu');
            sub.innerHTML = '<li class="jct-sub-loading"><span class="jct-nav-label">加载中…</span></li>';
            li.appendChild(sub);

            list.appendChild(li);
        });

        // 绑定展开按钮点击
        bindExpandBtns();

        log('已从 header DOM 填充 ' + list.children.length + ' 个导航项');
    }

    /* ================================================================
       降级导航（API 超时时）
       ================================================================ */
    function populateFallbackNav() {
        var ctx = AJS.contextPath();
        var items = [
            { id: 'home_link',    label: '仪表板', url: ctx + '/secure/Dashboard.jspa',     type: 'dashboard' },
            { id: 'browse_link',  label: '项目',   url: ctx + '/secure/BrowseProjects.jspa', type: 'project'   },
            { id: 'find_link',    label: '问题',   url: ctx + '/issues/?jql=',               type: 'issue'     },
            { id: 'greenhopper_menu', label: '看板', url: ctx + '/secure/ManageRapidViews.jspa', type: 'board' }
        ];
        var list = document.getElementById('jct-nav-list');
        if (!list) return;
        list.innerHTML = '';

        items.forEach(function (item) {
            var li = document.createElement('li');
            li.className = 'jct-nav-item';
            li.setAttribute('data-nav-id', item.id);
            li.setAttribute('data-nav-type', item.type);
            li.innerHTML =
                '<a href="' + escAttr(item.url) + '" class="jct-nav-link" role="menuitem">' +
                    '<span class="jct-nav-icon ' + resolveIcon(item.label) + '"></span>' +
                    '<span class="jct-nav-label">' + esc(item.label) + '</span>' +
                '</a>' +
                '<button class="jct-expand-btn" aria-label="展开子菜单" title="展开" data-loaded="false">&#9654;</button>' +
                '<ul class="jct-nav-sub" role="menu">' +
                    '<li class="jct-sub-loading"><span class="jct-nav-label">加载中…</span></li>' +
                '</ul>';
            list.appendChild(li);
        });

        bindExpandBtns();
    }

    /* ================================================================
       展开按钮逻辑 — 点击时按类型拉取 REST API
       ================================================================ */
    function bindExpandBtns() {
        document.querySelectorAll('#jct-side-nav .jct-expand-btn').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                e.preventDefault();

                var li = btn.closest('.jct-nav-item');
                if (!li) return;

                var isOpen = li.classList.toggle('open');
                btn.innerHTML = isOpen ? '&#9660;' : '&#9654;'; // ▼ / ▶

                // 首次展开时才加载数据
                if (isOpen && btn.getAttribute('data-loaded') === 'false') {
                    btn.setAttribute('data-loaded', 'pending');
                    var navId  = li.getAttribute('data-nav-id')  || '';
                    var navType = li.getAttribute('data-nav-type') || detectNavType(navId);
                    fetchSubItems(navType, navId, function (subItems) {
                        renderSubItems(li, subItems);
                        btn.setAttribute('data-loaded', 'true');
                        highlightActiveNavItem();
                    });
                }
            });
        });
    }

    /* 根据 header 中原始 <a> id 推断类型 */
    function detectNavType(navId) {
        var map = {
            'home_link': 'dashboard', 'browse_link': 'project',
            'find_link': 'issue', 'greenhopper_menu': 'board',
            'admin_link': 'admin', 'plans': 'plan'
        };
        return map[navId] || 'generic';
    }

    /* ================================================================
       子菜单数据拉取
       ================================================================ */
    function fetchSubItems(type, navId, callback) {
        var ctx = AJS.contextPath();

        switch (type) {
            case 'project':
                // 最近访问的项目
                $.ajax({
                    url: ctx + '/rest/api/2/project?recent=10&expand=&fields=key,name,projectTypeKey',
                    type: 'GET', dataType: 'json',
                    success: function (data) {
                        var items = (data || []).slice(0, 10).map(function (p) {
                            return { label: p.name, url: ctx + '/browse/' + p.key };
                        });
                        items.push({ label: '查看所有项目', url: ctx + '/secure/BrowseProjects.jspa', divider: true });
                        callback(items);
                    },
                    error: function () {
                        callback([
                            { label: '查看所有项目', url: ctx + '/secure/BrowseProjects.jspa' },
                            { label: '新建项目', url: ctx + '/secure/CreateProjectSelectProjectType!default.jspa' }
                        ]);
                    }
                });
                break;

            case 'issue':
                // 收藏的过滤器 + 快捷入口
                $.ajax({
                    url: ctx + '/rest/api/2/filter/favourite?expand=',
                    type: 'GET', dataType: 'json',
                    success: function (data) {
                        var items = (data || []).slice(0, 8).map(function (f) {
                            return { label: f.name, url: ctx + '/issues/?filter=' + f.id };
                        });
                        items.unshift({ label: '我的未解决问题', url: ctx + '/issues/?jql=assignee%3DcurrentUser()%20AND%20resolution%3DUnresolved' });
                        items.push({ label: '高级搜索 (JQL)', url: ctx + '/issues/?jql=', divider: true });
                        callback(items);
                    },
                    error: function () {
                        callback([
                            { label: '我的未解决问题', url: ctx + '/issues/?jql=assignee%3DcurrentUser()%20AND%20resolution%3DUnresolved' },
                            { label: '全部问题', url: ctx + '/issues/?jql=order+by+created+DESC' },
                            { label: '高级搜索', url: ctx + '/issues/?jql=' }
                        ]);
                    }
                });
                break;

            case 'board':
            case 'dashboard':
                // 看板列表 / 仪表板列表
                var apiUrl = type === 'board'
                    ? ctx + '/rest/agile/1.0/board?maxResults=10'
                    : ctx + '/rest/api/2/dashboard?maxResults=10';
                $.ajax({
                    url: apiUrl, type: 'GET', dataType: 'json',
                    success: function (data) {
                        var list = data.values || data.dashboards || data || [];
                        var items = list.slice(0, 10).map(function (b) {
                            return {
                                label: b.name || b.title || '',
                                url: type === 'board'
                                    ? ctx + '/secure/RapidBoard.jspa?rapidView=' + b.id
                                    : ctx + '/secure/Dashboard.jspa?selectPageId=' + b.id
                            };
                        });
                        if (!items.length) {
                            items.push({ label: type === 'board' ? '管理看板' : '仪表板首页',
                                         url: type === 'board'
                                              ? ctx + '/secure/ManageRapidViews.jspa'
                                              : ctx + '/secure/Dashboard.jspa' });
                        }
                        callback(items);
                    },
                    error: function () {
                        var fallUrl = type === 'board'
                            ? ctx + '/secure/ManageRapidViews.jspa'
                            : ctx + '/secure/Dashboard.jspa';
                        callback([{ label: type === 'board' ? '所有看板' : '我的仪表板', url: fallUrl }]);
                    }
                });
                break;

            default:
                // 无已知 API，尝试从原始 header dropdown 内容抓取
                var dropEl = navId ? document.getElementById(navId + '-content') : null;
                if (dropEl) {
                    var links = dropEl.querySelectorAll('a[href]');
                    var fallItems = [];
                    var seen = {};
                    links.forEach(function (a) {
                        var href = a.href || '';
                        var text = a.textContent.trim();
                        if (text && href && !seen[href] && text !== '-') {
                            seen[href] = true;
                            fallItems.push({ label: text, url: href });
                        }
                    });
                    callback(fallItems);
                } else {
                    callback([]);
                }
                break;
        }
    }

    /* ================================================================
       渲染子菜单项
       ================================================================ */
    function renderSubItems(li, items) {
        var sub = li.querySelector(':scope > .jct-nav-sub');
        if (!sub) return;
        sub.innerHTML = '';

        if (!items || !items.length) {
            sub.innerHTML = '<li class="jct-sub-empty"><span class="jct-nav-label">暂无内容</span></li>';
            return;
        }

        items.forEach(function (item) {
            if (item.divider) {
                var sep = document.createElement('li');
                sep.className = 'jct-sub-divider';
                sub.appendChild(sep);
            }
            var subLi = document.createElement('li');
            subLi.className = 'jct-nav-item';
            subLi.setAttribute('data-url', item.url || '');
            subLi.innerHTML =
                '<a href="' + escAttr(item.url || '#') + '" class="jct-nav-link" role="menuitem">' +
                    '<span class="jct-nav-icon aui-iconfont-nav-bullets"></span>' +
                    '<span class="jct-nav-label">' + esc(item.label || '') + '</span>' +
                '</a>';
            sub.appendChild(subLi);
        });
    }

    /* ================================================================
       高亮当前页面菜单项
       ================================================================ */
    function highlightActiveNavItem() {
        var current = window.location.pathname + window.location.search;
        document.querySelectorAll('#jct-side-nav .jct-nav-item').forEach(function (li) {
            li.classList.remove('active');
        });
        document.querySelectorAll('#jct-side-nav .jct-nav-item[data-url]').forEach(function (li) {
            var url = li.getAttribute('data-url') || '';
            try {
                var path = new URL(url, window.location.origin).pathname;
                if (path.length > 1 && current.indexOf(path) === 0) {
                    li.classList.add('active');
                }
            } catch (e) { /* ignore */ }
        });
        // 展开含有激活子项的父项
        document.querySelectorAll('#jct-side-nav .jct-nav-sub .jct-nav-item.active')
            .forEach(function (activeLi) {
                var parent = activeLi.closest('#jct-side-nav .jct-nav-list > .jct-nav-item');
                if (!parent || parent.classList.contains('open')) return;
                parent.classList.add('open');
                var btn = parent.querySelector(':scope > .jct-expand-btn');
                if (btn) btn.innerHTML = '&#9660;';
            });
    }

    /* ================================================================
       折叠/展开导航
       ================================================================ */
    function toggleNavCollapse() {
        var collapsed = document.body.classList.toggle('jct-nav-collapsed');
        localStorage.setItem(LS_COLLAPSED, String(collapsed));
    }

    /* ================================================================
       主题切换
       ================================================================ */
    function syncThemeBtns() {
        var current = document.body.getAttribute('data-jct-theme') || 'palace-red';
        document.querySelectorAll('.jct-theme-btn').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-theme') === current);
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
                error: function () { log('主题同步失败（本地已生效）'); }
            });
        });
    }

    /* ================================================================
       图标映射
       ================================================================ */
    function resolveIcon(label) {
        var map = {
            'Dashboard': 'aui-iconfont-home-filled',  '仪表板': 'aui-iconfont-home-filled',
            'Projects':  'aui-iconfont-roadmap',       '项目':   'aui-iconfont-roadmap',
            'Issues':    'aui-iconfont-issue',          '问题':   'aui-iconfont-issue',
            'Boards':    'aui-iconfont-sprint',         '看板':   'aui-iconfont-sprint',
            'People':    'aui-iconfont-people',
            'Apps':      'aui-iconfont-addon',
            'Plans':     'aui-iconfont-calendar',       '面板':   'aui-iconfont-calendar'
        };
        return map[label] || 'aui-iconfont-nav-bullets';
    }

    /* ================================================================
       登录页增强（纯视觉）
       ================================================================ */
    function enhanceLoginPage() {
        document.querySelectorAll('.aui-message-error,.error-area,#usernameerror,#passworderror')
            .forEach(function (el) {
                el.style.display = el.textContent.trim() ? 'block' : 'none';
            });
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

            if (cfg.sideNavEnabled && !isAdminPage()) {
                hidePrimaryNavItems();
                buildSideNav();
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
