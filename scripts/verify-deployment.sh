#!/usr/bin/env bash
set -euo pipefail

NAMESPACE="${NAMESPACE:-sndms}"
APP_URL="${1:-http://127.0.0.1:3001}"

printf 'Verifier: %s@%s\n' "$(id -un)" "$(hostname -s)"

kubectl rollout status statefulset/sndms-mysql -n "$NAMESPACE" --timeout=180s
kubectl rollout status deployment/sndms-web -n "$NAMESPACE" --timeout=180s

ready=0
for attempt in $(seq 1 20); do
  status="$(curl -sS -o /dev/null -w '%{http_code}' "$APP_URL/login" || true)"
  if [ "$status" = "200" ]; then
    ready=1
    break
  fi
  sleep 2
done

if [ "$ready" -ne 1 ]; then
  echo "Login page did not return HTTP 200 at $APP_URL/login" >&2
  exit 1
fi

api_status="$(curl -sS -o /dev/null -w '%{http_code}' "$APP_URL/api/dashboard")"
if [ "$api_status" != "401" ]; then
  echo "Expected unauthenticated dashboard API to return 401; got $api_status" >&2
  exit 1
fi

kubectl get deployments,pods,services,endpoints -n "$NAMESPACE" -o wide
echo "Deployment smoke test passed."
