#!/usr/bin/env bash
set -euo pipefail

# Packages the compiled StagePass Express/Prisma backend for AWS Lambda (Node.js 20, Amazon Linux 2023).
# Run from repo root or backend/: bash backend/scripts/package-lambda.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BUILD_DIR="${BACKEND_DIR}/.lambda-build"
ZIP_PATH="${BACKEND_DIR}/lambda-package.zip"

echo "==> Building TypeScript backend in ${BACKEND_DIR}"
cd "${BACKEND_DIR}"
npm run build

if [ ! -f "${BACKEND_DIR}/dist/lambda.js" ]; then
  echo "ERROR: Expected compiled Lambda handler at dist/lambda.js" >&2
  exit 1
fi

echo "==> Preparing clean production staging directory"
rm -rf "${BUILD_DIR}" "${ZIP_PATH}"
mkdir -p "${BUILD_DIR}"

cp "${BACKEND_DIR}/package.json" "${BACKEND_DIR}/package-lock.json" "${BUILD_DIR}/"
cp -R "${BACKEND_DIR}/dist" "${BUILD_DIR}/dist"
cp -R "${BACKEND_DIR}/prisma" "${BUILD_DIR}/prisma"

echo "==> Installing production-only dependencies and generating RHEL Prisma Client"
cd "${BUILD_DIR}"
npm ci --omit=dev --ignore-scripts
npx prisma generate --schema prisma/schema.prisma

# Keep only the AWS Lambda runtime Prisma query engine binary (rhel-openssl-3.0.x)
if [ -d "${BUILD_DIR}/node_modules/.prisma/client" ]; then
  find "${BUILD_DIR}/node_modules/.prisma/client" -maxdepth 1 -name 'libquery_engine-*' ! -name '*rhel-openssl-3.0.x*' -delete || true
  find "${BUILD_DIR}/node_modules/@prisma/engines" -maxdepth 2 -name '*debian*' -delete 2>/dev/null || true
fi

# Strip source maps and TypeScript metadata unnecessary at runtime
find "${BUILD_DIR}/dist" -name '*.map' -delete || true

echo "==> Creating Lambda deployment archive at ${ZIP_PATH}"
zip -rq -9 "${ZIP_PATH}" dist node_modules prisma/schema.prisma package.json

ZIP_SIZE_BYTES=$(wc -c < "${ZIP_PATH}")
ZIP_SIZE_MB=$(awk "BEGIN {printf \"%.2f\", ${ZIP_SIZE_BYTES} / 1048576}")
echo "==> Packaged lambda-package.zip (${ZIP_SIZE_MB} MB / ${ZIP_SIZE_BYTES} bytes)"

# AWS Lambda direct zip upload hard limit is 50 MB (52428800 bytes)
if [ "${ZIP_SIZE_BYTES}" -gt 52428800 ]; then
  echo "ERROR: lambda-package.zip (${ZIP_SIZE_MB} MB) exceeds AWS Lambda 50 MB direct upload limit." >&2
  exit 1
fi

rm -rf "${BUILD_DIR}"
