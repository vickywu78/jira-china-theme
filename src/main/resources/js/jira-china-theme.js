/**
 * jira-china-theme.js
 * 行政办公风格主题 — 前端核心逻辑
 *
 * 职责：
 *  1. 从 REST API 读取配置，写入 body data-jct-theme 及 CSS 类
 *  2. 构建并注入左侧纵向导航（从 Jira 原有顶部导航 DOM 提取链接）
 *  3. 主题切换（故宫红 / 科技灰）
 *  4. 导航折叠/展开
 *  5. 登录页增强（纯视觉，不触碰表单逻辑）
 *  6. 持久化用户偏好到 localStorage（非配置服务）
 */
;(function (AJS, $) {
    'use strict';

    /* ------------------------------------------------------------------ 常量 */
    var PLUGIN_KEY    = 'com.jingao.jira.theme.jira-china-theme';
    var REST_BASE     = AJS.contextPath() + '/rest/jira-china-theme/1.0';
    var LS_THEME      = PLUGIN_KEY + '.activeTheme';
    var LS_COLLAPSED  = PLUGIN_KEY + '.navCollapsed';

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

    function isAdminPage() {
        return document.body.classList.contains('admin-page') ||
               window.location.pathname.indexOf('/secure/admin') !== -1 ||
               window.location.pathname.indexOf('/plugins/servlet/embedded-crowd') !== -1;
    }

    /* ------------------------------------------------------------------ 配置加载 */
    function loadConfig(callback) {
        $.ajax({
            url: REST_BASE + '/config',
            type: 'GET',
            dataType: 'json',
            success: function (config) {
                callback(null, config);
            },
            error: function (xhr) {
                log('配置加载失败 (HTTP ' + xhr.status + ')，使用默认配置');
                // 失败时使用本地默认值，确保主题仍然应用
                callback(null, {
                    activeTheme:       'palace-red',
                    songFontEnabled:   true,
                    sideNavEnabled:    true,
                    loginThemeEnabled: true
                });
            }
        });
    }

    /* ------------------------------------------------------------------ body 属性应用 */
    function applyTheme(config) {
        var body = document.body;

        // 主题
        var themeName = localStorage.getItem(LS_THEME) || config.activeTheme || 'palace-red';
        body.setAttribute('data-jct-theme', themeName);

        // 字体
        if (config.songFontEnabled) {
            body.classList.add('jct-font-enabled');
        } else {
            body.classList.remove('jct-font-enabled');
        }

        // 左侧导航（登录页不启用）
        if (config.sideNavEnabled && !isLoginPage()) {
            body.classList.add('jct-sidenav-active');
        }

        // 导航折叠记忆
        if (localStorage.getItem(LS_COLLAPSED) === 'true') {
            body.classList.add('jct-nav-collapsed');
        }

        log('主题已应用: ' + themeName);
    }

    /* ------------------------------------------------------------------ 左侧导航构建 */

    /**
     * 从 Jira 顶部导航提取链接，构建左侧导航树。
     * 使用 MutationObserver 确保 header 渲染完毕后执行。
     */
    function buildSideNav() {
        if (document.getElementById('jct-side-nav')) {
            return; // 已构建
        }

        // 确保顶部导航已渲染
        var header = document.getElementById('header');
        if (!header) {
            log('header 未找到，跳过左侧导航构建');
            return;
        }

        var nav = createNavElement();
        document.body.insertBefore(nav, document.body.firstChild);

        // 绑定折叠按钮
        var toggleBtn = document.getElementById('jct-nav-toggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', toggleNavCollapse);
        }

        // 激活当前页面对应菜单项
        highlightActiveNavItem();

        log('左侧导航已构建');
    }

    function createNavElement() {
        var nav = document.createElement('nav');
        nav.id = 'jct-side-nav';
        nav.setAttribute('aria-label', 'Jira 主导航');

        nav.innerHTML = buildNavHTML();
        return nav;
    }

    function buildNavHTML() {
        var logoUrl = AJS.contextPath() + '/secure/Dashboard.jspa';
        var logoText = 'JIRA';

        // 尝试从原有 header 中读取产品名称
        var logoEl = document.querySelector('#header .aui-header-logo-text');
        if (logoEl) {
            logoText = logoEl.textContent.trim() || logoText;
        }

        var html = '';

        // LOGO 区
        html += '<div class="jct-nav-logo">';
        html += '  <span class="aui-icon aui-icon-small aui-iconfont-jira" style="color:#fff;font-size:22px;width:28px;"></span>';
        html += '  <span class="jct-nav-logo-text">' + escapeHTML(logoText) + '</span>';
        html += '  <button id="jct-nav-toggle" title="折叠/展开" aria-label="折叠导航">&#9664;</button>';
        html += '</div>';

        // 导航列表
        html += '<ul class="jct-nav-list" role="menubar">';

        // ----- 主要导航项 -----
        var navItems = getNavItems();
        navItems.forEach(function (group) {
            if (group.title) {
                html += '<li class="jct-nav-group"><span class="jct-nav-group-title">' + escapeHTML(group.title) + '</span></li>';
            }
            group.items.forEach(function (item) {
                html += buildNavItemHTML(item);
            });
        });

        html += '</ul>';

        // 主题切换器（底部）
        html += '<div class="jct-nav-footer">';
        html += '  <div class="jct-nav-group-title jct-nav-label">主题</div>';
        html += '  <div class="jct-theme-switcher">';
        html += '    <button class="jct-theme-btn" data-theme="palace-red" title="故宫红">故宫红</button>';
        html += '    <button class="jct-theme-btn" data-theme="tech-gray" title="科技灰">科技灰</button>';
        html += '  </div>';
        html += '</div>';

        return html;
    }

    function buildNavItemHTML(item) {
        var hasChildren = item.children && item.children.length > 0;
        var html = '<li class="jct-nav-item" data-url="' + escapeAttr(item.url || '') + '">';
        html += '  <a href="' + escapeAttr(item.url || '#') + '" role="menuitem"' +
                (hasChildren ? ' aria-haspopup="true" aria-expanded="false"' : '') + '>';
        html += '    <span class="aui-icon aui-icon-small ' + escapeAttr(item.icon || 'aui-iconfont-nav-bullets') + ' jct-nav-icon"></span>';
        html += '    <span class="jct-nav-label">' + escapeHTML(item.label) + '</span>';
        if (hasChildren) {
            html += '    <span class="jct-nav-arrow jct-nav-label" style="margin-left:auto">&#9660;</span>';
        }
        html += '  </a>';
        if (hasChildren) {
            html += '  <ul class="jct-nav-sub" role="menu">';
            item.children.forEach(function (child) {
                html += buildNavItemHTML(child);
            });
            html += '  </ul>';
        }
        html += '</li>';
        return html;
    }

    /**
     * 返回导航项定义。
     * 优先从 Jira 现有顶部导航 DOM 提取，失败时使用静态兜底数据。
     */
    function getNavItems() {
        var ctx = AJS.contextPath();

        // 尝试从 Jira header 提取
        var extracted = extractFromHeader();
        if (extracted && extracted.length > 0) {
            return extracted;
        }

        // 静态兜底导航（Jira 8.20 标准项目）
        return [
            {
                title: '工作台',
                items: [
                    { label: 'Dashboard',      url: ctx + '/secure/Dashboard.jspa',           icon: 'aui-iconfont-home-filled' },
                    { label: '我的工作',        url: ctx + '/secure/ViewProfile.jspa',         icon: 'aui-iconfont-person' }
                ]
            },
            {
                title: '项目',
                items: [
                    { label: '项目列表',        url: ctx + '/secure/BrowseProjects.jspa',      icon: 'aui-iconfont-roadmap' },
                    { label: '创建问题',        url: ctx + '/secure/CreateIssue!default.jspa', icon: 'aui-iconfont-add' }
                ]
            },
            {
                title: '搜索',
                items: [
                    { label: '问题搜索',        url: ctx + '/issues/?jql=',                    icon: 'aui-iconfont-search' },
                    { label: '高级搜索 (JQL)',  url: ctx + '/issues/?jql=project+is+not+EMPTY',icon: 'aui-iconfont-editor-code' }
                ]
            },
            {
                title: '敏捷',
                items: [
                    { label: '看板 / 冲刺',    url: ctx + '/secure/ManageRapidViews.jspa',    icon: 'aui-iconfont-sprint' }
                ]
            }
        ];
    }

    /**
     * 从 Jira 原有顶部导航 DOM 提取链接。
     * 仅提取一级导航；如有下拉菜单则作为子项。
     */
    function extractFromHeader() {
        var result = [];
        var headerNav = document.querySelector('#header .aui-nav, #header .aui-header-primary .aui-nav');
        if (!headerNav) return result;

        var topItems = headerNav.querySelectorAll(':scope > li');
        if (!topItems || topItems.length === 0) return result;

        var items = [];
        topItems.forEach(function (li) {
            var a = li.querySelector(':scope > a');
            if (!a) return;
            var item = {
                label: a.textContent.trim(),
                url:   a.href,
                icon:  'aui-iconfont-nav-bullets'
            };

            // 下拉子菜单
            var subLinks = li.querySelectorAll('.aui-dropdown2 a, .dropdown-menu a');
            if (subLinks.length > 0) {
                item.children = [];
                subLinks.forEach(function (subA) {
                    item.children.push({
                        label: subA.textContent.trim(),
                        url:   subA.href,
                        icon:  'aui-iconfont-nav-bullets'
                    });
                });
            }
            items.push(item);
        });

        if (items.length > 0) {
            result.push({ title: null, items: items });
        }
        return result;
    }

    /** 根据当前 URL 高亮对应导航项 */
    function highlightActiveNavItem() {
        var current = window.location.pathname + window.location.search;
        var navItems = document.querySelectorAll('#jct-side-nav .jct-nav-item[data-url]');
        navItems.forEach(function (li) {
            var url = li.getAttribute('data-url') || '';
            // 只取 path 部分比较
            try {
                var path = new URL(url, window.location.origin).pathname;
                if (path.length > 1 && current.indexOf(path) === 0) {
                    li.classList.add('active');
                }
            } catch (e) { /* 忽略 */ }
        });

        // 子菜单展开父项
        document.querySelectorAll('#jct-side-nav .jct-nav-sub .jct-nav-item.active').forEach(function (li) {
            var parent = li.closest('.jct-nav-item');
            if (parent) parent.classList.add('open');
        });
    }

    /** 二级菜单点击展开 */
    function bindSubMenuToggle() {
        document.addEventListener('click', function (e) {
            var navItem = e.target.closest && e.target.closest('#jct-side-nav .jct-nav-item');
            if (!navItem) return;

            var sub = navItem.querySelector(':scope > .jct-nav-sub');
            if (!sub) return;

            var hasChildren = sub.children.length > 0;
            if (!hasChildren) return;

            // 阻止跳转
            var link = e.target.closest('a');
            if (link && navItem.querySelector('.jct-nav-sub')) {
                e.preventDefault();
                navItem.classList.toggle('open');
                var expanded = navItem.classList.contains('open');
                var arrow = navItem.querySelector('.jct-nav-arrow');
                if (arrow) arrow.innerHTML = expanded ? '&#9650;' : '&#9660;';
                if (link.hasAttribute('aria-expanded')) {
                    link.setAttribute('aria-expanded', String(expanded));
                }
            }
        });
    }

    /* ------------------------------------------------------------------ 折叠导航 */
    function toggleNavCollapse() {
        var body = document.body;
        var collapsed = body.classList.toggle('jct-nav-collapsed');
        localStorage.setItem(LS_COLLAPSED, String(collapsed));
        log('导航折叠: ' + collapsed);
    }

    /* ------------------------------------------------------------------ 主题切换 */
    function bindThemeSwitcher() {
        document.addEventListener('click', function (e) {
            var btn = e.target.closest && e.target.closest('.jct-theme-btn');
            if (!btn) return;

            var newTheme = btn.getAttribute('data-theme');
            if (!newTheme) return;

            // 本地立即切换
            document.body.setAttribute('data-jct-theme', newTheme);
            localStorage.setItem(LS_THEME, newTheme);

            // 同步到服务端（仅管理员）
            $.ajax({
                url: REST_BASE + '/config',
                type: 'POST',
                contentType: 'application/json',
                data: JSON.stringify({ activeTheme: newTheme }),
                success: function () {
                    log('主题已保存到服务端: ' + newTheme);
                },
                error: function () {
                    log('主题保存到服务端失败（无管理员权限或网络错误），本地设置已生效');
                }
            });
        });
    }

    /* ------------------------------------------------------------------ 登录页增强 */
    function enhanceLoginPage() {
        if (!isLoginPage()) return;

        // 确保错误提示可见（不做任何逻辑修改）
        var errorMsgs = document.querySelectorAll('.aui-message-error, .error-area, #usernameerror, #passworderror');
        errorMsgs.forEach(function (el) {
            el.style.display = el.textContent.trim() ? 'block' : 'none';
        });

        log('登录页增强完成');
    }

    /* ------------------------------------------------------------------ 安全工具 */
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

    /* ------------------------------------------------------------------ 初始化 */
    function init() {
        // 1. 读取配置
        loadConfig(function (err, config) {
            // 2. 应用主题属性到 body
            applyTheme(config);

            // 3. 登录页单独处理
            if (isLoginPage()) {
                if (config.loginThemeEnabled) {
                    enhanceLoginPage();
                }
                return; // 登录页不需要左侧导航
            }

            // 4. 构建左侧导航
            if (config.sideNavEnabled) {
                // 等待 DOM 稳定后再构建
                if (document.readyState === 'complete' || document.readyState === 'interactive') {
                    buildSideNav();
                } else {
                    document.addEventListener('DOMContentLoaded', buildSideNav);
                }

                // 也监听 AJS Ready（Jira 使用 AJS.toInit 延迟初始化）
                if (AJS && AJS.toInit) {
                    AJS.toInit(function () {
                        if (!document.getElementById('jct-side-nav')) {
                            buildSideNav();
                        }
                    });
                }

                // 绑定交互
                bindSubMenuToggle();
            }

            // 5. 主题切换器
            bindThemeSwitcher();
        });
    }

    /* ------------------------------------------------------------------ 入口 */
    // 使用 AJS.toInit 确保在 Jira DOM 准备好后执行
    if (AJS && AJS.toInit) {
        AJS.toInit(init);
    } else {
        // fallback：DOMContentLoaded
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }

}(window.AJS || {}, window.jQuery || window.$));
