package com.jingao.jira.theme.config;

import com.atlassian.plugins.osgi.javaconfig.configs.beans.ModuleFactoryBean;
import com.atlassian.plugins.osgi.javaconfig.configs.beans.PluginAccessorBean;
import com.atlassian.sal.api.ApplicationProperties;
import com.atlassian.sal.api.auth.LoginUriProvider;
import com.atlassian.sal.api.pluginsettings.PluginSettingsFactory;
import com.atlassian.sal.api.user.UserManager;
import com.atlassian.templaterenderer.TemplateRenderer;
import com.jingao.jira.theme.api.MyPluginComponent;
import com.jingao.jira.theme.api.ThemeConfigService;
import com.jingao.jira.theme.impl.MyPluginComponentImpl;
import com.jingao.jira.theme.impl.ThemeConfigServiceImpl;
import com.jingao.jira.theme.rest.ThemeConfigResource;
import com.jingao.jira.theme.servlet.ThemeAdminServlet;
import org.osgi.framework.ServiceRegistration;
import org.springframework.beans.factory.FactoryBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

import static com.atlassian.plugins.osgi.javaconfig.OsgiServices.exportOsgiService;
import static com.atlassian.plugins.osgi.javaconfig.OsgiServices.importOsgiService;

@Configuration
@Import({
        ModuleFactoryBean.class,
        PluginAccessorBean.class
})
public class MyPluginJavaConfig {

    // ------------------------------------------------------------------ OSGi imports

    @Bean
    public ApplicationProperties applicationProperties() {
        return importOsgiService(ApplicationProperties.class);
    }

    @Bean
    public PluginSettingsFactory pluginSettingsFactory() {
        return importOsgiService(PluginSettingsFactory.class);
    }

    @Bean
    public UserManager userManager() {
        return importOsgiService(UserManager.class);
    }

    @Bean
    public LoginUriProvider loginUriProvider() {
        return importOsgiService(LoginUriProvider.class);
    }

    @Bean
    public TemplateRenderer templateRenderer() {
        return importOsgiService(TemplateRenderer.class);
    }

    // ------------------------------------------------------------------ services

    @Bean
    public ThemeConfigService themeConfigService(final PluginSettingsFactory pluginSettingsFactory) {
        return new ThemeConfigServiceImpl(pluginSettingsFactory);
    }

    @Bean
    public MyPluginComponent myPluginComponent(final ApplicationProperties applicationProperties) {
        return new MyPluginComponentImpl(applicationProperties);
    }

    // ------------------------------------------------------------------ REST

    @Bean
    public ThemeConfigResource themeConfigResource(
            final ThemeConfigService themeConfigService,
            final UserManager userManager) {
        return new ThemeConfigResource(themeConfigService, userManager);
    }

    // ------------------------------------------------------------------ Servlet

    @Bean
    public ThemeAdminServlet themeAdminServlet(
            final ThemeConfigService themeConfigService,
            final UserManager userManager,
            final LoginUriProvider loginUriProvider,
            final TemplateRenderer templateRenderer,
            final ApplicationProperties applicationProperties) {
        return new ThemeAdminServlet(themeConfigService, userManager,
                loginUriProvider, templateRenderer, applicationProperties);
    }

    // ------------------------------------------------------------------ OSGi exports

    @Bean
    public FactoryBean<ServiceRegistration> registerMyDelegatingService(
            final MyPluginComponent myPluginComponent) {
        return exportOsgiService(myPluginComponent, null, MyPluginComponent.class);
    }

    @Bean
    public FactoryBean<ServiceRegistration> registerThemeConfigService(
            final ThemeConfigService themeConfigService) {
        return exportOsgiService(themeConfigService, null, ThemeConfigService.class);
    }
}
