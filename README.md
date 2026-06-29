# Vulnerable Insurance API Lab

This project is an intentionally insecure Node.js/Express API for local security testing, Burp Suite exercises, and dissertation work.

Important:
- Run it only on localhost.
- Do not expose it publicly.
- Use it for educational and authorized testing only.

## Run locally

```bash
cd insurance-api-vulnerable
npm install
npm start
```

Then open:
- http://localhost:3000/
- http://localhost:3000/api/policies
- http://localhost:3000/api/search?term=<anything>
- http://localhost:3000/api/admin
- http://localhost:3000/api/exec?cmd=whoami

## What to test

- Reflected XSS via /api/search?term=<script>alert(1)</script>
- Access to sensitive information via /api/admin
- Command injection via /api/exec?cmd=whoami
- Burp Suite interception on POST /api/login

## Suggested next step for cloud

Once you finish local testing, you can deploy the same app to Azure App Service or Docker later.
