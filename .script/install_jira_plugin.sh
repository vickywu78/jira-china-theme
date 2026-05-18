JIRA_URL="http://localhost:8080"
JIRA_USER="wuzhengxing"
JIRA_PASS="bAbY52109"
JAR_PATH="${1:-target/jira-china-theme-2.0.0-SNAPSHOT.jar}"

# 获取 UPM token
UPM_TOKEN=$(curl -s -u $JIRA_USER:$JIRA_PASS \
  -I "$JIRA_URL/rest/plugins/1.0/?os_authType=basic" \
  | grep -i upm-token | awk '{print $2}' | tr -d '\r')

# 上传
curl -u $JIRA_USER:$JIRA_PASS \
  -F "plugin=@$JAR_PATH" \
  "$JIRA_URL/rest/plugins/1.0/?token=$UPM_TOKEN"

