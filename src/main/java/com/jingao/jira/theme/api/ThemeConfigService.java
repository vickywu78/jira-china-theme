package com.jingao.jira.theme.api;

/**
 * 主题配置服务 API 接口。
 * 提供主题名称、字体开关、左侧导航开关等配置的读写能力。
 */
public interface ThemeConfigService {

    /** 主题名称常量：故宫红 */
    String THEME_PALACE_RED = "palace-red";

    /** 主题名称常量：科技灰 */
    String THEME_TECH_GRAY = "tech-gray";

    /**
     * 获取当前激活的主题名称。
     * @return 主题名，默认 "palace-red"
     */
    String getActiveTheme();

    /**
     * 设置激活的主题名称。
     * @param themeName {@link #THEME_PALACE_RED} 或 {@link #THEME_TECH_GRAY}
     */
    void setActiveTheme(String themeName);

    /**
     * 是否启用全局宋体字体覆盖。
     * @return true 表示启用
     */
    boolean isSongFontEnabled();

    /**
     * 设置全局宋体字体覆盖开关。
     */
    void setSongFontEnabled(boolean enabled);

    /**
     * 是否启用左侧纵向导航。
     * @return true 表示启用
     */
    boolean isSideNavEnabled();

    /**
     * 设置左侧纵向导航开关。
     */
    void setSideNavEnabled(boolean enabled);

    /**
     * 是否启用登录页视觉改造。
     * @return true 表示启用
     */
    boolean isLoginThemeEnabled();

    /**
     * 设置登录页视觉改造开关。
     */
    void setLoginThemeEnabled(boolean enabled);
}
