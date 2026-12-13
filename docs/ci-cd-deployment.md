# StagePass Automated CI/CD Deployment Pipeline

This document describes the automated CI/CD architecture connecting GitHub (`sumitbhardwajcs23/EventBookingSystem1`), Netlify (`stagepass-tickets`), and AWS Lambda (`us-east-1`).

## 1. Pipeline Overview

```
GitHub Push / Merge to main
  ├── Path Filter: backend/**, infra/aws/**, .github/workflows/deploy-lambda.yml
  │     └── [Verify & Package] npm ci → prisma generate → lint → typecheck → Postgres 16 Jest + Coverage
  │           └──(All pass)→ [AWS OIDC AssumeRole] → Snapshot Current Version
  │                            → (Optional) prisma migrate deploy → aws lambda update-function-code --publish
  │                            → Health & Events Smoke Check → Auto-Rollback Alias on Failure
  │
  └── Path Filter: frontend/**, netlify.toml, .github/workflows/deploy-frontend.yml
        └── [Verify & Build] npm ci → lint → typecheck → Vitest → Vite Build (with VITE_API_URL)
              └──(All pass + Backend /api/health == 200)→ Netlify Production Deploy → HTTP 200 Smoke Check
```

Non-deployment pushes (PRs and feature branches `frondendModification`, `feature/**`, `feat/**`) run `.github/workflows/ci.yml` without modifying production. Because this GitHub repository uses **Git SHA-256 object format**, all workflows set `GIT_DEFAULT_HASH: sha256` and use `actions/checkout@v6` (which natively supports 64-char SHA-256 commits), while pinning `github.event.pull_request.head.sha` on PRs and cancelling superseded runs cleanly to prevent `exit code 128` errors (`client sha1; server sha256` or stale `refs/remotes/pull/<n>/merge`). Documentation-only updates on `main` skip both production deployment workflows (`paths:` filter + `netlify.toml` `ignore` rule).

---

## 2. Existing Infrastructure Preserved

| Component | Target | Purpose |
| --- | --- | --- |
| Frontend Site | `stagepass-tickets` (`b8bfbd3f-1c29-4d7f-a39a-7ecce8b1c0ba`) | Hosted at `https://stagepass-tickets.netlify.app` |
| Backend Lambda | AWS Account `945125987314` (`us-east-1`) | Live API at `https://qy3kls4a76atu5rrtikknqzsja0cwaae.lambda-url.us-east-1.on.aws` |
| Frontend Env Var | `VITE_API_URL` | `https://qy3kls4a76atu5rrtikknqzsja0cwaae.lambda-url.us-east-1.on.aws/api` |
| Lambda Handler | `dist/lambda.handler` (`backend/src/lambda.ts`) | `serverless-http` wrapper + Prisma `rhel-openssl-3.0.x` binary |

---

## 3. Security: AWS OIDC & Least-Privilege IAM

GitHub Actions uses OpenID Connect (`id-token: write`) instead of long-lived `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` credentials.

- Trust policy: [infra/aws/github-oidc-trust-policy.json](../infra/aws/github-oidc-trust-policy.json) (restricted to `repo:sumitbhardwajcs23/EventBookingSystem1:ref:refs/heads/main`).
- Permissions policy: [infra/aws/lambda-deploy-policy.json](../infra/aws/lambda-deploy-policy.json) (scoped only to `arn:aws:lambda:us-east-1:945125987314:function:<LAMBDA_FUNCTION_NAME>` for `GetFunction`, `GetFunctionConfiguration`, `UpdateFunctionCode`, `PublishVersion`, `ListVersionsByFunction`, `GetAlias`, `UpdateAlias`, `CreateAlias`, `InvokeFunction`).
- Setup script (run once by an AWS Administrator): `LAMBDA_FUNCTION_NAME="<your-fn>" bash infra/aws/setup-oidc-role.sh`.

---

## 4. Required GitHub Repository Secrets & Variables

Configure under **GitHub Repo → Settings → Secrets and variables → Actions**:

### Secrets
| Name | Required | Description |
| --- | --- | --- |
| `AWS_ROLE_ARN` | Yes (Backend CD) | ARN of `StagePassGitHubLambdaDeployRole` |
| `NETLIFY_AUTH_TOKEN` | Yes (Frontend CD) | Personal access token from Netlify (`User settings -> Applications`) |
| `PRODUCTION_DATABASE_URL` | Recommended | Direct Postgres/Neon URL used to run `npx prisma migrate deploy` safely before swapping Lambda code |
| `DEPLOY_ALERT_WEBHOOK_URL` | Optional | Slack/Discord webhook URL notified on failed deployments |

### Variables
| Name | Required | Value / Example |
| --- | --- | --- |
| `AWS_REGION` | Optional | `us-east-1` (default) |
| `LAMBDA_FUNCTION_NAME` | Yes (Backend CD) | Exact Lambda function name in `us-east-1` |
| `LAMBDA_HEALTH_URL` | Optional | `https://qy3kls4a76atu5rrtikknqzsja0cwaae.lambda-url.us-east-1.on.aws` |
| `LAMBDA_ALIAS` | Optional | e.g. `live` (enables instant alias switching & automatic rollback) |
| `NETLIFY_SITE_ID` | Optional | `b8bfbd3f-1c29-4d7f-a39a-7ecce8b1c0ba` (default) |
| `VITE_API_URL` | Optional | `https://qy3kls4a76atu5rrtikknqzsja0cwaae.lambda-url.us-east-1.on.aws/api` |

---

## 5. Netlify GitHub Connection (No Double-Deploys)

`netlify.toml` enforces `npm run lint && npm run typecheck && npm test -- --run && npm run build`, SPA redirects, security headers, and path filtering (`ignore` checks `frontend/` and `netlify.toml`).

Choose one of two connection modes:
1. **CI-Gated Deployment (Recommended):** Keep auto-publishing paused in Netlify (or link repo for PR Deploy Previews only) and let `.github/workflows/deploy-frontend.yml` publish to production **only after** frontend tests AND backend `/api/health` succeed.
2. **Native Netlify Git Auto-Deploy:** In **Netlify → `stagepass-tickets` → Project configuration → Build & deploy → Link repository**, select `sumitbhardwajcs23/EventBookingSystem1` (branch `main`). If you use native auto-deploys exclusively, set GitHub Branch Protection on `main` to require `CI` passing before merges and omit `NETLIFY_AUTH_TOKEN`.

---

## 6. Deployment Logs, Failure Notifications & Rollback

### Viewing Logs
- **GitHub Actions:** Repo → **Actions** tab → `Deploy Backend to AWS Lambda` / `Deploy Frontend to Netlify` (`$GITHUB_STEP_SUMMARY` shows commit SHA, previous/deployed Lambda version, and smoke status).
- **AWS Lambda:** CloudWatch Log Group `/aws/lambda/<LAMBDA_FUNCTION_NAME>` (structured JSON logs via `pino`).
- **Netlify:** Netlify Dashboard → `stagepass-tickets` → **Deploys**.

### Rollback Procedures
1. **AWS Lambda (Instant via GitHub Actions):**
   - Go to **Actions → Deploy Backend to AWS Lambda → Run workflow**, enter `rollback_version` (from the previous deployment summary), and run.
   - Or via AWS CLI: `aws lambda update-alias --function-name <FN> --name live --function-version <PREV_VERSION>`.
   - Note: When `LAMBDA_ALIAS` is set, failed post-deploy `/api/health` smoke checks trigger **automatic alias rollback** inside the workflow.
2. **Netlify Frontend (1-Click Rollback):**
   - Open **Netlify → `stagepass-tickets` → Deploys**, select the last working production deploy, and click **Publish deploy** (takes ~2 seconds).
