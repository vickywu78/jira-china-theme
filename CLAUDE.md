# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Jira Server plugin** (Atlassian Plugin SDK v2, OSGi-based) that provides a China-localized theme for Jira 8.20.12. It packages as an `atlassian-plugin` JAR and is installed via UPM (Universal Plugin Manager).

## Common Commands

All Maven commands use the Atlassian SDK wrapper (`atlas-mvn` / `atlas-*`), not plain `mvn`.

```bash
# Start Jira locally with the plugin installed (default port 8080)
atlas-run

# Start with remote debugger on port 5005
atlas-debug

# Build the plugin JAR (skipping tests)
atlas-mvn package -DskipTests

# Run unit tests only
atlas-mvn test -pl . -Dgroups=unit

# Run all tests (unit + wired integration)
atlas-mvn verify

# Run a single test class
atlas-mvn test -Dtest=MyComponentUnitTest

# Install the built JAR into a running Jira instance
.script/install_jira_plugin.sh [path/to/jar]
# Defaults to: target/jira-china-theme-1.0.0-SNAPSHOT.jar
# Reads JIRA_URL, JIRA_USER, JIRA_PASS from .env

# Scaffold a new plugin from archetype (for reference)
.script/create_jira_plugin.sh [groupId] [artifactId] [version] [package]
```

## Architecture

### Plugin Structure

```
src/main/
  java/com/jingao/jira/theme/
    api/          # OSGi-exported public interfaces
    impl/         # Spring-managed implementation beans
    config/       # Spring Java Config (@Configuration classes, component-scanned)
  resources/
    atlassian-plugin.xml        # Plugin descriptor — declares all extension points
    META-INF/spring/
      plugin-context.xml        # Spring context: component-scans config package
    css/jira-china-theme.css    # Theme styles, served as web resource
    js/jira-china-theme.js      # Theme JS, served as web resource
    jira-china-theme.properties # i18n strings

src/test/java/
  ut/   # Unit tests (JUnit 4, no Jira container)
  it/   # Integration/wired tests (run inside OSGi container via atlas-run)
```

### Key Concepts

- **OSGi bundle**: The plugin runs inside Jira's Felix OSGi container. Only `com.jingao.jira.theme.api` is exported; `impl` and `config` are internal.
- **Spring wiring**: `plugin-context.xml` component-scans `config` package. `@Configuration` classes in `config/` wire the `impl` beans and export them as OSGi services.
- **Web resources**: CSS/JS are declared in `atlassian-plugin.xml` as `<web-resource>` and injected into Jira pages via the `<context>` element.
- **Quick reload**: `enableQuickReload=true` in pom.xml lets you update the plugin without restarting Jira during `atlas-run`.

### Deployment Flow

1. `atlas-mvn package` → produces `target/jira-china-theme-*.jar`
2. `.script/install_jira_plugin.sh` → fetches UPM token via REST, uploads JAR to running Jira

### Environment Config (`.env`)

```
JIRA_URL=http://localhost:8080
JIRA_USER=<admin user>
JIRA_PASS=<password>
SCRIPT_PATH=.script
```

Credentials in `.env` are for local development only — never commit real credentials.
