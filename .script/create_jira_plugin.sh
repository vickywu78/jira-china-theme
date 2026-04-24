#!/usr/bin/env bash
set -euo pipefail

GROUP_ID="${1:-com.jingao.jira.theme}"
ARTIFACT_ID="${2:-jira-china-theme}"
VERSION="${3:-1.0.0-SNAPSHOT}"
PACKAGE="${4:-$GROUP_ID}"

atlas-mvn archetype:generate \
  -DarchetypeGroupId=com.atlassian.maven.archetypes \
  -DarchetypeArtifactId=jira-plugin-archetype \
  -DgroupId="$GROUP_ID" \
  -DartifactId="$ARTIFACT_ID" \
  -Dversion="$VERSION" \
  -Dpackage="$PACKAGE" \
  -DinteractiveMode=false \
  -DarchetypeCatalog=internal

