package com.jingao.jira.theme.servlet;

import com.atlassian.sal.api.ApplicationProperties;
import com.atlassian.sal.api.auth.LoginUriProvider;
import com.atlassian.sal.api.user.UserManager;
import com.atlassian.sal.api.user.UserProfile;
import com.atlassian.templaterenderer.TemplateRenderer;
import com.jingao.jira.theme.api.ThemeConfigService;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.util.HashMap;
import java.util.Map;

/**
 * 主题管理配置页 Servlet。
 * 路径：/plugins/servlet/jira-china-theme/admin
 * 仅系统管理员可访问。
 */
public class ThemeAdminServlet extends HttpServlet {

    private final ThemeConfigService themeConfigService;
    private final UserManager userManager;
    private final LoginUriProvider loginUriProvider;
    private final TemplateRenderer templateRenderer;
    private final ApplicationProperties applicationProperties;

    public ThemeAdminServlet(
            final ThemeConfigService themeConfigService,
            final UserManager userManager,
            final LoginUriProvider loginUriProvider,
            final TemplateRenderer templateRenderer,
            final ApplicationProperties applicationProperties) {
        this.themeConfigService = themeConfigService;
        this.userManager = userManager;
        this.loginUriProvider = loginUriProvider;
        this.templateRenderer = templateRenderer;
        this.applicationProperties = applicationProperties;
    }

    @Override
    protected void doGet(
            final HttpServletRequest request,
            final HttpServletResponse response) throws ServletException, IOException {

        if (!checkAdmin(request, response)) {
            return;
        }

        response.setContentType("text/html;charset=UTF-8");

        final Map<String, Object> context = buildContext(request);
        templateRenderer.render("templates/admin.vm", context, response.getWriter());
    }

    @Override
    protected void doPost(
            final HttpServletRequest request,
            final HttpServletResponse response) throws ServletException, IOException {

        if (!checkAdmin(request, response)) {
            return;
        }

        final String activeTheme = request.getParameter("activeTheme");
        if (activeTheme != null) {
            themeConfigService.setActiveTheme(activeTheme);
        }

        themeConfigService.setSongFontEnabled(
                "true".equals(request.getParameter("songFontEnabled")));
        themeConfigService.setSideNavEnabled(
                "true".equals(request.getParameter("sideNavEnabled")));
        themeConfigService.setLoginThemeEnabled(
                "true".equals(request.getParameter("loginThemeEnabled")));

        response.sendRedirect(request.getRequestURI() + "?saved=true");
    }

    // ------------------------------------------------------------------ helpers

    private Map<String, Object> buildContext(final HttpServletRequest request) {
        final Map<String, Object> ctx = new HashMap<>();
        ctx.put("activeTheme",       themeConfigService.getActiveTheme());
        ctx.put("songFontEnabled",   themeConfigService.isSongFontEnabled());
        ctx.put("sideNavEnabled",    themeConfigService.isSideNavEnabled());
        ctx.put("loginThemeEnabled", themeConfigService.isLoginThemeEnabled());
        ctx.put("THEME_PALACE_RED",  ThemeConfigService.THEME_PALACE_RED);
        ctx.put("THEME_TECH_GRAY",   ThemeConfigService.THEME_TECH_GRAY);
        ctx.put("saved",             "true".equals(request.getParameter("saved")));
        ctx.put("baseUrl",           applicationProperties.getBaseUrl());
        // contextPath 供模板中链接拼接使用
        final String baseUrl = applicationProperties.getBaseUrl();
        final String contextPath = baseUrl != null && baseUrl.contains("/")
                ? ""   // Jira 通常部署在根路径
                : request.getContextPath();
        ctx.put("contextPath", request.getContextPath() != null ? request.getContextPath() : "");
        return ctx;
    }

    private boolean checkAdmin(
            final HttpServletRequest request,
            final HttpServletResponse response) throws IOException {

        final UserProfile user = userManager.getRemoteUser(request);
        if (user == null) {
            response.sendRedirect(loginUriProvider.getLoginUri(getUri(request)).toASCIIString());
            return false;
        }
        if (!userManager.isSystemAdmin(user.getUserKey())) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN,
                    "需要系统管理员权限才能访问此页面");
            return false;
        }
        return true;
    }

    private URI getUri(final HttpServletRequest request) {
        final StringBuffer sb = request.getRequestURL();
        if (request.getQueryString() != null) {
            sb.append('?').append(request.getQueryString());
        }
        return URI.create(sb.toString());
    }
}
