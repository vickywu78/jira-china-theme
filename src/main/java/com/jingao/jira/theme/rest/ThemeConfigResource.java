package com.jingao.jira.theme.rest;

import com.atlassian.sal.api.user.UserManager;
import com.atlassian.sal.api.user.UserProfile;
import com.jingao.jira.theme.api.ThemeConfigService;

import javax.servlet.http.HttpServletRequest;
import javax.ws.rs.*;
import javax.ws.rs.core.Context;
import javax.ws.rs.core.MediaType;
import javax.ws.rs.core.Response;
import java.util.HashMap;
import java.util.Map;

/**
 * 主题配置 REST API。
 *
 * GET  /rest/jira-china-theme/1.0/config        — 读取当前配置
 * POST /rest/jira-china-theme/1.0/config        — 保存配置（仅系统管理员）
 */
@Path("/config")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ThemeConfigResource {

    private final ThemeConfigService themeConfigService;
    private final UserManager userManager;

    public ThemeConfigResource(
            final ThemeConfigService themeConfigService,
            final UserManager userManager) {
        this.themeConfigService = themeConfigService;
        this.userManager = userManager;
    }

    /** 读取配置（所有已登录用户均可读，用于前端初始化） */
    @GET
    public Response getConfig(@Context final HttpServletRequest request) {
        final Map<String, Object> config = buildConfigMap();
        return Response.ok(config).build();
    }

    /** 保存配置（仅系统管理员） */
    @POST
    public Response saveConfig(
            final Map<String, Object> payload,
            @Context final HttpServletRequest request) {

        if (!isSystemAdmin(request)) {
            return Response.status(Response.Status.FORBIDDEN)
                    .entity(error("需要系统管理员权限")).build();
        }

        if (payload == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(error("请求体不能为空")).build();
        }

        applyPayload(payload);
        return Response.ok(buildConfigMap()).build();
    }

    // ------------------------------------------------------------------ helpers

    private Map<String, Object> buildConfigMap() {
        final Map<String, Object> map = new HashMap<>();
        map.put("activeTheme",       themeConfigService.getActiveTheme());
        map.put("songFontEnabled",   themeConfigService.isSongFontEnabled());
        map.put("sideNavEnabled",    themeConfigService.isSideNavEnabled());
        map.put("loginThemeEnabled", themeConfigService.isLoginThemeEnabled());
        return map;
    }

    private void applyPayload(final Map<String, Object> payload) {
        if (payload.containsKey("activeTheme")) {
            themeConfigService.setActiveTheme(String.valueOf(payload.get("activeTheme")));
        }
        if (payload.containsKey("songFontEnabled")) {
            themeConfigService.setSongFontEnabled(Boolean.parseBoolean(
                    String.valueOf(payload.get("songFontEnabled"))));
        }
        if (payload.containsKey("sideNavEnabled")) {
            themeConfigService.setSideNavEnabled(Boolean.parseBoolean(
                    String.valueOf(payload.get("sideNavEnabled"))));
        }
        if (payload.containsKey("loginThemeEnabled")) {
            themeConfigService.setLoginThemeEnabled(Boolean.parseBoolean(
                    String.valueOf(payload.get("loginThemeEnabled"))));
        }
    }

    private boolean isSystemAdmin(final HttpServletRequest request) {
        final UserProfile user = userManager.getRemoteUser(request);
        return user != null && userManager.isSystemAdmin(user.getUserKey());
    }

    private Map<String, String> error(final String message) {
        final Map<String, String> err = new HashMap<>();
        err.put("error", message);
        return err;
    }
}
