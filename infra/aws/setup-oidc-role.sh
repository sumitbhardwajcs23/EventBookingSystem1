#!/usr/bin/env bash
set -euo pipefail

# One-time setup script for an AWS Administrator to configure GitHub Actions OIDC
# and a least-privilege IAM Role for automated StagePass Lambda deployments.
# Usage:
#   LAMBDA_FUNCTION_NAME="your-lambda-name" bash infra/aws/setup-oidc-role.sh

AWS_ACCOUNT_ID="945125987314"
AWS_REGION="${AWS_REGION:-us-east-1}"
ROLE_NAME="${ROLE_NAME:-StagePassGitHubLambdaDeployRole}"
POLICY_NAME="${POLICY_NAME:-StagePassLambdaDeployPolicy}"
LAMBDA_FUNCTION_NAME="${LAMBDA_FUNCTION_NAME:?Set LAMBDA_FUNCTION_NAME before running this script}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OIDC_ARN="arn:aws:iam::${AWS_ACCOUNT_ID}:oidc-provider/token.actions.githubusercontent.com"

echo "==> Ensuring GitHub Actions OIDC Identity Provider exists"
if aws iam get-open-id-connect-provider --open-id-connect-provider-arn "${OIDC_ARN}" >/dev/null 2>&1; then
  echo "OIDC provider already exists: ${OIDC_ARN}"
else
  aws iam create-open-id-connect-provider \
    --url "https://token.actions.githubusercontent.com" \
    --client-id-list "sts.amazonaws.com" \
    --thumbprint-list "6938fd4d98bab03faadb97b34396831e3780aea1" "1c58a3a8518e8759bf075b76b750d4f2df264fcd"
fi

echo "==> Creating or updating IAM role: ${ROLE_NAME}"
if aws iam get-role --role-name "${ROLE_NAME}" >/dev/null 2>&1; then
  aws iam update-assume-role-policy \
    --role-name "${ROLE_NAME}" \
    --policy-document "file://${SCRIPT_DIR}/github-oidc-trust-policy.json"
else
  aws iam create-role \
    --role-name "${ROLE_NAME}" \
    --assume-role-policy-document "file://${SCRIPT_DIR}/github-oidc-trust-policy.json" \
    --description "Least-privilege GitHub Actions OIDC role for StagePass Lambda CD on main"
fi

RENDERED_POLICY="$(mktemp)"
sed "s/\${LAMBDA_FUNCTION_NAME}/${LAMBDA_FUNCTION_NAME}/g" "${SCRIPT_DIR}/lambda-deploy-policy.json" > "${RENDERED_POLICY}"

echo "==> Attaching inline least-privilege policy scoped to ${LAMBDA_FUNCTION_NAME}"
aws iam put-role-policy \
  --role-name "${ROLE_NAME}" \
  --policy-name "${POLICY_NAME}" \
  --policy-document "file://${RENDERED_POLICY}"

rm -f "${RENDERED_POLICY}"

ROLE_ARN=$(aws iam get-role --role-name "${ROLE_NAME}" --query 'Role.Arn' --output text)
echo ""
echo "==> DONE! Add the following to GitHub Repository Settings -> Secrets and variables -> Actions:"
echo "  Secret   AWS_ROLE_ARN         = ${ROLE_ARN}"
echo "  Variable AWS_REGION           = ${AWS_REGION}"
echo "  Variable LAMBDA_FUNCTION_NAME = ${LAMBDA_FUNCTION_NAME}"
