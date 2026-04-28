package ut.com.jingao.jira.theme;

import com.atlassian.sal.api.pluginsettings.PluginSettings;
import com.atlassian.sal.api.pluginsettings.PluginSettingsFactory;
import com.jingao.jira.theme.api.ThemeConfigService;
import com.jingao.jira.theme.impl.ThemeConfigServiceImpl;
import org.junit.Before;
import org.junit.Test;

import java.util.HashMap;
import java.util.Map;

import static org.junit.Assert.*;
import static org.mockito.Mockito.*;

/**
 * ThemeConfigServiceImpl 单元测试
 */
public class ThemeConfigServiceImplTest {

    private PluginSettingsFactory mockFactory;
    private PluginSettings mockSettings;
    private ThemeConfigService service;

    /** 内存 PluginSettings 存储 */
    private final Map<String, Object> store = new HashMap<>();

    @Before
    public void setUp() {
        mockFactory  = mock(PluginSettingsFactory.class);
        mockSettings = mock(PluginSettings.class);

        when(mockFactory.createGlobalSettings()).thenReturn(mockSettings);

        // get/put 委托到 store
        when(mockSettings.get(anyString())).thenAnswer(inv -> store.get(inv.getArgument(0)));
        when(mockSettings.put(anyString(), any())).thenAnswer(inv -> {
            store.put(inv.getArgument(0), inv.getArgument(1));
            return null;
        });

        service = new ThemeConfigServiceImpl(mockFactory);
    }

    @Test
    public void testDefaultThemeIsPalaceRed() {
        assertEquals(ThemeConfigService.THEME_PALACE_RED, service.getActiveTheme());
    }

    @Test
    public void testSetActiveThemePalaceRed() {
        service.setActiveTheme(ThemeConfigService.THEME_PALACE_RED);
        assertEquals(ThemeConfigService.THEME_PALACE_RED, service.getActiveTheme());
    }

    @Test
    public void testSetActiveThemeTechGray() {
        service.setActiveTheme(ThemeConfigService.THEME_TECH_GRAY);
        assertEquals(ThemeConfigService.THEME_TECH_GRAY, service.getActiveTheme());
    }

    @Test
    public void testInvalidThemeIsIgnored() {
        service.setActiveTheme("invalid-theme");
        // 仍是默认值（store 中未写入）
        assertEquals(ThemeConfigService.THEME_PALACE_RED, service.getActiveTheme());
    }

    @Test
    public void testDefaultSongFontIsEnabled() {
        assertTrue(service.isSongFontEnabled());
    }

    @Test
    public void testSetSongFontDisabled() {
        service.setSongFontEnabled(false);
        assertFalse(service.isSongFontEnabled());
    }

    @Test
    public void testSetSongFontEnabled() {
        service.setSongFontEnabled(false);
        service.setSongFontEnabled(true);
        assertTrue(service.isSongFontEnabled());
    }

    @Test
    public void testDefaultSideNavIsEnabled() {
        assertTrue(service.isSideNavEnabled());
    }

    @Test
    public void testSetSideNavDisabled() {
        service.setSideNavEnabled(false);
        assertFalse(service.isSideNavEnabled());
    }

    @Test
    public void testDefaultLoginThemeIsEnabled() {
        assertTrue(service.isLoginThemeEnabled());
    }

    @Test
    public void testSetLoginThemeDisabled() {
        service.setLoginThemeEnabled(false);
        assertFalse(service.isLoginThemeEnabled());
    }

    @Test
    public void testSettingsArePersisted() {
        service.setActiveTheme(ThemeConfigService.THEME_TECH_GRAY);
        service.setSongFontEnabled(false);
        service.setSideNavEnabled(false);

        // 新实例读取（同一 store）
        ThemeConfigService service2 = new ThemeConfigServiceImpl(mockFactory);
        assertEquals(ThemeConfigService.THEME_TECH_GRAY, service2.getActiveTheme());
        assertFalse(service2.isSongFontEnabled());
        assertFalse(service2.isSideNavEnabled());
    }
}
