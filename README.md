# Northstar Insurance Vulnerable Lab

This repository contains an intentionally vulnerable insurance web application for education, authorized security testing, and demonstrations.

## Features
- Landing page and customer portal experience
- Dashboard, claims, profile, and admin pages
- Vulnerable policy and claims APIs
- SQL injection simulation for login and searching
- Command injection demo and exposed admin secrets

## Run locally

```bash
cd insurance-api-vulnerable
npm install
npm start
```

Then open:
- http://localhost:3000/
- http://localhost:3000/dashboard
- http://localhost:3000/claims
- http://localhost:3000/admin

## GitHub deployment

```bash
git init
git add .
git commit -m "Initial vulnerable insurance lab"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

## Host on Kali / physical server

Install Node.js and run the app as a service or with a screen/tmux session:

```bash
sudo apt update
sudo apt install -y nodejs npm
cd /path/to/app
npm install
npm start
```

## Host on Azure or AWS

Use a Linux VM, App Service, or EC2 with Node.js installed. For a simple deployment:
1. Upload the repository to the machine
2. Install Node.js
3. Run `npm install`
4. Start the app with `npm start`

## Important
- Use only on localhost or in isolated lab environments.
- Do not expose this app publicly without proper authorization.
