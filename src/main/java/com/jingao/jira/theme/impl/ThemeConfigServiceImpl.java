package com.jingao.jira.theme.impl;

import com.atlassian.sal.api.pluginsettings.PluginSettings;
import com.atlassian.sal.api.pluginsettings.PluginSettingsFactory;
import com.jingao.jira.theme.api.ThemeConfigService;

/**
 * 使用 SAL PluginSettings 持久化主题配置。
 * 所有 key 均以插件 key 为命名空间，禁用插件时数据自然隔离。
 */
public class ThemeConfigServiceImpl implements ThemeConfigService {

    private static final String PLUGIN_KEY = "com.jingao.jira.theme.jira-china-theme";
    private static final String KEY_ACTIVE_THEME   = PLUGIN_KEY + ":activeTheme";
    private static final String KEY_SONG_FONT      = PLUGIN_KEY + ":songFontEnabled";
    private static final String KEY_SIDE_NAV       = PLUGIN_KEY + ":sideNavEnabled";
    private static final String KEY_LOGIN_THEME    = PLUGIN_KEY + ":loginThemeEnabled";

    private final PluginSettingsFactory pluginSettingsFactory;

    public ThemeConfigServiceImpl(final PluginSettingsFactory pluginSettingsFactory) {
        this.pluginSettingsFactory = pluginSettingsFactory;
    }

    // ------------------------------------------------------------------ theme

    @Override
    public String getActiveTheme() {
        final Object value = getSettings().get(KEY_ACTIVE_THEME);
        return (value instanceof String) ? (String) value : THEME_PALACE_RED;
    }

    @Override
    public void setActiveTheme(final String themeName) {
        if (THEME_PALACE_RED.equals(themeName) || THEME_TECH_GRAY.equals(themeName)) {
            getSettings().put(KEY_ACTIVE_THEME, themeName);
        }
    }

    // ------------------------------------------------------------------ font

    @Override
    public boolean isSongFontEnabled() {
        return getBooleanSetting(KEY_SONG_FONT, true);
    }

    @Override
    public void setSongFontEnabled(final boolean enabled) {
        getSettings().put(KEY_SONG_FONT, String.valueOf(enabled));
    }

    // ------------------------------------------------------------------ nav

    @Override
    public boolean isSideNavEnabled() {
        return getBooleanSetting(KEY_SIDE_NAV, true);
    }

    @Override
    public void setSideNavEnabled(final boolean enabled) {
        getSettings().put(KEY_SIDE_NAV, String.valueOf(enabled));
    }

    // ------------------------------------------------------------------ login

    @Override
    public boolean isLoginThemeEnabled() {
        return getBooleanSetting(KEY_LOGIN_THEME, true);
    }

    @Override
    public void setLoginThemeEnabled(final boolean enabled) {
        getSettings().put(KEY_LOGIN_THEME, String.valueOf(enabled));
    }

    // ------------------------------------------------------------------ util

    private PluginSettings getSettings() {
        return pluginSettingsFactory.createGlobalSettings();
    }

    private boolean getBooleanSetting(final String key, final boolean defaultValue) {
        final Object value = getSettings().get(key);
        if (value instanceof String) {
            return Boolean.parseBoolean((String) value);
        }
        return defaultValue;
    }
}
