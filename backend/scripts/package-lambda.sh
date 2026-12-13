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
if [ "${SKIP_BUILD:-0}" != "1" ]; then
  npm run build
fi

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
npm ci --omit=dev
npx prisma generate --schema prisma/schema.prisma

echo "==> Verifying native bcrypt module and compiled Lambda entrypoint"
node -e "const b = require('bcrypt'); const h = b.hashSync('probe', 10); if (!b.compareSync('probe', h)) throw new Error('bcrypt verification failed');"

# Keep only the AWS Lambda runtime Prisma query engine binary (rhel-openssl-3.0.x)
if [ -d "${BUILD_DIR}/node_modules/.prisma/client" ]; then
  find "${BUILD_DIR}/node_modules/.prisma/client" -maxdepth 1 -name 'libquery_engine-*' ! -name '*rhel-openssl-3.0.x*' -delete || true
  find "${BUILD_DIR}/node_modules/@prisma/engines" -maxdepth 2 -name '*debian*' -delete 2>/dev/null || true
fi

if ! compgen -G "${BUILD_DIR}/node_modules/.prisma/client/libquery_engine-rhel-openssl-3.0.x*" >/dev/null; then
  echo "ERROR: Missing Prisma rhel-openssl-3.0.x query engine required for AWS Lambda." >&2
  exit 1
fi

if ! find "${BUILD_DIR}/node_modules/bcrypt/lib/binding" -name 'bcrypt_lib.node' | grep -q .; then
  echo "ERROR: Missing Linux native bcrypt_lib.node binary." >&2
  exit 1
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
