 ▐▛███▜▌   Claude Code v2.1.121
▝▜█████▛▘  Sonnet 4 · API Usage Billing
  ▘▘ ▝▝    ~/.claude/projects/plugindemo/jira-china-theme

✻ Conversation compacted (ctrl+o for history)

  ⎿  Read src/main/java/com/jingao/jira/theme/servlet/ThemeAdminServlet.java (130 lines)
  ⎿  Read src/main/resources/templates/admin.vm (143 lines)
  ⎿  Referenced file src/main/resources/css/jira-china-theme.css
  ⎿  Referenced file src/main/resources/js/jira-china-theme.js
  ⎿  Read src/main/java/com/jingao/jira/theme/config/MyPluginJavaConfig.java (107 lines)

  Read 2 files (ctrl+o to expand)

● Now I'll rewrite both files with a clean v3.0 approach:
  1. Header stays full-width — sidebar starts at top: 56px, no margin-left on
  #header
  2. Sub-menus via REST API — triangle ▶ per item loads from
  /rest/api/2/project, /rest/api/2/filter/favourite, /rest/agile/1.0/board, etc.
  3. Gear/Avatar never touched — since header width is unchanged, they'll always
   be visible

✻ Sautéed for 18m 1s

❯ 继续修复                                                                      

● Write(src/main/resources/js/jira-china-theme.js)
  ⎿  Added 361 lines, removed 299 lines
       1  /**
       2 - * jira-china-theme.js  v2.2                                   
       2 + * jira-china-theme.js  v3.0                                   
       3   *
       4 - * 修复：                                                      
       5 - *  1. 齿轮/头像刷新后消失：改用精准选择器只处理 primary nav， 
       6 - *     secondary nav 完全不动                                  
       7 - *  2. 项目/问题/看板二级菜单：改用 Jira REST API 直接拉取数据 
         -，                                                             
       8 - *     不再依赖 DOM 懒加载触发                                 
       9 - *  3. 配置页保留左侧菜单：配置页通过正常 Jira 页面加载，      
      10 - *     左侧菜单自动呈现                                        
       4 + * 架构变更（v3.0）：                                          
       5 + *  1. 侧边栏从 top:56px 开始，在 header 正下方，不与 header 重
         +叠，                                                           
       6 + *     header 保持全宽 → 齿轮/头像永远可见                     
       7 + *  2. 只用 display:none 隐藏 primary nav 各个 <li>（不隐藏整个
         + .aui-nav）                                                    
       8 + *  3. 三角按钮（▶）独立于链接，点击后从 Jira REST API 拉取子菜
         +单                                                             
       9 + *  4. 管理页面（body.admin-page）不注入侧边栏，避免双重导航   
      10   */
      11  ;(function (AJS, $) {
      12      'use strict';
     ...
      27                 !!document.getElementById('login-form');
      28      }
      29  
      31 -    function escapeHTML(str) {                                 
      30 +    function isAdminPage() {                                   
      31 +        return document.body.classList.contains('admin-page') |
         +|                                                              
      32 +               !!document.querySelector('.admin-navigation');  
      33 +    }                                                          
      34 +                                                               
      35 +    function esc(str) {                                        
      36          return String(str)
      37              .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      38              .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      39      }
      36 -    function escapeAttr(str) {                                 
      37 -        return String(str)                                     
      38 -            .replace(/&/g, '&amp;').replace(/"/g, '&quot;').rep
         -lace(/'/g, '&#39;');                                           
      40 +    function escAttr(str) {                                    
      41 +        return String(str).replace(/&/g, '&amp;').replace(/"/g,
         + '&quot;');                                                    
      42      }
      43  
      41 -    /* --------------------------------------------------------
         ----------- 配置加载 */                                         
      44 +    /* --------------------------------------------------------
         +---------- 配置 */                                             
      45      function loadConfig(callback) {
      46          $.ajax({
      47              url: REST_BASE + '/config', type: 'GET', dataType: 
          'json',
     ...
      53          });
      54      }
      55  
      53 -    /* --------------------------------------------------------
         ----------- body 属性 */                                        
      56 +    /* --------------------------------------------------------
         +---------- 主题 */                                             
      57      function applyTheme(cfg) {
      58          var body = document.body;
      59          var theme = localStorage.getItem(LS_THEME) || cfg.activ
          eTheme || 'palace-red';
      60          body.setAttribute('data-jct-theme', theme);
      61          body.classList.toggle('jct-font-enabled', !!cfg.songFon
          tEnabled);
      59 -        if (cfg.sideNavEnabled && !isLoginPage()) {            
      62 +        if (cfg.sideNavEnabled && !isLoginPage() && !isAdminPag
         +e()) {                                                         
      63              body.classList.add('jct-sidenav-active');
      64          }
      65          if (localStorage.getItem(LS_COLLAPSED) === 'true') {
     ...
      68      }
      69  
      70      /* ========================================================
          ========
      68 -       Logo 替换                                               
      71 +       Logo 替换（顶部 header 内）                             
      72         ========================================================
          ======== */
      73      function replaceLogo() {
      74          [
     ...
       89      }
       90  
       91      /* =======================================================
           =========
       89 -       获取 Jira 菜单数据（REST API）                         
       90 -       Jira 8.20 提供：                                       
       91 -         /rest/menu/latest/menus  → 所有顶级菜单及子菜单      
       92 +       隐藏 primary nav 各 <li>（不动整个 .aui-nav，保留 secon
          +dary）                                                        
       93         =======================================================
           ========= */
       93 -    var MENU_CACHE = null;                                    
       94 -                                                              
       95 -    function fetchJiraMenus(callback) {                       
       96 -        if (MENU_CACHE) { callback(MENU_CACHE); return; }     
       97 -        $.ajax({                                              
       98 -            url: AJS.contextPath() + '/rest/menu/latest/menus'
          -,                                                             
       99 -            type: 'GET',                                      
      100 -            dataType: 'json',                                 
      101 -            success: function (data) {                        
      102 -                MENU_CACHE = data;                            
      103 -                callback(data);                               
      104 -            },                                                
      105 -            error: function () {                              
      106 -                // 降级：只用 DOM 抓取一级项                  
      107 -                callback(null);                               
       94 +    function hidePrimaryNavItems() {                          
       95 +        // 等待 header 渲染完成                               
       96 +        var elapsed = 0;                                      
       97 +        function tryHide() {                                  
       98 +            var primaryNav = document.querySelector(          
       99 +                '#header .aui-header-primary .aui-nav, ' +    
      100 +                'nav.aui-header .aui-header-primary .aui-nav' 
      101 +            );                                                
      102 +            if (primaryNav) {                                 
      103 +                var items = primaryNav.querySelectorAll(':scop
          +e > li');                                                     
      104 +                items.forEach(function (li) {                 
      105 +                    // 保留"新建"按钮，仅隐藏其他主菜单项     
      106 +                    if (li.id !== 'create-menu') {            
      107 +                        li.setAttribute('data-jct-hidden', 'tr
          +ue');                                                         
      108 +                        li.style.setProperty('display', 'none'
          +, 'important');                                               
      109 +                    }                                         
      110 +                });                                           
      111 +                log('隐藏了 ' + (items.length - 1) + ' 个 prim
          +ary nav 项');                                                 
      112 +                return;                                       
      113              }
      109 -        });                                                   
      114 +            if (elapsed < 5000) {                             
      115 +                elapsed += 100;                               
      116 +                setTimeout(tryHide, 100);                     
      117 +            }                                                 
      118 +        }                                                     
      119 +        tryHide();                                            
      120      }
      121  
      122      /* =======================================================
           =========
      113 -       构建左侧导航                                           
      123 +       构建侧边栏骨架                                         
      124         =======================================================
           ========= */
      115 -    function buildSideNav(cfg) {                              
      125 +    function buildSideNav() {                                 
      126          if (document.getElementById('jct-side-nav')) return;
      127  
      118 -        // 先插入骨架（Logo + 空列表），一级项等 REST 数据后填
          -充                                                            
      128          var nav = document.createElement('nav');
      129          nav.id = 'jct-side-nav';
      130          nav.setAttribute('aria-label', '主导航');
      122 -        nav.innerHTML = buildSkeletonHTML();                  
      131 +        nav.innerHTML =                                       
      132 +            '<div class="jct-nav-header">' +                  
      133 +                '<button id="jct-nav-toggle" title="折叠/展开 
          +导航" aria-label="折叠导航">' +                               
      134 +                    '<span class="jct-toggle-icon">&#9776;</sp
          +an>' +                                                        
      135 +                '</button>' +                                 
      136 +                '<span class="jct-nav-title jct-nav-label">' +
          + esc(LOGO_TEXT) + '</span>' +                                 
      137 +            '</div>' +                                        
      138 +            '<ul id="jct-nav-list" class="jct-nav-list" role="
          +menubar"></ul>' +                                             
      139 +            '<div class="jct-nav-footer">' +                  
      140 +                '<div class="jct-theme-switcher">' +          
      141 +                    '<button class="jct-theme-btn" data-theme=
          +"palace-red" title="故宫红">&#9679;</button>' +               
      142 +                    '<span class="jct-nav-label jct-theme-labe
          +l">故宫红</span>' +                                           
      143 +                    '<button class="jct-theme-btn" data-theme=
          +"tech-gray" title="科技灰"' +                                 
      144 +                    '  style="color:#2D4059">&#9679;</button>'
          + +                                                            
      145 +                    '<span class="jct-nav-label jct-theme-labe
          +l">科技灰</span>' +                                           
      146 +                '</div>' +                                    
      147 +            '</div>';                                         
      148 +                                                              
      149          document.body.insertBefore(nav, document.body.firstChi
           ld);
      150  
      125 -        var btn = document.getElementById('jct-nav-toggle');  
      126 -        if (btn) btn.addEventListener('click', toggleNavCollap
          -se);                                                          
      151 +        document.getElementById('jct-nav-toggle')             
      152 +            .addEventListener('click', toggleNavCollapse);    
      153  
      154          syncThemeBtns();
      129 -        bindSubMenuToggle();                                  
      155          bindThemeSwitcher();
      156  
      132 -        // 用 REST API 拉取完整菜单树                         
      133 -        fetchJiraMenus(function (menus) {                     
      134 -            if (menus && menus.groups) {                      
      135 -                populateFromApiMenus(menus.groups);           
      157 +        // 从 header DOM 抓取一级菜单项                       
      158 +        waitForPrimaryNav(function (primaryNav) {             
      159 +            if (primaryNav) {                                 
      160 +                populateFromHeaderDOM(primaryNav);            
      161              } else {
      137 -                // API 不可用，从 header DOM 抓取一级项       
      138 -                waitForPrimaryNav(function () {               
      139 -                    populateFromHeaderDOM();                  
      140 -                });                                           
      162 +                populateFallbackNav();                        
      163              }
      164              highlightActiveNavItem();
      165          });
      166      }
      167  
      146 -    /* ---- 骨架 HTML（只有 Logo + 空 ul + 主题切换器）---- */
      147 -    function buildSkeletonHTML() {                            
      148 -        var ctx = AJS.contextPath();                          
      149 -        var html = '';                                        
      150 -        html += '<div class="jct-nav-logo">';                 
      151 -        html +=   '<a href="' + escapeAttr(ctx + '/secure/Dash
          -board.jspa') +                                                
      152 -                  '" style="display:flex;align-items:center;te
          -xt-decoration:none;overflow:hidden">';                        
      153 -        html +=     '<span class="jct-nav-logo-icon">&#9733;</
          -span>';                                                       
      154 -        html +=     '<span class="jct-nav-logo-text">' + escap
          -eHTML(LOGO_TEXT) + '</span>';                                 
      155 -        html +=   '</a>';                                     
      156 -        html +=   '<button id="jct-nav-toggle" title="折叠/展 
          -开" aria-label="折叠导航">&#9664;</button>';                  
      157 -        html += '</div>';                                     
      158 -        html += '<ul id="jct-nav-list" class="jct-nav-list" ro
          -le="menubar"></ul>';                                          
      159 -        html += '<div class="jct-nav-footer">';               
      160 -        html +=   '<div class="jct-nav-group-title jct-nav-lab
          -el">主题</div>';                                              
      161 -        html +=   '<div class="jct-theme-switcher">';         
      162 -        html +=     '<button class="jct-theme-btn" data-theme=
          -"palace-red">故宫红</button>';                                
      163 -        html +=     '<button class="jct-theme-btn" data-theme=
          -"tech-gray">科技灰</button>';                                 
      164 -        html +=   '</div>';                                   
      165 -        html += '</div>';                                     
      166 -        return html;                                          
      167 -    }                                                         
      168 -                                                              
      168      /* =======================================================
           =========
      170 -       方案 A：从 Jira REST /rest/menu/latest/menus 填充      
      171 -       数据结构：                                             
      172 -         { groups: [{ id, label, items: [{ id, label, url, ite
          -ms:[] }] }] }                                                 
      169 +       等待 primary nav 渲染                                  
      170         =======================================================
           ========= */
      174 -    function populateFromApiMenus(groups) {                   
      175 -        var list = document.getElementById('jct-nav-list');   
      176 -        if (!list) return;                                    
      177 -        list.innerHTML = '';                                  
      178 -                                                              
      179 -        groups.forEach(function (group) {                     
      180 -            if (!group.items || !group.items.length) return;  
      181 -            // 每个 group 直接作为一级导航项（Jira menu API 的
          - group 就是顶级菜单）                                         
      182 -            group.items.forEach(function (item) {             
      183 -                list.appendChild(buildApiNavItem(item));      
      184 -            });                                               
      185 -        });                                                   
      186 -                                                              
      187 -        log('REST菜单已填充: ' + groups.length + ' 组');      
      188 -    }                                                         
      189 -                                                              
      190 -    function buildApiNavItem(item) {                          
      191 -        var hasChildren = item.items && item.items.length > 0;
      192 -        var li = document.createElement('li');                
      193 -        li.className = 'jct-nav-item';                        
      194 -        if (item.url) li.setAttribute('data-url', item.url);  
      195 -                                                              
      196 -        var a = document.createElement('a');                  
      197 -        a.href = item.url || '#';                             
      198 -        a.setAttribute('role', 'menuitem');                   
      199 -        if (hasChildren) {                                    
      200 -            a.setAttribute('aria-haspopup', 'true');          
      201 -            a.setAttribute('aria-expanded', 'false');         
      202 -        }                                                     
      203 -                                                              
      204 -        var icon = document.createElement('span');            
      205 -        icon.className = 'aui-icon aui-icon-small ' + resolveI
          -con(item.label) + ' jct-nav-icon';                            
      206 -                                                              
      207 -        var labelEl = document.createElement('span');         
      208 -        labelEl.className = 'jct-nav-label';                  
      209 -        labelEl.textContent = item.label || '';               
      210 -                                                              
      211 -        a.appendChild(icon);                                  
      212 -        a.appendChild(labelEl);                               
      213 -                                                              
      214 -        if (hasChildren) {                                    
      215 -            var arrow = document.createElement('span');       
      216 -            arrow.className = 'jct-nav-arrow jct-nav-label';  
      217 -            arrow.innerHTML = '&#9660;';                      
      218 -            arrow.style.marginLeft = 'auto';                  
      219 -            a.appendChild(arrow);                             
      220 -        }                                                     
      221 -                                                              
      222 -        li.appendChild(a);                                    
      223 -                                                              
      224 -        if (hasChildren) {                                    
      225 -            var sub = document.createElement('ul');           
      226 -            sub.className = 'jct-nav-sub';                    
      227 -            sub.setAttribute('role', 'menu');                 
      228 -            item.items.forEach(function (child) {             
      229 -                sub.appendChild(buildApiNavItem(child));      
      230 -            });                                               
      231 -            li.appendChild(sub);                              
      232 -        }                                                     
      233 -                                                              
      234 -        return li;                                            
      235 -    }                                                         
      236 -                                                              
      237 -    /* =======================================================
          -=========                                                     
      238 -       方案 B（降级）：从 header DOM 抓取一级项               
      239 -       只抓 .aui-header-primary 内的 .aui-nav，绝对不碰 second
          -ary                                                           
      240 -       =======================================================
          -========= */                                                  
      171      function waitForPrimaryNav(callback) {
      172          var elapsed = 0;
      173          function check() {
      244 -            var primaryNav = document.querySelector(          
      245 -                '#header .aui-header-primary .aui-nav, ' +    
      246 -                '#header .aui-header-primary > nav > ul'      
      174 +            var nav = document.querySelector(                 
      175 +                '#header .aui-header-primary .aui-nav'        
      176              );
      248 -            if (primaryNav && primaryNav.children.length > 0) 
          -{                                                             
      249 -                callback(primaryNav);                         
      177 +            if (nav && nav.children.length > 0) {             
      178 +                callback(nav);                                
      179              } else if (elapsed < 5000) {
      251 -                elapsed += 200;                               
      252 -                setTimeout(check, 200);                       
      180 +                elapsed += 150;                               
      181 +                setTimeout(check, 150);                       
      182              } else {
      183                  callback(null);
      184              }
     ...
      186          check();
      187      }
      188  
      189 +    /* =======================================================
          +=========                                                     
      190 +       从 header DOM 填充一级项（含三角按钮）                 
      191 +       =======================================================
          +========= */                                                  
      192      function populateFromHeaderDOM(primaryNav) {
      193          var list = document.getElementById('jct-nav-list');
      194          if (!list) return;
      195          list.innerHTML = '';
      196  
      265 -        // 只处理 primary nav 的 li，不碰 secondary           
      266 -        var selector = primaryNav                             
      267 -            ? ':scope > li'                                   
      268 -            : '#header .aui-header-primary .aui-nav > li, ' + 
      269 -              '#header .aui-header-primary > nav > ul > li';  
      270 -                                                              
      271 -        var items = primaryNav                                
      272 -            ? primaryNav.querySelectorAll(':scope > li')      
      273 -            : document.querySelectorAll(                      
      274 -                '#header .aui-header-primary .aui-nav > li'); 
      275 -                                                              
      276 -        if (!items || !items.length) {                        
      277 -            populateFallbackNav(list);                        
      278 -            return;                                           
      279 -        }                                                     
      280 -                                                              
      281 -        items.forEach(function (li) {                         
      282 -            var a = li.querySelector(':scope > a, :scope > spa
          -n > a');                                                      
      197 +        var items = primaryNav.querySelectorAll(':scope > li')
          +;                                                             
      198 +        items.forEach(function (headerLi) {                   
      199 +            var a = headerLi.querySelector(':scope > a, :scope
          + > span > a');                                                
      200              if (!a) return;
      201              var label = a.textContent.trim();
      202              if (!label) return;
      203  
      287 -            var navLi = document.createElement('li');         
      288 -            navLi.className = 'jct-nav-item';                 
      289 -            navLi.setAttribute('data-url', a.href || '');     
      204 +            // "新建"按钮放进侧边栏顶部独立区域               
      205 +            if (headerLi.id === 'create-menu') {              
      206 +                var createWrap = document.createElement('div')
          +;                                                             
      207 +                createWrap.className = 'jct-create-wrap';     
      208 +                var createBtn = document.createElement('a');  
      209 +                createBtn.href = a.href || '#';               
      210 +                createBtn.className = 'jct-create-btn';       
      211 +                createBtn.textContent = '+ 新建';             
      212 +                createBtn.setAttribute('id', 'jct-create-link'
          +);                                                            
      213 +                createWrap.appendChild(createBtn);            
      214 +                list.parentNode.insertBefore(createWrap, list)
          +;                                                             
      215 +                return;                                       
      216 +            }                                                 
      217  
      218 +            var li = document.createElement('li');            
      219 +            li.className = 'jct-nav-item';                    
      220 +            li.setAttribute('data-nav-id', a.id || '');       
      221 +            li.setAttribute('data-aui-key', a.getAttribute('da
          +ta-aui-dropdown2-ajax-key') || '');                           
      222 +                                                              
      223 +            // 主链接                                         
      224              var link = document.createElement('a');
      225              link.href = a.href || '#';
      226 +            link.className = 'jct-nav-link';                  
      227              link.setAttribute('role', 'menuitem');
      228  
      229              var iconEl = document.createElement('span');
      296 -            iconEl.className = 'aui-icon aui-icon-small ' + re
          -solveIcon(label) + ' jct-nav-icon';                           
      230 +            iconEl.className = 'jct-nav-icon ' + resolveIcon(l
          +abel);                                                        
      231 +                                                              
      232              var labelEl = document.createElement('span');
      233              labelEl.className = 'jct-nav-label';
      234              labelEl.textContent = label;
      235  
      236              link.appendChild(iconEl);
      237              link.appendChild(labelEl);
      303 -            navLi.appendChild(link);                          
      304 -            list.appendChild(navLi);                          
      238 +            li.appendChild(link);                             
      239  
      306 -            // 尝试抓已渲染的 dropdown 子项                   
      307 -            var dropId = a.getAttribute('aria-controls');     
      308 -            if (dropId) {                                     
      309 -                var drop = document.getElementById(dropId);   
      310 -                if (drop) {                                   
      311 -                    appendSubItemsFromDropdown(navLi, drop);  
      312 -                }                                             
      313 -            }                                                 
      240 +            // 三角展开按钮（"新建"无子菜单故跳过）           
      241 +            var expandBtn = document.createElement('button'); 
      242 +            expandBtn.className = 'jct-expand-btn';           
      243 +            expandBtn.setAttribute('aria-label', '展开' + labe
          +l + '子菜单');                                                
      244 +            expandBtn.setAttribute('title', '展开');          
      245 +            expandBtn.innerHTML = '&#9654;'; // ▶             
      246 +            expandBtn.setAttribute('data-loaded', 'false');   
      247 +            li.appendChild(expandBtn);                        
      248 +                                                              
      249 +            // 占位子菜单 ul                                  
      250 +            var sub = document.createElement('ul');           
      251 +            sub.className = 'jct-nav-sub';                    
      252 +            sub.setAttribute('role', 'menu');                 
      253 +            sub.innerHTML = '<li class="jct-sub-loading"><span
          + class="jct-nav-label">加载中…</span></li>';                  
      254 +            li.appendChild(sub);                              
      255 +                                                              
      256 +            list.appendChild(li);                             
      257          });
      258  
      316 -        log('DOM菜单已填充（降级模式）');                     
      259 +        // 绑定展开按钮点击                                   
      260 +        bindExpandBtns();                                     
      261 +                                                              
      262 +        log('已从 header DOM 填充 ' + list.children.length + '
          + 个导航项');                                                  
      263      }
      264  
      319 -    function populateFallbackNav(list) {                      
      265 +    /* =======================================================
          +=========                                                     
      266 +       降级导航（API 超时时）                                 
      267 +       =======================================================
          +========= */                                                  
      268 +    function populateFallbackNav() {                          
      269          var ctx = AJS.contextPath();
      270          var items = [
      322 -            { label: 'Dashboard', url: ctx + '/secure/Dashboar
          -d.jspa' },                                                    
      323 -            { label: '项目',      url: ctx + '/secure/BrowsePr
          -ojects.jspa' },                                               
      324 -            { label: '问题',      url: ctx + '/issues/?jql=' }
          -,                                                             
      325 -            { label: '看板',      url: ctx + '/secure/ManageRa
          -pidViews.jspa' }                                              
      271 +            { id: 'home_link',    label: '仪表板', url: ctx + 
          +'/secure/Dashboard.jspa',     type: 'dashboard' },            
      272 +            { id: 'browse_link',  label: '项目',   url: ctx + 
          +'/secure/BrowseProjects.jspa', type: 'project'   },           
      273 +            { id: 'find_link',    label: '问题',   url: ctx + 
          +'/issues/?jql=',               type: 'issue'     },           
      274 +            { id: 'greenhopper_menu', label: '看板', url: ctx 
          ++ '/secure/ManageRapidViews.jspa', type: 'board' }            
      275          ];
      276 +        var list = document.getElementById('jct-nav-list');   
      277 +        if (!list) return;                                    
      278 +        list.innerHTML = '';                                  
      279 +                                                              
      280          items.forEach(function (item) {
      281              var li = document.createElement('li');
      282              li.className = 'jct-nav-item';
      330 -            li.setAttribute('data-url', item.url);            
      331 -            li.innerHTML = '<a href="' + escapeAttr(item.url) 
          -+ '" role="menuitem">' +                                      
      332 -                '<span class="aui-icon aui-icon-small ' + reso
          -lveIcon(item.label) + ' jct-nav-icon"></span>' +              
      333 -                '<span class="jct-nav-label">' + escapeHTML(it
          -em.label) + '</span></a>';                                    
      283 +            li.setAttribute('data-nav-id', item.id);          
      284 +            li.setAttribute('data-nav-type', item.type);      
      285 +            li.innerHTML =                                    
      286 +                '<a href="' + escAttr(item.url) + '" class="jc
          +t-nav-link" role="menuitem">' +                               
      287 +                    '<span class="jct-nav-icon ' + resolveIcon
          +(item.label) + '"></span>' +                                  
      288 +                    '<span class="jct-nav-label">' + esc(item.
          +label) + '</span>' +                                          
      289 +                '</a>' +                                      
      290 +                '<button class="jct-expand-btn" aria-label="展
          +开子菜单" title="展开" data-loaded="false">&#9654;</button>' +
      291 +                '<ul class="jct-nav-sub" role="menu">' +      
      292 +                    '<li class="jct-sub-loading"><span class="
          +jct-nav-label">加载中…</span></li>' +                         
      293 +                '</ul>';                                      
      294              list.appendChild(li);
      295          });
      296 +                                                              
      297 +        bindExpandBtns();                                     
      298      }
      299  
      300      /* =======================================================
           =========
      339 -       追加子菜单项（从已渲染的 dropdown 元素）               
      301 +       展开按钮逻辑 — 点击时按类型拉取 REST API               
      302         =======================================================
           ========= */
      341 -    function appendSubItemsFromDropdown(sideItem, dropdownEl) 
          -{                                                             
      342 -        var links = dropdownEl.querySelectorAll('a[href]');   
      343 -        if (!links.length) return;                            
      303 +    function bindExpandBtns() {                               
      304 +        document.querySelectorAll('#jct-side-nav .jct-expand-b
          +tn').forEach(function (btn) {                                 
      305 +            btn.addEventListener('click', function (e) {      
      306 +                e.stopPropagation();                          
      307 +                e.preventDefault();                           
      308  
      345 -        var sub = sideItem.querySelector(':scope > .jct-nav-su
          -b');                                                          
      346 -        if (!sub) {                                           
      347 -            sub = document.createElement('ul');               
      348 -            sub.className = 'jct-nav-sub';                    
      349 -            sub.setAttribute('role', 'menu');                 
      350 -            sideItem.appendChild(sub);                        
      309 +                var li = btn.closest('.jct-nav-item');        
      310 +                if (!li) return;                              
      311  
      352 -            var parentLink = sideItem.querySelector(':scope > 
          -a');                                                          
      353 -            if (parentLink) {                                 
      354 -                parentLink.setAttribute('aria-haspopup', 'true
          -');                                                           
      355 -                parentLink.setAttribute('aria-expanded', 'fals
          -e');                                                          
      356 -                if (!parentLink.querySelector('.jct-nav-arrow'
          -)) {                                                          
      357 -                    var arrow = document.createElement('span')
          -;                                                             
      358 -                    arrow.className = 'jct-nav-arrow jct-nav-l
          -abel';                                                        
      359 -                    arrow.innerHTML = '&#9660;';              
      360 -                    arrow.style.marginLeft = 'auto';          
      361 -                    parentLink.appendChild(arrow);            
      312 +                var isOpen = li.classList.toggle('open');     
      313 +                btn.innerHTML = isOpen ? '&#9660;' : '&#9654;'
          +; // ▼ / ▶                                                    
      314 +                                                              
      315 +                // 首次展开时才加载数据                       
      316 +                if (isOpen && btn.getAttribute('data-loaded') 
          +=== 'false') {                                                
      317 +                    btn.setAttribute('data-loaded', 'pending')
          +;                                                             
      318 +                    var navId  = li.getAttribute('data-nav-id'
          +)  || '';                                                     
      319 +                    var navType = li.getAttribute('data-nav-ty
          +pe') || detectNavType(navId);                                 
      320 +                    fetchSubItems(navType, navId, function (su
          +bItems) {                                                     
      321 +                        renderSubItems(li, subItems);         
      322 +                        btn.setAttribute('data-loaded', 'true'
          +);                                                            
      323 +                        highlightActiveNavItem();             
      324 +                    });                                       
      325                  }
      363 -            }                                                 
      364 -        } else {                                              
      365 -            sub.innerHTML = '';                               
      326 +            });                                               
      327 +        });                                                   
      328 +    }                                                         
      329 +                                                              
      330 +    /* 根据 header 中原始 <a> id 推断类型 */                  
      331 +    function detectNavType(navId) {                           
      332 +        var map = {                                           
      333 +            'home_link': 'dashboard', 'browse_link': 'project'
          +,                                                             
      334 +            'find_link': 'issue', 'greenhopper_menu': 'board',
      335 +            'admin_link': 'admin', 'plans': 'plan'            
      336 +        };                                                    
      337 +        return map[navId] || 'generic';                       
      338 +    }                                                         
      339 +                                                              
      340 +    /* =======================================================
          +=========                                                     
      341 +       子菜单数据拉取                                         
      342 +       =======================================================
          +========= */                                                  
      343 +    function fetchSubItems(type, navId, callback) {           
      344 +        var ctx = AJS.contextPath();                          
      345 +                                                              
      346 +        switch (type) {                                       
      347 +            case 'project':                                   
      348 +                // 最近访问的项目                             
      349 +                $.ajax({                                      
      350 +                    url: ctx + '/rest/api/2/project?recent=10&
          +expand=&fields=key,name,projectTypeKey',                      
      351 +                    type: 'GET', dataType: 'json',            
      352 +                    success: function (data) {                
      353 +                        var items = (data || []).slice(0, 10).
          +map(function (p) {                                            
      354 +                            return { label: p.name, url: ctx +
          + '/browse/' + p.key };                                        
      355 +                        });                                   
      356 +                        items.push({ label: '查看所有项目', ur
          +l: ctx + '/secure/BrowseProjects.jspa', divider: true });     
      357 +                        callback(items);                      
      358 +                    },                                        
      359 +                    error: function () {                      
      360 +                        callback([                            
      361 +                            { label: '查看所有项目', url: ctx 
          ++ '/secure/BrowseProjects.jspa' },                            
      362 +                            { label: '新建项目', url: ctx + '/
          +secure/CreateProjectSelectProjectType!default.jspa' }         
      363 +                        ]);                                   
      364 +                    }                                         
      365 +                });                                           
      366 +                break;                                        
      367 +                                                              
      368 +            case 'issue':                                     
      369 +                // 收藏的过滤器 + 快捷入口                    
      370 +                $.ajax({                                      
      371 +                    url: ctx + '/rest/api/2/filter/favourite?e
          +xpand=',                                                      
      372 +                    type: 'GET', dataType: 'json',            
      373 +                    success: function (data) {                
      374 +                        var items = (data || []).slice(0, 8).m
          +ap(function (f) {                                             
      375 +                            return { label: f.name, url: ctx +
          + '/issues/?filter=' + f.id };                                 
      376 +                        });                                   
      377 +                        items.unshift({ label: '我的未解决问题
          +', url: ctx + '/issues/?jql=assignee%3DcurrentUser()%20AND%20r
          +esolution%3DUnresolved' });                                   
      378 +                        items.push({ label: '高级搜索 (JQL)', 
          +url: ctx + '/issues/?jql=', divider: true });                 
      379 +                        callback(items);                      
      380 +                    },                                        
      381 +                    error: function () {                      
      382 +                        callback([                            
      383 +                            { label: '我的未解决问题', url: ct
          +x + '/issues/?jql=assignee%3DcurrentUser()%20AND%20resolution%
          +3DUnresolved' },                                              
      384 +                            { label: '全部问题', url: ctx + '/
          +issues/?jql=order+by+created+DESC' },                         
      385 +                            { label: '高级搜索', url: ctx + '/
          +issues/?jql=' }                                               
      386 +                        ]);                                   
      387 +                    }                                         
      388 +                });                                           
      389 +                break;                                        
      390 +                                                              
      391 +            case 'board':                                     
      392 +            case 'dashboard':                                 
      393 +                // 看板列表 / 仪表板列表                      
      394 +                var apiUrl = type === 'board'                 
      395 +                    ? ctx + '/rest/agile/1.0/board?maxResults=
          +10'                                                           
      396 +                    : ctx + '/rest/api/2/dashboard?maxResults=
          +10';                                                          
      397 +                $.ajax({                                      
      398 +                    url: apiUrl, type: 'GET', dataType: 'json'
          +,                                                             
      399 +                    success: function (data) {                
      400 +                        var list = data.values || data.dashboa
          +rds || data || [];                                            
      401 +                        var items = list.slice(0, 10).map(func
          +tion (b) {                                                    
      402 +                            return {                          
      403 +                                label: b.name || b.title || ''
          +,                                                             
      404 +                                url: type === 'board'         
      405 +                                    ? ctx + '/secure/RapidBoar
          +d.jspa?rapidView=' + b.id                                     
      406 +                                    : ctx + '/secure/Dashboard
          +.jspa?selectPageId=' + b.id                                   
      407 +                            };                                
      408 +                        });                                   
      409 +                        if (!items.length) {                  
      410 +                            items.push({ label: type === 'boar
          +d' ? '管理看板' : '仪表板首页',                               
      411 +                                         url: type === 'board'
      412 +                                              ? ctx + '/secure
          +/ManageRapidViews.jspa'                                       
      413 +                                              : ctx + '/secure
          +/Dashboard.jspa' });                                          
      414 +                        }                                     
      415 +                        callback(items);                      
      416 +                    },                                        
      417 +                    error: function () {                      
      418 +                        var fallUrl = type === 'board'        
      419 +                            ? ctx + '/secure/ManageRapidViews.
          +jspa'                                                         
      420 +                            : ctx + '/secure/Dashboard.jspa'; 
      421 +                        callback([{ label: type === 'board' ? 
          +'所有看板' : '我的仪表板', url: fallUrl }]);                  
      422 +                    }                                         
      423 +                });                                           
      424 +                break;                                        
      425 +                                                              
      426 +            default:                                          
      427 +                // 无已知 API，尝试从原始 header dropdown 内容
          +抓取                                                          
      428 +                var dropEl = navId ? document.getElementById(n
          +avId + '-content') : null;                                    
      429 +                if (dropEl) {                                 
      430 +                    var links = dropEl.querySelectorAll('a[hre
          +f]');                                                         
      431 +                    var fallItems = [];                       
      432 +                    var seen = {};                            
      433 +                    links.forEach(function (a) {              
      434 +                        var href = a.href || '';              
      435 +                        var text = a.textContent.trim();      
      436 +                        if (text && href && !seen[href] && tex
          +t !== '-') {                                                  
      437 +                            seen[href] = true;                
      438 +                            fallItems.push({ label: text, url:
          + href });                                                     
      439 +                        }                                     
      440 +                    });                                       
      441 +                    callback(fallItems);                      
      442 +                } else {                                      
      443 +                    callback([]);                             
      444 +                }                                             
      445 +                break;                                        
      446          }
      447 +    }                                                         
      448  
      368 -        var seen = {};                                        
      369 -        links.forEach(function (a) {                          
      370 -            var href = a.href || '';                          
      371 -            var text = a.textContent.trim();                  
      372 -            if (!text || !href || seen[href] || text === '-') 
          -return;                                                       
      373 -            seen[href] = true;                                
      449 +    /* =======================================================
          +=========                                                     
      450 +       渲染子菜单项                                           
      451 +       =======================================================
          +========= */                                                  
      452 +    function renderSubItems(li, items) {                      
      453 +        var sub = li.querySelector(':scope > .jct-nav-sub');  
      454 +        if (!sub) return;                                     
      455 +        sub.innerHTML = '';                                   
      456  
      375 -            var li = document.createElement('li');            
      376 -            li.className = 'jct-nav-item';                    
      377 -            li.setAttribute('data-url', href);                
      457 +        if (!items || !items.length) {                        
      458 +            sub.innerHTML = '<li class="jct-sub-empty"><span c
          +lass="jct-nav-label">暂无内容</span></li>';                   
      459 +            return;                                           
      460 +        }                                                     
      461  
      379 -            var link = document.createElement('a');           
      380 -            link.href = href;                                 
      381 -            link.setAttribute('role', 'menuitem');            
      382 -            link.innerHTML =                                  
      383 -                '<span class="aui-icon aui-icon-small aui-icon
          -font-nav-bullets jct-nav-icon"></span>' +                     
      384 -                '<span class="jct-nav-label">' + escapeHTML(te
          -xt) + '</span>';                                              
      385 -            li.appendChild(link);                             
      386 -            sub.appendChild(li);                              
      462 +        items.forEach(function (item) {                       
      463 +            if (item.divider) {                               
      464 +                var sep = document.createElement('li');       
      465 +                sep.className = 'jct-sub-divider';            
      466 +                sub.appendChild(sep);                         
      467 +            }                                                 
      468 +            var subLi = document.createElement('li');         
      469 +            subLi.className = 'jct-nav-item';                 
      470 +            subLi.setAttribute('data-url', item.url || '');   
      471 +            subLi.innerHTML =                                 
      472 +                '<a href="' + escAttr(item.url || '#') + '" cl
          +ass="jct-nav-link" role="menuitem">' +                        
      473 +                    '<span class="jct-nav-icon aui-iconfont-na
          +v-bullets"></span>' +                                         
      474 +                    '<span class="jct-nav-label">' + esc(item.
          +label || '') + '</span>' +                                    
      475 +                '</a>';                                       
      476 +            sub.appendChild(subLi);                           
      477          });
      478      }
      479  
      480      /* =======================================================
           =========
      391 -       高亮当前页面对应菜单项                                 
      481 +       高亮当前页面菜单项                                     
      482         =======================================================
           ========= */
      483      function highlightActiveNavItem() {
      484          var current = window.location.pathname + window.locati
           on.search;
      395 -        document.querySelectorAll('#jct-side-nav .jct-nav-item
          -[data-url]').forEach(function (li) {                          
      485 +        document.querySelectorAll('#jct-side-nav .jct-nav-item
          +').forEach(function (li) {                                    
      486              li.classList.remove('active');
      487 +        });                                                   
      488 +        document.querySelectorAll('#jct-side-nav .jct-nav-item
          +[data-url]').forEach(function (li) {                          
      489              var url = li.getAttribute('data-url') || '';
      490              try {
      491                  var path = new URL(url, window.location.origin
           ).pathname;
      400 -                if (path.length > 1 && current.indexOf(path) =
          -== 0) li.classList.add('active');                             
      492 +                if (path.length > 1 && current.indexOf(path) =
          +== 0) {                                                       
      493 +                    li.classList.add('active');               
      494 +                }                                             
      495              } catch (e) { /* ignore */ }
      496          });
      403 -        // 展开包含激活子项的父项                             
      404 -        document.querySelectorAll('#jct-side-nav .jct-nav-sub 
          -.jct-nav-item.active').forEach(function (li) {                
      405 -            var parent = li.closest('#jct-side-nav .jct-nav-li
          -st > .jct-nav-item');                                         
      406 -            if (!parent) return;                              
      407 -            parent.classList.add('open');                     
      408 -            var arrow = parent.querySelector(':scope > a .jct-
          -nav-arrow');                                                  
      409 -            if (arrow) arrow.innerHTML = '&#9650;';           
      410 -            var pl = parent.querySelector(':scope > a');      
      411 -            if (pl) pl.setAttribute('aria-expanded', 'true'); 
      412 -        });                                                   
      497 +        // 展开含有激活子项的父项                             
      498 +        document.querySelectorAll('#jct-side-nav .jct-nav-sub 
          +.jct-nav-item.active')                                        
      499 +            .forEach(function (activeLi) {                    
      500 +                var parent = activeLi.closest('#jct-side-nav .
          +jct-nav-list > .jct-nav-item');                               
      501 +                if (!parent || parent.classList.contains('open
          +')) return;                                                   
      502 +                parent.classList.add('open');                 
      503 +                var btn = parent.querySelector(':scope > .jct-
          +expand-btn');                                                 
      504 +                if (btn) btn.innerHTML = '&#9660;';           
      505 +            });                                               
      506      }
      507  
      508      /* =======================================================
           =========
      416 -       二级菜单展开 / 折叠                                    
      509 +       折叠/展开导航                                          
      510         =======================================================
           ========= */
      418 -    function bindSubMenuToggle() {                            
      419 -        document.addEventListener('click', function (e) {     
      420 -            if (!document.getElementById('jct-side-nav')) retu
          -rn;                                                           
      421 -                                                              
      422 -            // 只处理侧边栏一级菜单项的点击                   
      423 -            var navItem = e.target.closest && e.target.closest
          -('#jct-side-nav .jct-nav-list > .jct-nav-item');              
      424 -            if (!navItem) return;                             
      425 -                                                              
      426 -            var sub = navItem.querySelector(':scope > .jct-nav
          --sub');                                                       
      427 -            if (!sub) return; // 没有子菜单，正常跳转         
      428 -                                                              
      429 -            var link = e.target.closest('a');                 
      430 -            if (!link) return;                                
      431 -                                                              
      432 -            e.preventDefault();                               
      433 -            var isOpen = navItem.classList.toggle('open');    
      434 -            var arrow = navItem.querySelector(':scope > a .jct
          --nav-arrow');                                                 
      435 -            if (arrow) arrow.innerHTML = isOpen ? '&#9650;' : 
          -'&#9660;';                                                    
      436 -            link.setAttribute('aria-expanded', String(isOpen))
          -;                                                             
      437 -        });                                                   
      438 -    }                                                         
      439 -                                                              
      440 -    /* =======================================================
          -=========                                                     
      441 -       折叠导航                                               
      442 -       =======================================================
          -========= */                                                  
      511      function toggleNavCollapse() {
      512          var collapsed = document.body.classList.toggle('jct-na
           v-collapsed');
      513          localStorage.setItem(LS_COLLAPSED, String(collapsed));
      446 -        var btn = document.getElementById('jct-nav-toggle');  
      447 -        if (btn) btn.innerHTML = collapsed ? '&#9654;' : '&#96
          -64;';                                                         
      514      }
      515  
      516      /* =======================================================
           =========
     ...
      519      function syncThemeBtns() {
      520          var current = document.body.getAttribute('data-jct-the
           me') || 'palace-red';
      521          document.querySelectorAll('.jct-theme-btn').forEach(fu
           nction (b) {
      456 -            b.classList.toggle('jct-theme-btn-active', b.getAt
          -tribute('data-theme') === current);                           
      522 +            b.classList.toggle('active', b.getAttribute('data-
          +theme') === current);                                         
      523          });
      524      }
      525  
     ...
      529              if (!btn) return;
      530              var theme = btn.getAttribute('data-theme');
      531              if (!theme) return;
      466 -                                                              
      532              document.body.setAttribute('data-jct-theme', theme
           );
      533              localStorage.setItem(LS_THEME, theme);
      534              syncThemeBtns();
      470 -                                                              
      535              $.ajax({
      536                  url: REST_BASE + '/config', type: 'POST',
      537                  contentType: 'application/json',
      538                  data: JSON.stringify({ activeTheme: theme }),
      475 -                error: function () { log('主题同步服务端失败（
          -本地已生效）'); }                                             
      539 +                error: function () { log('主题同步失败（本地已
          +生效）'); }                                                   
      540              });
      541          });
      542      }
      543  
      544      /* =======================================================
           =========
      481 -       登录页增强（纯视觉，不动认证逻辑）                     
      482 -       =======================================================
          -========= */                                                  
      483 -    function enhanceLoginPage() {                             
      484 -        document.querySelectorAll('.aui-message-error,.error-a
          -rea,#usernameerror,#passworderror')                           
      485 -            .forEach(function (el) {                          
      486 -                el.style.display = el.textContent.trim() ? 'bl
          -ock' : 'none';                                                
      487 -            });                                               
      488 -    }                                                         
      489 -                                                              
      490 -    /* =======================================================
          -=========                                                     
      545         图标映射
      546         =======================================================
           ========= */
      547      function resolveIcon(label) {
      548          var map = {
      495 -            'Dashboard': 'aui-iconfont-home-filled',          
      496 -            'Projects': 'aui-iconfont-roadmap', '项目': 'aui-i
          -confont-roadmap',                                             
      497 -            'Issues': 'aui-iconfont-issue',     '问题': 'aui-i
          -confont-issue',                                               
      498 -            'Boards': 'aui-iconfont-sprint',    '看板': 'aui-i
          -confont-sprint',                                              
      499 -            'People': 'aui-iconfont-people',                  
      500 -            'Apps': 'aui-iconfont-addon',                     
      501 -            'Plans': 'aui-iconfont-calendar',                 
      502 -            'Components': 'aui-iconfont-component',           
      503 -            'Releases': 'aui-iconfont-version',               
      504 -            '搜索': 'aui-iconfont-search'                     
      549 +            'Dashboard': 'aui-iconfont-home-filled',  '仪表板'
          +: 'aui-iconfont-home-filled',                                 
      550 +            'Projects':  'aui-iconfont-roadmap',       '项目':
          +   'aui-iconfont-roadmap',                                    
      551 +            'Issues':    'aui-iconfont-issue',          '问题'
          +:   'aui-iconfont-issue',                                     
      552 +            'Boards':    'aui-iconfont-sprint',         '看板'
          +:   'aui-iconfont-sprint',                                    
      553 +            'People':    'aui-iconfont-people',               
      554 +            'Apps':      'aui-iconfont-addon',                
      555 +            'Plans':     'aui-iconfont-calendar',       '面板'
          +:   'aui-iconfont-calendar'                                   
      556          };
      557          return map[label] || 'aui-iconfont-nav-bullets';
      558      }
      559  
      560      /* =======================================================
           =========
      561 +       登录页增强（纯视觉）                                   
      562 +       =======================================================
          +========= */                                                  
      563 +    function enhanceLoginPage() {                             
      564 +        document.querySelectorAll('.aui-message-error,.error-a
          +rea,#usernameerror,#passworderror')                           
      565 +            .forEach(function (el) {                          
      566 +                el.style.display = el.textContent.trim() ? 'bl
          +ock' : 'none';                                                
      567 +            });                                               
      568 +    }                                                         
      569 +                                                              
      570 +    /* =======================================================
          +=========                                                     
      571         入口
      572         =======================================================
           ========= */
      573      function init() {
     ...
      581  
      582              replaceLogo();
      583  
      523 -            if (cfg.sideNavEnabled) {                         
      524 -                buildSideNav(cfg);                            
      584 +            if (cfg.sideNavEnabled && !isAdminPage()) {       
      585 +                hidePrimaryNavItems();                        
      586 +                buildSideNav();                               
      587              }
      588          });
      589      }

● Now update the CSS — key change: sidebar starts at top: 56px (below header),
  header gets NO margin-left:

● Write(src/main/resources/css/jira-china-theme.css)
  ⎿  Added 259 lines, removed 240 lines
       1  /**
       2 - * jira-china-theme.css                                        
       3 - * 行政办公风格主题 — 故宫红 / 科技灰                          
       2 + * jira-china-theme.css  v3.0                                  
       3   *
       5 - * 规则：                                                      
       6 - *  1. 所有样式仅作用于 body[data-jct-theme] 后代，保证插件禁用
         -后完全还原。                                                   
       7 - *  2. 图标字体、代码块、JQL 编辑器排除在全局字体覆盖范围之外。
       8 - *  3. 左侧导航通过 JS 添加 .jct-sidenav 类到 #page-body 上后激
         -活。                                                           
       9 - *  4. 登录页样式仅作用于 body.login-page[data-jct-theme]。    
      10 - *  5. 系统管理页面（body.admin-page）字体保守覆盖。           
       4 + * 架构变更（v3.0）：                                          
       5 + *  1. 侧边栏从 top:56px 开始（header 正下方），header 保持全宽
       6 + *     → 齿轮/头像永远可见，不受侧边栏影响                     
       7 + *  2. 不再给 #header 添加 margin-left                         
       8 + *  3. 内容区和 #stalker 仍偏移 jct-nav-width                  
       9 + *  4. 管理页面不注入侧边栏                                    
      10   */
      11  
      12  /* ============================================================
     ...
      15  
      16  /* ---------- 故宫红主题 ---------- */
      17  body[data-jct-theme="palace-red"] {
      19 -    /* 主色 */                                                 
      20 -    --jct-primary:        #8B1A1A;   /* 故宫深红 */            
      18 +    --jct-primary:        #8B1A1A;                             
      19      --jct-primary-hover:  #A52020;
      20      --jct-primary-light:  #C0392B;
      23 -    --jct-primary-bg:     #FDF3F3;   /* 极淡红底 */            
      21 +    --jct-primary-bg:     #FDF3F3;                             
      22  
      25 -    /* 导航 */                                                 
      26 -    --jct-nav-bg:         #6B1212;   /* 暗红导航背景 */        
      23 +    --jct-nav-bg:         #6B1212;                             
      24      --jct-nav-text:       #F5E6E6;
      25      --jct-nav-hover-bg:   #8B1A1A;
      26      --jct-nav-active-bg:  #C0392B;
      27      --jct-nav-active-text:#FFFFFF;
      28      --jct-nav-border:     #4A0D0D;
      29      --jct-nav-width:      220px;
      30 +    --jct-header-height:  56px;                                
      31  
      34 -    /* 顶栏 */                                                 
      32      --jct-topbar-bg:      #8B1A1A;
      33      --jct-topbar-text:    #FFFFFF;
      34  
      38 -    /* 内容区 */                                               
      35      --jct-content-bg:     #FAFAFA;
      36      --jct-surface:        #FFFFFF;
      37      --jct-border:         #DCCFCF;
     ...
      40      --jct-link:           #8B1A1A;
      41      --jct-link-hover:     #C0392B;
      42  
      47 -    /* 按钮 */                                                 
      48 -    --jct-btn-primary-bg:      #8B1A1A;                        
      49 -    --jct-btn-primary-text:    #FFFFFF;                        
      50 -    --jct-btn-primary-hover:   #A52020;                        
      43 +    --jct-btn-primary-bg:   #8B1A1A;                           
      44 +    --jct-btn-primary-text: #FFFFFF;                           
      45 +    --jct-btn-primary-hover:#A52020;                           
      46  
      52 -    /* 登录页 */                                               
      47      --jct-login-bg:       #6B1212;
      48      --jct-login-panel-bg: #FFFFFF;
      49      --jct-login-accent:   #C0392B;
      50  
      57 -    /* 字体 */                                                 
      51      --jct-font-family: "SimSun", "宋体", "STSong", serif;
      52      --jct-font-size-base: 14px;
      53  }
     ...
      66      --jct-nav-active-text:#FFFFFF;
      67      --jct-nav-border:     #152232;
      68      --jct-nav-width:      220px;
      69 +    --jct-header-height:  56px;                                
      70  
      71      --jct-topbar-bg:      #2D4059;
      72      --jct-topbar-text:    #FFFFFF;
     ...
      79      --jct-link:           #2D4059;
      80      --jct-link-hover:     #4A6FA5;
      81  
      88 -    --jct-btn-primary-bg:      #2D4059;                        
      89 -    --jct-btn-primary-text:    #FFFFFF;                        
      90 -    --jct-btn-primary-hover:   #3A5270;                        
      82 +    --jct-btn-primary-bg:   #2D4059;                           
      83 +    --jct-btn-primary-text: #FFFFFF;                           
      84 +    --jct-btn-primary-hover:#3A5270;                           
      85  
      86      --jct-login-bg:       #1E2D3D;
      87      --jct-login-panel-bg: #FFFFFF;
     ...
       92  }
       93  
       94  /* ===========================================================
           =
      101 -   全局字体覆盖（宋体）                                       
      102 -   排除：图标字体、代码块、JQL 编辑器、等宽字体               
       95 +   全局字体（宋体）— 排除图标/代码/JQL                        
       96     ===========================================================
           = */
       97  
       98  body[data-jct-theme].jct-font-enabled,
     ...
      101      [class*="aui-icon"],
      102      [class^="fa-"],
      103      [class^="glyphicon"],
      111 -    code,                                                     
      112 -    pre,                                                      
      113 -    kbd,                                                      
      114 -    samp,                                                     
      115 -    .monospaced,                                              
      116 -    .code,                                                    
      117 -    .jql-editor,                                              
      118 -    .jql-editor *,                                            
      119 -    .CodeMirror,                                              
      120 -    .CodeMirror *,                                            
      121 -    #jql-editor,                                              
      122 -    #jql-editor *,                                            
      123 -    .atlassian-icon,                                          
      124 -    .atlassian-icon *,                                        
      125 -    .jira-icon,                                               
      126 -    .jira-icon *                                              
      104 +    code, pre, kbd, samp,                                     
      105 +    .monospaced, .code,                                       
      106 +    .jql-editor, .jql-editor *,                               
      107 +    .CodeMirror, .CodeMirror *,                               
      108 +    #jql-editor, #jql-editor *,                               
      109 +    .atlassian-icon, .atlassian-icon *,                       
      110 +    .jira-icon, .jira-icon *                                  
      111  ) {
      112      font-family: var(--jct-font-family) !important;
      113  }
     ...
      123  }
      124  
      125  /* ===========================================================
           =
      142 -   全局色彩 & 基础样式                                        
      126 +   全局基础                                                   
      127     ===========================================================
           = */
      128  
      129  body[data-jct-theme] {
     ...
      132      font-size: var(--jct-font-size-base);
      133  }
      134  
      151 -body[data-jct-theme] a {                                      
      152 -    color: var(--jct-link);                                   
      153 -}                                                             
      135 +body[data-jct-theme] a { color: var(--jct-link); }            
      136 +body[data-jct-theme] a:hover { color: var(--jct-link-hover); }
      137  
      155 -body[data-jct-theme] a:hover {                                
      156 -    color: var(--jct-link-hover);                             
      157 -}                                                             
      158 -                                                              
      138  /* ===========================================================
           =
      160 -   顶部导航栏 — 应用主色                                      
      139 +   顶部 Header — 全宽，主色背景                               
      140 +   注意：绝对不给 #header 添加 margin-left，保证齿轮/头像可见 
      141     ===========================================================
           = */
      142  
      143  body[data-jct-theme] #header,
      144  body[data-jct-theme] .aui-header {
      145      background-color: var(--jct-topbar-bg) !important;
      146      border-bottom: none !important;
      147 +    /* 确保 header 高于侧边栏 */                              
      148 +    position: relative;                                       
      149 +    z-index: 9950 !important;                                 
      150  }
      151  
      152  body[data-jct-theme] #header a,
     ...
      160  }
      161  
      162  /* ===========================================================
           =
      180 -   侧边栏 Logo 区域样式                                       
      163 +   侧边栏：从 header 正下方开始，不覆盖 header                
      164     ===========================================================
           = */
      165  
      183 -#jct-side-nav .jct-nav-logo-icon {                            
      184 -    font-family: "SimSun", "宋体", serif;                     
      185 -    font-size: 20px;                                          
      186 -    color: #FFFFFF;                                           
      187 -    width: 28px;                                              
      188 -    height: 28px;                                             
      189 -    display: flex;                                            
      190 -    align-items: center;                                      
      191 -    justify-content: center;                                  
      192 -    flex-shrink: 0;                                           
      193 -    /* 使用"管"字作为 logo 图标底色方块 */                    
      194 -    background-color: rgba(255,255,255,0.15);                 
      195 -    border-radius: 4px;                                       
      196 -    font-weight: bold;                                        
      197 -    letter-spacing: 0;                                        
      198 -}                                                             
      199 -                                                              
      200 -/* ===========================================================
          -=                                                             
      201 -   左侧纵向导航                                               
      202 -   当 JS 在 #page-body 上添加 jct-sidenav-active 时激活       
      203 -   ===========================================================
          -= */                                                          
      204 -                                                              
      205 -/* --- 仅隐藏 primary nav（主菜单链接），绝对不碰 secondary na
          -v（齿轮+头像）---                                             
      206 -   Jira 8.x header DOM：                                      
      207 -     .aui-header-primary .aui-nav  → Projects / Issues / Board
          -s（移至左侧后隐藏）                                           
      208 -     .aui-header-secondary         → ⚙️ 齿轮、👤 头像（必须保留
          -）                                                            
      209 -*/                                                            
      210 -body[data-jct-theme].jct-sidenav-active #header .aui-header-pr
          -imary .aui-nav {                                              
      211 -    display: none !important;                                 
      212 -}                                                             
      213 -/* 双重保险：强制 secondary 始终可见 */                       
      214 -body[data-jct-theme].jct-sidenav-active #header .aui-header-se
          -condary {                                                     
      215 -    display: flex !important;                                 
      216 -    visibility: visible !important;                           
      217 -    opacity: 1 !important;                                    
      218 -}                                                             
      219 -body[data-jct-theme].jct-sidenav-active #header .aui-header-se
          -condary .aui-nav,                                             
      220 -body[data-jct-theme].jct-sidenav-active #header .aui-header-se
          -condary > ul {                                                
      221 -    display: flex !important;                                 
      222 -    visibility: visible !important;                           
      223 -}                                                             
      224 -                                                              
      225 -/* --- 左侧导航容器 --- */                                    
      226 -body[data-jct-theme].jct-sidenav-active #jct-side-nav {       
      227 -    display: flex !important;                                 
      228 -}                                                             
      229 -                                                              
      166  #jct-side-nav {
      167      display: none;
      168      position: fixed;
      233 -    top: 0;                                                   
      169 +    top: var(--jct-header-height, 56px);   /* header 下方 */  
      170      left: 0;
      171      width: var(--jct-nav-width, 220px);
      236 -    height: 100vh;                                            
      172 +    /* 撑满 header 以下空间 */                                
      173 +    height: calc(100vh - var(--jct-header-height, 56px));     
      174      background-color: var(--jct-nav-bg);
      175      border-right: 1px solid var(--jct-nav-border);
      176      flex-direction: column;
      240 -    z-index: 9900;                                            
      177 +    z-index: 9900;   /* 低于 header（9950），不遮挡齿轮/头像下
          +拉 */                                                         
      178      overflow-y: auto;
      179      overflow-x: hidden;
      243 -    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.18);                
      180 +    box-shadow: 2px 0 8px rgba(0,0,0,0.18);                   
      181      transition: width 0.2s ease;
      182  }
      183  
      247 -/* --- 折叠态 --- */                                          
      184 +body[data-jct-theme].jct-sidenav-active #jct-side-nav {       
      185 +    display: flex !important;                                 
      186 +}                                                             
      187 +                                                              
      188 +/* 折叠态 */                                                  
      189  body[data-jct-theme].jct-nav-collapsed #jct-side-nav {
      190      width: 56px;
      191  }
      192  
      252 -body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          -label,                                                        
      253 -body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          -group-title {                                                 
      193 +body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          +label {                                                       
      194      display: none;
      195  }
      196  
      257 -body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          -item a {                                                      
      258 -    justify-content: center;                                  
      259 -    padding: 10px 0;                                          
      260 -}                                                             
      197 +/* ===========================================================
          +=                                                             
      198 +   侧边栏内部布局                                             
      199 +   ===========================================================
          += */                                                          
      200  
      262 -/* --- LOGO 区域 --- */                                       
      263 -#jct-side-nav .jct-nav-logo {                                 
      201 +/* --- 顶部折叠按钮行 --- */                                  
      202 +#jct-side-nav .jct-nav-header {                               
      203      display: flex;
      204      align-items: center;
      266 -    padding: 16px 14px;                                       
      205 +    padding: 10px 12px;                                       
      206      border-bottom: 1px solid var(--jct-nav-border);
      268 -    min-height: 56px;                                         
      207 +    min-height: 48px;                                         
      208      flex-shrink: 0;
      209 +    gap: 8px;                                                 
      210  }
      211  
      272 -#jct-side-nav .jct-nav-logo img {                             
      273 -    width: 28px;                                              
      274 -    height: 28px;                                             
      212 +#jct-nav-toggle {                                             
      213 +    background: transparent;                                  
      214 +    border: none;                                             
      215 +    cursor: pointer;                                          
      216 +    color: var(--jct-nav-text);                               
      217 +    font-size: 18px;                                          
      218 +    padding: 4px;                                             
      219 +    border-radius: 4px;                                       
      220      flex-shrink: 0;
      221 +    line-height: 1;                                           
      222 +    transition: background 0.15s;                             
      223  }
      224 +#jct-nav-toggle:hover {                                       
      225 +    background: var(--jct-nav-hover-bg);                      
      226 +}                                                             
      227  
      278 -#jct-side-nav .jct-nav-logo .jct-nav-logo-text {              
      279 -    font-size: 16px;                                          
      228 +#jct-side-nav .jct-nav-title {                                
      229 +    font-size: 15px;                                          
      230      font-weight: bold;
      231      color: var(--jct-nav-active-text);
      282 -    margin-left: 10px;                                        
      232      white-space: nowrap;
      233      overflow: hidden;
      234  }
      235  
      287 -/* --- 折叠按钮 --- */                                        
      288 -#jct-nav-toggle {                                             
      289 -    position: absolute;                                       
      290 -    top: 14px;                                                
      291 -    right: -14px;                                             
      292 -    width: 28px;                                              
      293 -    height: 28px;                                             
      294 -    background: var(--jct-nav-bg);                            
      295 -    border: 1px solid var(--jct-nav-border);                  
      296 -    border-radius: 50%;                                       
      297 -    cursor: pointer;                                          
      236 +/* --- 新建按钮 --- */                                        
      237 +.jct-create-wrap {                                            
      238 +    padding: 10px 12px;                                       
      239 +    border-bottom: 1px solid var(--jct-nav-border);           
      240 +    flex-shrink: 0;                                           
      241 +}                                                             
      242 +                                                              
      243 +.jct-create-btn {                                             
      244 +    display: block;                                           
      245 +    text-align: center;                                       
      246 +    background: var(--jct-primary-light);                     
      247 +    color: #fff !important;                                   
      248 +    border-radius: 4px;                                       
      249 +    padding: 7px 0;                                           
      250 +    font-size: 13px;                                          
      251 +    font-weight: 600;                                         
      252 +    text-decoration: none !important;                         
      253 +    transition: background 0.15s;                             
      254 +    white-space: nowrap;                                      
      255 +    overflow: hidden;                                         
      256 +    text-overflow: ellipsis;                                  
      257 +}                                                             
      258 +                                                              
      259 +.jct-create-btn:hover {                                       
      260 +    background: var(--jct-primary-hover) !important;          
      261 +    color: #fff !important;                                   
      262 +}                                                             
      263 +                                                              
      264 +body[data-jct-theme].jct-nav-collapsed .jct-create-btn {      
      265 +    font-size: 0;   /* 折叠时隐藏文字 */                      
      266 +    padding: 7px;                                             
      267 +}                                                             
      268 +                                                              
      269 +body[data-jct-theme].jct-nav-collapsed .jct-create-btn::before
          + {                                                            
      270 +    content: "+";                                             
      271 +    font-size: 18px;                                          
      272 +}                                                             
      273 +                                                              
      274 +/* --- 导航列表 --- */                                        
      275 +#jct-side-nav .jct-nav-list {                                 
      276 +    list-style: none;                                         
      277 +    margin: 0;                                                
      278 +    padding: 6px 0;                                           
      279 +    flex: 1;                                                  
      280 +}                                                             
      281 +                                                              
      282 +/* --- 一级导航项 --- */                                      
      283 +#jct-side-nav .jct-nav-item {                                 
      284 +    position: relative;                                       
      285 +}                                                             
      286 +                                                              
      287 +/* 一级项的行布局：链接 + 三角按钮并排 */                     
      288 +#jct-side-nav .jct-nav-list > .jct-nav-item {                 
      289      display: flex;
      290 +    flex-wrap: wrap;                                          
      291 +    align-items: stretch;                                     
      292 +}                                                             
      293 +                                                              
      294 +#jct-side-nav .jct-nav-list > .jct-nav-item > .jct-nav-link { 
      295 +    flex: 1;                                                  
      296 +    min-width: 0;                                             
      297 +}                                                             
      298 +                                                              
      299 +#jct-side-nav .jct-nav-list > .jct-nav-item > .jct-expand-btn 
          +{                                                             
      300 +    flex-shrink: 0;                                           
      301 +    width: 32px;                                              
      302 +    display: flex;                                            
      303      align-items: center;
      304      justify-content: center;
      305 +    background: transparent;                                  
      306 +    border: none;                                             
      307      color: var(--jct-nav-text);
      302 -    font-size: 12px;                                          
      303 -    z-index: 9901;                                            
      304 -    transition: transform 0.2s;                               
      308 +    cursor: pointer;                                          
      309 +    font-size: 11px;                                          
      310 +    opacity: 0.6;                                             
      311 +    transition: opacity 0.15s, background 0.15s;              
      312 +    border-left: 1px solid rgba(255,255,255,0.06);            
      313  }
      314  
      307 -body[data-jct-theme].jct-nav-collapsed #jct-nav-toggle {      
      308 -    transform: rotate(180deg);                                
      315 +#jct-side-nav .jct-nav-list > .jct-nav-item > .jct-expand-btn:
          +hover {                                                       
      316 +    opacity: 1;                                               
      317 +    background: var(--jct-nav-hover-bg);                      
      318  }
      319  
      311 -/* --- 分组标题 --- */                                        
      312 -#jct-side-nav .jct-nav-group-title {                          
      313 -    font-size: 11px;                                          
      314 -    text-transform: uppercase;                                
      315 -    letter-spacing: 0.08em;                                   
      316 -    color: var(--jct-nav-text);                               
      317 -    opacity: 0.6;                                             
      318 -    padding: 16px 16px 4px;                                   
      319 -    white-space: nowrap;                                      
      320 -    overflow: hidden;                                         
      320 +/* 折叠时隐藏三角按钮 */                                      
      321 +body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-expa
          +nd-btn {                                                      
      322 +    display: none;                                            
      323  }
      324  
      323 -/* --- 导航项 --- */                                          
      324 -#jct-side-nav .jct-nav-item a {                               
      325 +/* 子菜单占据整行 */                                          
      326 +#jct-side-nav .jct-nav-list > .jct-nav-item > .jct-nav-sub {  
      327 +    width: 100%;                                              
      328 +}                                                             
      329 +                                                              
      330 +/* --- 导航链接 --- */                                        
      331 +#jct-side-nav .jct-nav-link {                                 
      332      display: flex;
      333      align-items: center;
      327 -    padding: 9px 16px;                                        
      334 +    padding: 9px 14px;                                        
      335      color: var(--jct-nav-text);
      329 -    text-decoration: none;                                    
      336 +    text-decoration: none !important;                         
      337      white-space: nowrap;
      338      overflow: hidden;
      339      border-left: 3px solid transparent;
     ...
      341      font-size: 13.5px;
      342  }
      343  
      337 -#jct-side-nav .jct-nav-item a:hover {                         
      344 +#jct-side-nav .jct-nav-link:hover,                            
      345 +#jct-side-nav .jct-nav-link:focus {                           
      346      background-color: var(--jct-nav-hover-bg);
      339 -    color: var(--jct-nav-active-text);                        
      347 +    color: var(--jct-nav-active-text) !important;             
      348      border-left-color: var(--jct-primary-light);
      349  }
      350  
      343 -#jct-side-nav .jct-nav-item.active > a {                      
      351 +#jct-side-nav .jct-nav-item.active > .jct-nav-link {          
      352      background-color: var(--jct-nav-active-bg);
      345 -    color: var(--jct-nav-active-text);                        
      353 +    color: var(--jct-nav-active-text) !important;             
      354      border-left-color: var(--jct-nav-active-text);
      355      font-weight: 600;
      356  }
      357  
      350 -#jct-side-nav .jct-nav-item .jct-nav-icon {                   
      358 +/* --- 图标 --- */                                            
      359 +#jct-side-nav .jct-nav-icon {                                 
      360      width: 18px;
      361      height: 18px;
      362      flex-shrink: 0;
     ...
      364      opacity: 0.85;
      365  }
      366  
      358 -#jct-side-nav .jct-nav-label {                                
      359 -    overflow: hidden;                                         
      360 -    text-overflow: ellipsis;                                  
      367 +body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          +link {                                                        
      368 +    justify-content: center;                                  
      369 +    padding: 10px 0;                                          
      370  }
      371  
      372 +body[data-jct-theme].jct-nav-collapsed #jct-side-nav .jct-nav-
          +icon {                                                        
      373 +    margin-right: 0;                                          
      374 +}                                                             
      375 +                                                              
      376  /* --- 二级菜单 --- */
      377  #jct-side-nav .jct-nav-sub {
      378      list-style: none;
     ...
      381      max-height: 0;
      382      overflow: hidden;
      383      transition: max-height 0.25s ease;
      384 +    background: rgba(0,0,0,0.12);                             
      385  }
      386  
      373 -#jct-side-nav .jct-nav-item.open > .jct-nav-sub {             
      374 -    max-height: 600px;                                        
      387 +#jct-side-nav .jct-nav-list > .jct-nav-item.open > .jct-nav-su
          +b {                                                           
      388 +    max-height: 800px;                                        
      389  }
      390  
      377 -#jct-side-nav .jct-nav-sub .jct-nav-item a {                  
      378 -    padding-left: 46px;                                       
      391 +#jct-side-nav .jct-nav-sub .jct-nav-link {                    
      392 +    padding-left: 44px;                                       
      393      font-size: 13px;
      394 +    border-left: none;                                        
      395  }
      396  
      382 -/* --- 主内容区偏移（全面覆盖 Jira 各页面布局容器）--- */     
      397 +#jct-side-nav .jct-nav-sub .jct-nav-link:hover {              
      398 +    border-left: none;                                        
      399 +    background-color: var(--jct-nav-hover-bg);                
      400 +}                                                             
      401 +                                                              
      402 +/* 加载中/空状态 */                                           
      403 +#jct-side-nav .jct-sub-loading,                               
      404 +#jct-side-nav .jct-sub-empty {                                
      405 +    padding: 8px 44px;                                        
      406 +    font-size: 12px;                                          
      407 +    color: var(--jct-nav-text);                               
      408 +    opacity: 0.5;                                             
      409 +    list-style: none;                                         
      410 +}                                                             
      411 +                                                              
      412 +/* 分割线 */                                                  
      413 +#jct-side-nav .jct-sub-divider {                              
      414 +    height: 1px;                                              
      415 +    background: var(--jct-nav-border);                        
      416 +    margin: 4px 0;                                            
      417 +    list-style: none;                                         
      418 +}                                                             
      419 +                                                              
      420 +/* --- 底部主题切换 --- */                                    
      421 +#jct-side-nav .jct-nav-footer {                               
      422 +    padding: 10px 12px;                                       
      423 +    border-top: 1px solid var(--jct-nav-border);              
      424 +    flex-shrink: 0;                                           
      425 +}                                                             
      426 +                                                              
      427 +#jct-side-nav .jct-theme-switcher {                           
      428 +    display: flex;                                            
      429 +    align-items: center;                                      
      430 +    gap: 6px;                                                 
      431 +    flex-wrap: wrap;                                          
      432 +}                                                             
      433 +                                                              
      434 +.jct-theme-btn {                                              
      435 +    background: transparent;                                  
      436 +    border: 2px solid transparent;                            
      437 +    border-radius: 50%;                                       
      438 +    cursor: pointer;                                          
      439 +    font-size: 22px;                                          
      440 +    line-height: 1;                                           
      441 +    padding: 2px;                                             
      442 +    transition: transform 0.15s, border-color 0.15s;          
      443 +}                                                             
      444 +                                                              
      445 +.jct-theme-btn:hover { transform: scale(1.2); }               
      446 +                                                              
      447 +.jct-theme-btn.active {                                       
      448 +    border-color: var(--jct-nav-active-text);                 
      449 +    border-radius: 50%;                                       
      450 +}                                                             
      451 +                                                              
      452 +.jct-theme-label {                                            
      453 +    font-size: 12px;                                          
      454 +    color: var(--jct-nav-text);                               
      455 +    opacity: 0.7;                                             
      456 +}                                                             
      457 +                                                              
      458 +/* ===========================================================
          +=                                                             
      459 +   内容区偏移（header 不动，只偏移 body 内容）                
      460 +   ===========================================================
          += */                                                          
      461 +                                                              
      462  body[data-jct-theme].jct-sidenav-active #page-body,
      463  body[data-jct-theme].jct-sidenav-active #main,
      464  body[data-jct-theme].jct-sidenav-active #content,
     ...
      476      margin-left: 56px !important;
      477  }
      478  
      400 -/* --- Issue 详情页固定元素偏移 ---                           
      401 -   #stalker       : 问题详情页顶部悬浮操作栏（position:fixed）
      402 -   #issue-header  : 部分版本的 issue 标题栏                   
      403 -   .issue-header-actions : 操作按钮栏                         
      404 -*/                                                            
      479 +/* --- Issue 详情页固定工具栏 (#stalker) --- */               
      480  body[data-jct-theme].jct-sidenav-active #stalker {
      481      left: var(--jct-nav-width, 220px) !important;
      482      transition: left 0.2s ease;
      483  }
      484 +                                                              
      485  body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #sta
           lker {
      486      left: 56px !important;
      487  }
      488  
      413 -/* --- 顶部 header 偏移 --- */                                
      414 -body[data-jct-theme].jct-sidenav-active #header,              
      415 -body[data-jct-theme].jct-sidenav-active .aui-page-header {    
      416 -    margin-left: var(--jct-nav-width, 220px) !important;      
      417 -    transition: margin-left 0.2s ease;                        
      418 -}                                                             
      419 -                                                              
      420 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #hea
          -der,                                                          
      421 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed .aui
          --page-header {                                                
      422 -    margin-left: 56px !important;                             
      423 -}                                                             
      424 -                                                              
      425 -/* --- 弹出层/对话框不受偏移影响（保持居中）--- */            
      489 +/* --- 弹出层/对话框不受偏移影响 --- */                       
      490  body[data-jct-theme].jct-sidenav-active .aui-dialog2,
      491  body[data-jct-theme].jct-sidenav-active .aui-blanket,
      492  body[data-jct-theme].jct-sidenav-active #aui-flag-container {
     ...
      497     Jira 核心组件色彩适配
      498     ===========================================================
           = */
      499  
      436 -/* --- 面包屑 --- */                                          
      500  body[data-jct-theme] #breadcrumbs-container,
      501  body[data-jct-theme] .aui-page-header-inner {
      502      background-color: var(--jct-surface);
      503      border-bottom: 1px solid var(--jct-border);
      504  }
      505  
      443 -/* --- 面板 / 卡片 --- */                                     
      506  body[data-jct-theme] .aui-panel,
      507  body[data-jct-theme] .module,
      508  body[data-jct-theme] .issue-container {
     ...
      511      border-radius: 4px;
      512  }
      513  
      452 -/* --- 主要按钮 --- */                                        
      514  body[data-jct-theme] .aui-button.aui-button-primary,
      515  body[data-jct-theme] .submit,
      516  body[data-jct-theme] input[type="submit"].button-primary {
     ...
      525      border-color: var(--jct-btn-primary-hover) !important;
      526  }
      527  
      467 -/* --- 标签页 --- */                                          
      528  body[data-jct-theme] .aui-tabs .tabs-menu .menu-item.active-ta
           b > a {
      529      border-bottom-color: var(--jct-primary) !important;
      530      color: var(--jct-primary) !important;
      531  }
      532  
      473 -/* --- 表格 --- */                                            
      533  body[data-jct-theme] .aui table thead th,
      534  body[data-jct-theme] table.aui thead th {
      535      background-color: var(--jct-primary-bg) !important;
     ...
      542      background-color: var(--jct-primary-bg) !important;
      543  }
      544  
      486 -/* --- 状态徽章（保留原色，避免误改） --- */                  
      487 -body[data-jct-theme] .aui-lozenge {                           
      488 -    /* 不覆盖，保持 Jira 原有状态色 */                        
      489 -}                                                             
      490 -                                                              
      491 -/* --- Dashboard 组件头 --- */                                
      545  body[data-jct-theme] .gadget .gadget-title {
      546      background-color: var(--jct-primary-bg) !important;
      547      border-bottom: 2px solid var(--jct-primary) !important;
      548      color: var(--jct-text-primary) !important;
      549  }
      550  
      498 -/* --- Scrum / Kanban 面板 --- */                             
      551  body[data-jct-theme] .ghx-board .ghx-column-header {
      552      background-color: var(--jct-primary-bg) !important;
      553      border-top: 3px solid var(--jct-primary) !important;
      554  }
      555  
      504 -/* --- 问题详情标题 --- */                                    
      556  body[data-jct-theme] #summary-val {
      557      color: var(--jct-text-primary);
      558  }
      559  
      509 -/* --- 侧边栏（问题详情右侧属性面板） --- */                  
      560  body[data-jct-theme] #viewissue-sidebar,
      561  body[data-jct-theme] .aui-sidebar {
      562      background-color: var(--jct-content-bg);
     ...
      564  }
      565  
      566  /* ===========================================================
           =
      517 -   系统管理页面 — 保守覆盖，仅修改主色                        
      567 +   系统管理页面（admin-page）— 保守覆盖，无侧边栏偏移         
      568     ===========================================================
           = */
      569  
      570  body[data-jct-theme].admin-page #header {
     ...
      573  
      574  /* ===========================================================
           =
      575     登录页视觉改造
      526 -   注意：绝不修改 form action、hidden input、CSRF token       
      527 -         仅纯视觉层 CSS                                       
      576     ===========================================================
           = */
      577  
      578  body[data-jct-theme].login-page {
      579      background: var(--jct-login-bg) !important;
      532 -    /* 传统宫廷图案底纹（SVG data URI 几何纹样）*/            
      580      background-image:
      581          radial-gradient(circle at 20% 30%, rgba(255,255,255,0.
           04) 0%, transparent 50%),
      582          radial-gradient(circle at 80% 70%, rgba(255,255,255,0.
           04) 0%, transparent 50%) !important;
      583  }
      584  
      538 -/* --- 登录面板 --- */                                        
      585  body[data-jct-theme].login-page #login-form-container,
      586  body[data-jct-theme].login-page #login-container,
      587  body[data-jct-theme].login-page .login-container {
     ...
      591      padding: 40px 48px !important;
      592      max-width: 420px !important;
      593      width: 100% !important;
      594 +    position: absolute !important;                            
      595 +    top: 50% !important;                                      
      596 +    left: 50% !important;                                     
      597 +    transform: translate(-50%, -50%) !important;              
      598  }
      599  
      550 -/* --- 登录标题 --- */                                        
      600  body[data-jct-theme].login-page #login-form-container h1,
      601  body[data-jct-theme].login-page .login-container h1,
      602  body[data-jct-theme].login-page #header-logo {
     ...
      604      text-align: center !important;
      605  }
      606  
      558 -/* --- 输入框 --- */                                          
      607  body[data-jct-theme].login-page input[type="text"],
      608  body[data-jct-theme].login-page input[type="password"],
      609  body[data-jct-theme].login-page input[type="email"] {
     ...
      619  body[data-jct-theme].login-page input[type="text"]:focus,
      620  body[data-jct-theme].login-page input[type="password"]:focus {
      621      border-color: var(--jct-login-accent) !important;
      574 -    outline: 2px solid rgba(192, 57, 43, 0.2) !important;     
      622 +    outline: 2px solid rgba(192,57,43,0.2) !important;        
      623  }
      624  
      577 -/* --- 登录按钮 --- */                                        
      625  body[data-jct-theme].login-page #login-form input[type="submit
           "],
      626  body[data-jct-theme].login-page .aui-button-primary,
      627  body[data-jct-theme].login-page input[name="login"] {
     ...
      641      background-color: var(--jct-primary-hover) !important;
      642  }
      643  
      597 -/* --- 错误提示（保留 Jira 原有样式，仅确保可见） --- */      
      644  body[data-jct-theme].login-page .aui-message.aui-message-error
           ,
      645  body[data-jct-theme].login-page .error,
      646  body[data-jct-theme].login-page .aui-message-error {
     ...
      652      margin-bottom: 16px !important;
      653  }
      654  
      609 -/* 居中登录面板 */                                            
      610 -body[data-jct-theme].login-page #login-form-container,        
      611 -body[data-jct-theme].login-page .login-container {            
      612 -    position: absolute !important;                            
      613 -    top: 50% !important;                                      
      614 -    left: 50% !important;                                     
      615 -    transform: translate(-50%, -50%) !important;              
      616 -}                                                             
      617 -                                                              
      655  /* ===========================================================
           =
      619 -   响应式：小屏幕折叠导航                                     
      656 +   响应式                                                     
      657     ===========================================================
           = */
      658  
      659  @media (max-width: 1024px) {
      660      body[data-jct-theme].jct-sidenav-active #jct-side-nav {
      661          width: 56px;
      662      }
      626 -                                                              
      627 -    body[data-jct-theme].jct-sidenav-active #jct-side-nav .jct
          --nav-label,                                                   
      628 -    body[data-jct-theme].jct-sidenav-active #jct-side-nav .jct
          --nav-group-title {                                            
      663 +    body[data-jct-theme].jct-sidenav-active #jct-side-nav .jct
          +-nav-label {                                                  
      664          display: none;
      665      }
      631 -                                                              
      666      body[data-jct-theme].jct-sidenav-active #page-body,
      667      body[data-jct-theme].jct-sidenav-active #main,
      668      body[data-jct-theme].jct-sidenav-active #content,
      669      body[data-jct-theme].jct-sidenav-active #main-content,
      636 -    body[data-jct-theme].jct-sidenav-active #page,            
      637 -    body[data-jct-theme].jct-sidenav-active #header {         
      670 +    body[data-jct-theme].jct-sidenav-active #page {           
      671          margin-left: 56px !important;
      672      }
      640 -                                                              
      673      body[data-jct-theme].jct-sidenav-active #stalker {
      674          left: 56px !important;
      675      }
      676  }
      677  
      678  /* ===========================================================
           =
      647 -   滚动条美化                                                 
      679 +   滚动条                                                     
      680     ===========================================================
           = */
      681  
      650 -body[data-jct-theme] ::-webkit-scrollbar {                    
      651 -    width: 6px;                                               
      652 -    height: 6px;                                              
      653 -}                                                             
      654 -                                                              
      655 -body[data-jct-theme] ::-webkit-scrollbar-track {              
      656 -    background: var(--jct-content-bg);                        
      657 -}                                                             
      658 -                                                              
      659 -body[data-jct-theme] ::-webkit-scrollbar-thumb {              
      660 -    background: var(--jct-border);                            
      661 -    border-radius: 3px;                                       
      662 -}                                                             
      663 -                                                              
      664 -body[data-jct-theme] ::-webkit-scrollbar-thumb:hover {        
      665 -    background: var(--jct-primary);                           
      666 -}                                                             
      682 +body[data-jct-theme] ::-webkit-scrollbar { width: 6px; height:
          + 6px; }                                                       
      683 +body[data-jct-theme] ::-webkit-scrollbar-track { background: v
          +ar(--jct-content-bg); }                                       
      684 +body[data-jct-theme] ::-webkit-scrollbar-thumb { background: v
          +ar(--jct-border); border-radius: 3px; }                       
      685 +body[data-jct-theme] ::-webkit-scrollbar-thumb:hover { backgro
          +und: var(--jct-primary); }                                    

● Now build and deploy:

● Bash(atlas-mvn package -DskipTests 2>&1 | tail -30)
  ⎿  WARNING: An illegal reflective access operation has occurred
     WARNING: Illegal reflective access by org.dom4j.io.SAXContentHandler (
     file:/data/wuzhengxing/.m2/repository/dom4j/dom4j/1.6.1/dom4j-1.6.1.ja
     … +27 lines (ctrl+o to expand)
  ⎿  (timeout 2m)

● Bash(bash .script/install_jira_plugin.sh 2>&1)
  ⎿    % Total    % Received % Xferd  Average Speed   Time    Time     Time
       Current
                                      Dload  Upload   Total   Spent    Left
     … +12 lines (ctrl+o to expand)

● Bash(sleep 3 && curl -s -u admin:admin 'http://localhost:8080/rest/plugins/1.0
      /tasks/53ef40cd-6ca5-4b85-a372-c23f01b0c1ae' | python3 -m json.tool
      2>/dev/null || curl…)
  ⎿  <html>

     <head>
     … +426 lines (ctrl+o to expand)
  ⎿  (timeout 15s)

● Bash(curl -s -u admin:admin 'http://localhost:8080/rest/plugins/1.0/com.jingao
      .jira.theme.jira-china-theme-key' | grep -o
      '"enabled":[^,}]*\|"status":[^,}]*' | head…)
  ⎿  (No output)

● Bash(curl -s -u admin:admin 'http://localhost:8080/rest/plugins/1.0/' |
      python3 -c "import sys,json; d=json.load(sys.stdin); plugins=[p for p in
      d.get('plugins',[])…)
  ⎿  (No output)

● Bash(curl -s -u admin:admin http://localhost:8080/rest/plugins/1.0/ 2>&1 |
      head -200 | grep -o '"key":"[^"]*jingao[^"]*"')
  ⎿  No matches found

● Bash(curl -si -u admin:admin http://localhost:8080/rest/plugins/1.0/ 2>&1 |
      head -5)
  ⎿  HTTP/1.1 403
     X-AREQUESTID: 1305x55778x1
     Referrer-Policy: strict-origin-when-cross-origin
     … +2 lines (ctrl+o to expand)

  Read 1 file (ctrl+o to expand)

● Bash(curl -si -u wuzhengxing:bAbY52109 http://localhost:8080/rest/plugins/1.0/
       2>&1 | head -5)
  ⎿  HTTP/1.1 200
     X-AREQUESTID: 1305x55779x1
     Referrer-Policy: strict-origin-when-cross-origin
     … +2 lines (ctrl+o to expand)

● Bash(curl -s -u wuzhengxing:bAbY52109 http://localhost:8080/rest/plugins/1.0/
      | python3 -c "import sys,json; d=json.load(sys.stdin); plugins=[p for p in
       d.get('plugi…)
  ⎿  [
       {
         "enabled": true,
     … +22 lines (ctrl+o to expand)
● 插件已安装（v2.0.0-SNAPSHOT，enabled=true）。部署脚本使用了旧版凭据。让我重新
  触发安装：

● Bash(bash .script/install_jira_plugin.sh
      target/jira-china-theme-2.0.0-SNAPSHOT.jar 2>&1)
  ⎿    % Total    % Received % Xferd  Average Speed   Time    Time     Time
       Current
                                      Dload  Upload   Total   Spent    Left
     … +12 lines (ctrl+o to expand)

● Bash(sleep 4 && curl -s -u wuzhengxing:bAbY52109 'http://localhost:8080/rest/p
      lugins/1.0/tasks/3ea08960-8122-4c98-bd85-71fbe9b97ccb' 2>&1 | python3 -c
      "import sys,js…)
  ⎿  None None
  ⎿  (timeout 15s)

● Bash(curl -s -u wuzhengxing:bAbY52109 'http://localhost:8080/rest/plugins/1.0/
      tasks/3ea08960-8122-4c98-bd85-71fbe9b97ccb' 2>&1 | python3 -m json.tool |
      head -20)
  ⎿  {
         "links": {
             "self": "/rest/plugins/1.0/tasks/3ea08960-8122-4c98-bd85-71fbe
     … +11 lines (ctrl+o to expand)

● 插件已成功更新部署（done: true）。

● v3.0 已部署完成。以下是本次修复的核心变更：

  ---
  v3.0 变更说明

  1. 齿轮/头像永久可见（根本修复）

  之前的问题：#header 被加了 margin-left: 220px，而 header 本身 z-index
  较低，secondary nav 的下拉菜单被侧边栏遮挡。

  修复方案：
  - 侧边栏从 top: 56px 开始（header 正下方），不再覆盖 header
  - #header 保持全宽，完全不加 margin-left
  - 侧边栏 z-index: 9900，header z-index: 9950，header 始终在上层

  2. 三角按钮 ▶ 按需加载子菜单

  - 每个导航项右侧增加独立 ▶ 按钮（与链接分离）
  - 首次点击时才调用 Jira REST API：
    - 项目 → /rest/api/2/project?recent=10（最近项目）
    - 问题 → /rest/api/2/filter/favourite（收藏的过滤器）
    - 看板 → /rest/agile/1.0/board
    - 仪表板 → /rest/api/2/dashboard
  - 有降级处理，API 失败时显示常用固定链接

  3. 管理页面不注入侧边栏

  - isAdminPage() 检测 body.admin-page，配置页面不会出现双重导航

✻ Brewed for 6m 45s

※ recap: 正在开发 Jira 行政办公主题插件，v3.0 刚部署完成，修复了齿轮/头像消失和二级菜单问题。请刷新浏览器验证效果，重点确认齿轮菜单可见、点击三角按钮能加载子菜单。 (disable recaps in /config)

❯ 二级菜单和齿轮菜单可见已修复，但是产生的新的问题，样式不对了。菜单和工作区之  
  间多了两列空白区域                                                            

● 这是因为 CSS 把 #page-body, #main, #content, #main-content, #page 全部加了
  margin-left，如果它们是嵌套关系，偏移会叠加累计。先看实际 Jira 页面的 DOM
  层级：

● Bash(curl -s -u wuzhengxing:bAbY52109
      'http://localhost:8080/secure/Dashboard.jspa' | python3 - <<'EOF'
      import sys, re…)
  ⎿  (No output)

● Bash(curl -s -u wuzhengxing:bAbY52109
      'http://localhost:8080/secure/Dashboard.jspa' | python3 - <<'EOF'
      import sys, re…)
  ⎿  (No output)

● Bash(curl -s -u wuzhengxing:bAbY52109
      'http://localhost:8080/secure/Dashboard.jspa' 2>/dev/null | grep -oP
      '<(div|main)[^>]+id="[^"]*"' | grep -iE 'page|body|content…)
  ⎿  <div id="page"
     <div class="aui-dropdown2 aui-style-default" id="home_link-content"
     <div class="aui-dropdown2 aui-style-default" id="browse_link-content"
     … +14 lines (ctrl+o to expand)

● 找到了。DOM 层级是 #page > #content > #main，全是嵌套关系。只需要给最外层
  #page 加 margin-left 就够了：

● Update(src/main/resources/css/jira-china-theme.css)
  ⎿  Added 12 lines, removed 8 lines
      459     内容区偏移（header 不动，只偏移 body 内容）
      460     ===========================================================
           = */
      461  
      462 -body[data-jct-theme].jct-sidenav-active #page-body,           
      463 -body[data-jct-theme].jct-sidenav-active #main,                
      464 -body[data-jct-theme].jct-sidenav-active #content,             
      465 -body[data-jct-theme].jct-sidenav-active #main-content,        
      462 +/* 只给最外层容器 #page 加偏移（#content/#main 是其子孙，不能 
          +重复偏移）                                                    
      463 +   若页面用 #page-body 作为最外层则覆盖之 */                  
      464  body[data-jct-theme].jct-sidenav-active #page {
      465      margin-left: var(--jct-nav-width, 220px) !important;
      466      transition: margin-left 0.2s ease;
      467  }
      468  
      471 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #pag
          -e-body,                                                       
      472 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #mai
          -n,                                                            
      473 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #con
          -tent,                                                         
      474 -body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #mai
          -n-content,                                                    
      469 +/* 兜底：无 #page 时用 #page-body；但不与 #page 同时生效 */   
      470 +body[data-jct-theme].jct-sidenav-active #page-body:not(#page >
          + *) {                                                         
      471 +    margin-left: var(--jct-nav-width, 220px) !important;      
      472 +    transition: margin-left 0.2s ease;                        
      473 +}                                                             
      474 +                                                              
      475  body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #pag
           e {
      476      margin-left: 56px !important;
      477  }
      478  
      479 +body[data-jct-theme].jct-sidenav-active.jct-nav-collapsed #pag
          +e-body:not(#page > *) {                                       
      480 +    margin-left: 56px !important;                             
      481 +}                                                             
      482 +                                                              
      483  /* --- Issue 详情页固定工具栏 (#stalker) --- */
      484  body[data-jct-theme].jct-sidenav-active #stalker {
      485      left: var(--jct-nav-width, 220px) !important;

● 同步修复响应式部分：

● Update(src/main/resources/css/jira-china-theme.css)
  ⎿  Added 3 lines, removed 4 lines
      667      body[data-jct-theme].jct-sidenav-active #jct-side-nav .jct
           -nav-label {
      668          display: none;
      669      }
      670 -    body[data-jct-theme].jct-sidenav-active #page-body,       
      671 -    body[data-jct-theme].jct-sidenav-active #main,            
      672 -    body[data-jct-theme].jct-sidenav-active #content,         
      673 -    body[data-jct-theme].jct-sidenav-active #main-content,    
      670      body[data-jct-theme].jct-sidenav-active #page {
      671          margin-left: 56px !important;
      672      }
      673 +    body[data-jct-theme].jct-sidenav-active #page-body:not(#pa
          +ge > *) {                                                     
      674 +        margin-left: 56px !important;                         
      675 +    }                                                         
      676      body[data-jct-theme].jct-sidenav-active #stalker {
      677          left: 56px !important;
      678      }

● Bash(atlas-mvn package -DskipTests -q 2>&1 | tail -5 && bash
      .script/install_jira_plugin.sh 2>&1 | grep -o
      '"done":[^,}]*\|installing\|INSTALL')
  ⎿  WARNING: An illegal reflective access operation has occurred
     WARNING: Illegal reflective access by org.dom4j.io.SAXContentHandler (
     file:/data/wuzhengxing/.m2/repository/dom4j/dom4j/1.6.1/dom4j-1.6.1.ja
     … +11 lines (ctrl+o to expand)
  ⎿  (timeout 1m)

● Bash(sleep 3 && curl -s -u wuzhengxing:bAbY52109 'http://localhost:8080/rest/p
      lugins/1.0/com.jingao.jira.theme.jira-china-theme-key' | python3 -c
      "import sys,json;d=…)
  ⎿  enabled: True version: 2.0.0-SNAPSHOT
  ⎿  (timeout 15s)

● 部署完成。根本原因是 #page > #content > #main 是嵌套关系，之前的 CSS
  对三层都加了 margin-left: 220px，导致偏移 3× 叠加出现三段空白。

  修复方案：只给最外层的 #page 加 margin-left，内层 #content、#main 不动。用
  :not(#page > *) 兜底处理极少数用 #page-body 而没有 #page 的页面（如旧版 Jira
  管理页）。

  请刷新页面验证效果。

✻ Worked for 1m 37s

※ recap: Building a China-style Jira theme plugin. Fixed the double margin-left that caused extra whitespace columns. Next: verify the layout looks correct in the browser and confirm sub-menus load properly. (disable recaps in /config)