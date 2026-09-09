#!/bin/bash
# ==============================================================================
# CiviNova AWS EC2 Atomic Deployment & Auto-Rollback Script
# ==============================================================================
set -e

DEPLOY_BASE="${1:-/var/www}"
APP_NAME="civinova"
RELEASE_TAR="${2:-/tmp/civinova_release.tar.gz}"
RELEASE_ID="${3:-$(date +%Y%m%d_%H%M%S)}"

RELEASES_DIR="${DEPLOY_BASE}/${APP_NAME}_releases"
SHARED_DIR="${DEPLOY_BASE}/${APP_NAME}_shared"
CURRENT_LINK="${DEPLOY_BASE}/${APP_NAME}"
NEW_RELEASE_DIR="${RELEASES_DIR}/release_${RELEASE_ID}"

echo "========================================================================"
echo "🚀 CIVINOVA AWS PRODUCTION DEPLOYMENT: release_${RELEASE_ID}"
echo "========================================================================"

# 1. Ensure required directory structure exists
mkdir -p "${RELEASES_DIR}"
mkdir -p "${SHARED_DIR}"
mkdir -p "${NEW_RELEASE_DIR}"

# 2. Extract uploaded release bundle
echo "📦 Extracting release bundle into ${NEW_RELEASE_DIR}..."
if [ -f "${RELEASE_TAR}" ]; then
  tar -xzf "${RELEASE_TAR}" -C "${NEW_RELEASE_DIR}"
  rm -f "${RELEASE_TAR}"
else
  echo "❌ Error: Release archive ${RELEASE_TAR} not found!"
  exit 1
fi

# 3. Preserve Production .env File
echo "🔐 Preserving production environment variables..."
if [ -f "${SHARED_DIR}/.env" ]; then
  echo "   Linking persistent .env from ${SHARED_DIR}/.env"
  cp -f "${SHARED_DIR}/.env" "${NEW_RELEASE_DIR}/.env"
elif [ -f "${CURRENT_LINK}/.env" ]; then
  echo "   Migrating initial .env from ${CURRENT_LINK}/.env to ${SHARED_DIR}/.env"
  cp -f "${CURRENT_LINK}/.env" "${SHARED_DIR}/.env"
  cp -f "${SHARED_DIR}/.env" "${NEW_RELEASE_DIR}/.env"
else
  echo "⚠️ Notice: No existing .env found in ${SHARED_DIR} or ${CURRENT_LINK}."
  echo "   Please ensure ${SHARED_DIR}/.env is created with production credentials."
fi

# 4. Install production dependencies for backend
echo "📦 Installing production dependencies in ${NEW_RELEASE_DIR}..."
cd "${NEW_RELEASE_DIR}"
npm ci --omit=dev --no-audit --no-fund || npm install --omit=dev --no-audit --no-fund

# 5. Record previous release for rollback if needed
PREVIOUS_RELEASE=""
if [ -L "${CURRENT_LINK}" ]; then
  PREVIOUS_RELEASE=$(readlink -f "${CURRENT_LINK}")
elif [ -d "${CURRENT_LINK}" ]; then
  # If it was a physical directory, archive it as a legacy release
  LEGACY_DIR="${RELEASES_DIR}/release_legacy_$(date +%Y%m%d_%H%M%S)"
  mv "${CURRENT_LINK}" "${LEGACY_DIR}"
  PREVIOUS_RELEASE="${LEGACY_DIR}"
fi
echo "📍 Previous working release: ${PREVIOUS_RELEASE:-None}"

# 6. Atomic Symlink Switch
echo "🔄 Switching active release symlink to ${NEW_RELEASE_DIR}..."
ln -sfn "${NEW_RELEASE_DIR}" "${CURRENT_LINK}_tmp"
mv -Tf "${CURRENT_LINK}_tmp" "${CURRENT_LINK}"

# 7. Restart PM2 Process
echo "⚙️ Restarting PM2 process 'civinova-backend'..."
if pm2 describe civinova-backend > /dev/null 2>&1; then
  # Update PM2 execution directory and restart
  pm2 restart civinova-backend --update-env || pm2 restart civinova-backend
else
  echo "   Starting new PM2 process 'civinova-backend'..."
  cd "${CURRENT_LINK}"
  pm2 start "npx tsx backend/server.ts" --name "civinova-backend"
fi

# Save PM2 state for automatic reboot persistence
pm2 save || true

# 8. Reload Nginx
echo "🌐 Reloading Nginx configuration..."
if command -v nginx > /dev/null 2>&1; then
  if sudo nginx -t 2>/dev/null; then
    sudo systemctl reload nginx || sudo service nginx reload || true
    echo "   Nginx successfully reloaded."
  else
    echo "⚠️ Nginx test failed, skipping reload to prevent downtime."
  fi
fi

# 9. Automated Post-Deployment Health Check
echo "🔍 Performing health check validation against backend API..."
HEALTH_URL="http://localhost:3001/api/health"
MAX_RETRIES=10
RETRY_DELAY=2
HEALTHY=false

for i in $(seq 1 $MAX_RETRIES); do
  echo "   Health check attempt ${i}/${MAX_RETRIES}..."
  HTTP_STATUS=$(curl -s -o /tmp/health_out.json -w "%{http_code}" "${HEALTH_URL}" || echo "000")
  if [ "$HTTP_STATUS" = "200" ]; then
    HEALTHY=true
    echo "   ✅ Health check PASSED! HTTP 200 received from ${HEALTH_URL}"
    cat /tmp/health_out.json || true
    echo ""
    break
  fi
  sleep $RETRY_DELAY
done

# 10. Automated Rollback on Failure
if [ "$HEALTHY" != "true" ]; then
  echo "❌ DEPLOYMENT FAILED: Health check did not return 200 OK after ${MAX_RETRIES} attempts!"
  if [ -n "${PREVIOUS_RELEASE}" ] && [ -d "${PREVIOUS_RELEASE}" ]; then
    echo "🚨 INITIATING AUTOMATIC ROLLBACK to ${PREVIOUS_RELEASE}..."
    ln -sfn "${PREVIOUS_RELEASE}" "${CURRENT_LINK}_tmp"
    mv -Tf "${CURRENT_LINK}_tmp" "${CURRENT_LINK}"
    cd "${CURRENT_LINK}"
    pm2 restart civinova-backend || true
    echo "⚠️ Rollback completed. Active release restored to ${PREVIOUS_RELEASE}."
  else
    echo "⚠️ No previous release available to rollback to."
  fi
  exit 1
fi

# 11. Cleanup Old Releases (Keep latest 5 releases)
echo "🧹 Housekeeping: Cleaning up old releases (keeping latest 5)..."
cd "${RELEASES_DIR}"
ls -dt release_* | tail -n +6 | xargs -r rm -rf -- || true

echo "========================================================================"
echo "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!"
echo "   Active Release: release_${RELEASE_ID}"
echo "   Live Directory: ${CURRENT_LINK}"
echo "========================================================================"
exit 0
