## Summary
- Describe the change and link the corresponding assessment/issue (`Closes #<issue>`).

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Security / RBAC hardening
- [ ] Infrastructure / CI-CD
- [ ] Documentation

## Engineering & Security Review Checklist (Assessment 10)
- [ ] Server-side validation and RBAC/tenant isolation enforced (not UI-only).
- [ ] No secrets, credentials, or stack traces exposed in code, logs, or responses.
- [ ] Database migrations are idempotent and backwards-compatible.
- [ ] Automated tests added/updated for success, invalid input, boundary, and failure paths.
- [ ] OpenAPI/README/architecture documentation updated if contracts changed.
