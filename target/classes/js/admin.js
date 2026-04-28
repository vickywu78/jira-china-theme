/* admin.js — 配置管理页面脚本 */
;(function () {
    'use strict';

    // 主题单选按钮样式切换
    document.addEventListener('change', function (e) {
        if (e.target.name === 'activeTheme') {
            var labels = document.querySelectorAll('.aui-buttons label');
            labels.forEach(function (lb) {
                lb.classList.remove('aui-button-primary');
            });
            if (e.target.parentElement) {
                e.target.parentElement.classList.add('aui-button-primary');
            }
        }
    });
}());
