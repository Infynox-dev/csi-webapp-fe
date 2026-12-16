#!/bin/sh
set -eu

config=/tmp/csi-access-server.conf
if [ -z "${CSI_ACCESS_STATUS_URL:-}" ] && [ -z "${CSI_ACCESS_PROBE_SECRET:-}" ]; then
    printf '%s\n' 'set $csi_assets_cache_header "public, max-age=31536000, immutable";' > "$config"
    exit 0
fi

if ! printf '%s' "${CSI_ACCESS_STATUS_URL:-}" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]+)?/internal/deployment-access$' ||
   ! printf '%s' "${CSI_ACCESS_PROBE_SECRET:-}" | grep -Eq '^[A-Za-z0-9_-]{32,}$'; then
    printf '%s\n' 'CSI access needs a private status URL and a URL-safe probe secret of at least 32 characters.' >&2
    exit 1
fi

envsubst '${CSI_ACCESS_STATUS_URL} ${CSI_ACCESS_PROBE_SECRET}' \
    < /etc/nginx/csi-access.conf.template > "$config"
