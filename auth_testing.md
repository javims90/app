# Auth Testing Playbook

## MongoDB
- Verify users collection has an `admin@example.com` user with bcrypt hash starting `$2b$`
- Indexes: users.email (unique), login_attempts.identifier, password_reset_tokens.expires_at (TTL)

## curl flow
```
curl -c /tmp/cookies.txt -X POST $BACKEND/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
curl -b /tmp/cookies.txt $BACKEND/api/auth/me
```

Expected: login returns user object, sets `access_token` + `refresh_token` httpOnly cookies. `/me` returns the same user.
