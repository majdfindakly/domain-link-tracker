# Security

Do not post credentials, visitor IPs, or private links in public issues. If the
repository has private vulnerability reporting enabled, use its Security tab.
Otherwise ask the maintainer for a private reporting channel before disclosing
details. No response-time or maintenance guarantee is provided.

Use separate databases and secrets for test and production deployments. Rotate
ADMIN_PASSWORD with `npx wrangler secret put ADMIN_PASSWORD` after any exposure.
Review dependency updates before deploying; Vinext is currently beta software.
