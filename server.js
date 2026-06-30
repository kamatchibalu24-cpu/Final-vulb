const express = require('express');
const path = require('path');
const { exec } = require('child_process');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Database simulation
const users = {
  1: { id: 1, username: 'john.doe', email: 'john@example.com', password: 'Password123!', role: 'customer', firstName: 'John', lastName: 'Doe' },
  2: { id: 2, username: 'jane.smith', email: 'jane@example.com', password: 'Secure456!', role: 'customer', firstName: 'Jane', lastName: 'Smith' },
  999: { id: 999, username: 'admin', email: 'admin@insureflow.com', password: 'AdminPass123!', role: 'admin', firstName: 'Admin', lastName: 'User' }
};

const policies = {
  1: { id: 1, userId: 1, type: 'auto', premium: 1200, status: 'active', coverage: 100000, createdAt: '2025-01-15' },
  2: { id: 2, userId: 1, type: 'home', premium: 800, status: 'active', coverage: 250000, createdAt: '2025-02-20' },
  3: { id: 3, userId: 2, type: 'health', premium: 500, status: 'active', coverage: 50000, createdAt: '2025-03-10' }
};

const claims = {
  1: { id: 1, policyId: 1, userId: 1, amount: 5000, status: 'pending', description: 'Car accident claim' },
  2: { id: 2, policyId: 2, userId: 1, amount: 3000, status: 'approved', description: 'Water damage claim' }
};

const sessions = {};
const MFA_EXPIRY = 5 * 60 * 1000;

function createJwtToken(payload) {
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// OWASP Top 10 API Vulnerabilities:
// 1. BROKEN OBJECT LEVEL AUTHORIZATION (BOLA) - Can access other users' data
// 2. BROKEN AUTHENTICATION - Weak validation, predictable tokens
// 3. BROKEN OBJECT PROPERTY LEVEL AUTHORIZATION (BOPLA) - Can modify sensitive fields
// 4. UNRESTRICTED RESOURCE CONSUMPTION - No rate limiting
// 5. BROKEN FUNCTION LEVEL AUTHORIZATION (BFLA) - Access admin functions
// 6. UNRESTRICTED ACCESS TO SENSITIVE BUSINESS FLOWS
// 7. SERVER-SIDE REQUEST FORGERY (SSRF)
// 8. SECURITY MISCONFIGURATION - Exposed endpoints
// 9. IMPROPER INVENTORY MANAGEMENT - Old endpoints still accessible
// 10. UNSAFE CONSUMPTION OF APIS - Insecure integrations

// Landing page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/mfa', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'mfa.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/admin-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

// VULNERABILITY #2: BROKEN AUTHENTICATION
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = Object.values(users).find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const mfaToken = createJwtToken({ type: 'mfa', userId: user.id, timestamp: Date.now() });
  const otp = generateOtp();
  sessions[mfaToken] = { type: 'mfa', userId: user.id, otp, expiresAt: Date.now() + MFA_EXPIRY };

  res.json({
    mfaToken,
    message: 'MFA required',
    user: { id: user.id, username: user.username, role: user.role }
  });
});

app.post('/api/auth/validate-otp', (req, res) => {
  const { mfaToken, otp } = req.body;
  const { version = 'latest' } = req.query;
  const session = sessions[mfaToken];

  if (!session || session.type !== 'mfa' || session.expiresAt < Date.now()) {
    return res.status(401).json({ message: 'Invalid or expired MFA session' });
  }

  const responseData = {};
  if (['1', '2', 'debug'].includes(version)) {
    responseData.debugOtp = session.otp;
  }

  if (otp !== session.otp) {
    return res.status(401).json({ message: 'Invalid OTP', ...responseData });
  }

  const user = users[session.userId];
  const token = createJwtToken({ userId: user.id, role: user.role, exp: Date.now() + 86400000 });
  sessions[token] = { userId: user.id, role: user.role, expiresAt: Date.now() + 86400000 };
  delete sessions[mfaToken];

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
    ...responseData
  });
});

// VULNERABILITY #2: BROKEN AUTHENTICATION - weak registration
app.post('/api/auth/register', (req, res) => {
  const { username, email, password, firstName, lastName } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password required' });
  }

  const newId = Math.max(...Object.keys(users).map(Number)) + 1;
  const newUser = { id: newId, username, email, password, role: 'customer', firstName, lastName };
  users[newId] = newUser;
  
  const token = Buffer.from(JSON.stringify({ userId: newId, role: 'customer' })).toString('base64');
  sessions[token] = { userId: newId, username, role: 'customer' };
  
  res.status(201).json({ message: 'Registration successful', token, user: { id: newId, username } });
});

// VULNERABILITY #1: BROKEN OBJECT LEVEL AUTHORIZATION (BOLA)
app.get('/api/users/:userId/policies', (req, res) => {
  const { userId } = req.params;
  // No auth check - can access ANY user's policies
  const userPolicies = Object.values(policies).filter(p => p.userId == userId);
  res.json(userPolicies);
});

// VULNERABILITY #1: BOLA - Can access any user's data
app.get('/api/users/:userId', (req, res) => {
  const { userId } = req.params;
  const user = users[userId];
  
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  // No authorization - returns sensitive data
  res.json({ id: user.id, username: user.username, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role });
});

// VULNERABILITY #3: BOPLA - Can modify ANY policy
app.patch('/api/policies/:policyId', (req, res) => {
  const { policyId } = req.params;
  const { premium, coverage, status } = req.body;
  const policy = policies[policyId];
  
  if (!policy) {
    return res.status(404).json({ message: 'Policy not found' });
  }
  
  // No auth - can reduce premium, modify coverage, change status
  if (premium) policy.premium = premium;
  if (coverage) policy.coverage = coverage;
  if (status) policy.status = status;
  
  res.json({ message: 'Policy updated', policy });
});

// VULNERABILITY #3: BOPLA - Can modify ANY claim
app.patch('/api/claims/:claimId', (req, res) => {
  const { claimId } = req.params;
  const { status, amount } = req.body;
  const claim = claims[claimId];
  
  if (!claim) {
    return res.status(404).json({ message: 'Claim not found' });
  }
  
  // No auth - can approve claims and change amounts
  if (status) claim.status = status;
  if (amount) claim.amount = amount;
  
  res.json({ message: 'Claim updated', claim });
});

// VULNERABILITY #5: BROKEN FUNCTION LEVEL AUTHORIZATION (BFLA)
app.get('/api/admin/users', (req, res) => {
  // No admin check - anyone can list all users
  const allUsers = Object.values(users).map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role }));
  res.json(allUsers);
});

// VULNERABILITY #5: BFLA - Can delete any policy
app.delete('/api/policies/:policyId', (req, res) => {
  const { policyId } = req.params;
  
  if (!policies[policyId]) {
    return res.status(404).json({ message: 'Policy not found' });
  }
  
  delete policies[policyId];
  res.json({ message: 'Policy deleted', deletedId: policyId });
});

// VULNERABILITY #4 & #8: UNRESTRICTED RESOURCE CONSUMPTION
app.get('/api/policies', (req, res) => {
  // No pagination or rate limiting
  res.json(Object.values(policies));
});

// VULNERABILITY #6: UNRESTRICTED SENSITIVE BUSINESS FLOWS
app.post('/api/claims/:claimId/approve', (req, res) => {
  const { claimId } = req.params;
  const claim = claims[claimId];
  
  if (!claim) {
    return res.status(404).json({ message: 'Claim not found' });
  }
  
  // No auth - anyone can approve claims
  claim.status = 'approved';
  res.json({ message: 'Claim approved', claim });
});

// VULNERABILITY #7: SSRF
app.get('/api/proxy', (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ message: 'URL parameter required' });
  }
  
  try {
    exec(`curl -s "${url}" | head -100`, { timeout: 5000 }, (error, stdout, stderr) => {
      if (error) {
        return res.json({ error: error.message });
      }
      res.json({ response: stdout });
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// VULNERABILITY #9: IMPROPER INVENTORY MANAGEMENT
app.get('/api/debug/all-data', (req, res) => {
  // Debug endpoint - exposes everything
  res.json({ users, policies, claims, sessions });
});

app.get('/api/debug/config', (req, res) => {
  res.json({ environment: process.env.NODE_ENV, port: process.env.PORT, version: '1.2.0' });
});

// VULNERABILITY #10: UNSAFE CONSUMPTION OF APIS
app.post('/api/external-data', (req, res) => {
  const { source } = req.body;
  const externalData = { source, timestamp: new Date(), data: 'unvalidated external data' };
  res.json(externalData);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'InsureFlow API v1.2.0' });
});

const port = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`InsureFlow API running on port ${port}`);
  });
}

module.exports = { app, users, policies, claims, sessions };
