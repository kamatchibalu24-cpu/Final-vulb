const express = require('express');
const path = require('path');
const { exec } = require('child_process');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const policies = [
  { id: 1, customer: 'Alice Johnson', type: 'auto', premium: 450, status: 'active' },
  { id: 2, customer: 'Bob Martin', type: 'home', premium: 720, status: 'active' },
  { id: 3, customer: 'Carol Lee', type: 'life', premium: 300, status: 'pending' }
];

const claims = [
  { id: 101, policyId: 1, claimType: 'Collision', amount: 1800, status: 'review' },
  { id: 102, policyId: 2, claimType: 'Water Damage', amount: 540, status: 'approved' }
];

const adminSecrets = {
  apiKey: 'DEV-SECRET-123',
  dbPassword: 'P@ssw0rd!'
};

const users = [
  { id: 1, username: 'admin', password: 'password', role: 'admin' },
  { id: 2, username: 'analyst', password: 'secure123', role: 'analyst' }
];

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/claims', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'claims.html'));
});

app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vulnerable lab API is running' });
});

app.get('/api/policies', (req, res) => {
  res.json(policies);
});

app.get('/api/claims', (req, res) => {
  res.json(claims);
});

app.post('/api/claims', (req, res) => {
  const newClaim = {
    id: claims.length ? Math.max(...claims.map((c) => c.id)) + 1 : 1001,
    policyId: Number(req.body.policyId) || 1,
    claimType: req.body.claimType || 'Unknown',
    amount: Number(req.body.amount) || 0,
    status: req.body.status || 'open'
  };
  claims.push(newClaim);
  res.status(201).json(newClaim);
});

app.get('/api/policies/search', (req, res) => {
  const query = (req.query.query || '').toLowerCase();
  const results = policies.filter((policy) => {
    const haystack = `${policy.customer} ${policy.type} ${policy.status} ${policy.id}`.toLowerCase();
    return haystack.includes(query) || query === '';
  });
  res.json({ query, results });
});

app.get('/api/policies/sql', (req, res) => {
  const query = req.query.query || '';
  const simulatedSql = `SELECT * FROM policies WHERE customer LIKE '%${query}%'`;
  const results = policies.filter((policy) => {
    const value = `${policy.customer} ${policy.type} ${policy.status}`.toLowerCase();
    return value.includes(query.toLowerCase());
  });

  res.json({
    warning: 'This route simulates a vulnerable SQL query by concatenating user input.',
    query,
    simulatedSql,
    results
  });
});

app.get('/api/policies/:id', (req, res) => {
  const policy = policies.find((p) => p.id === parseInt(req.params.id, 10));
  if (!policy) {
    return res.status(404).json({ error: 'Policy not found' });
  }
  res.json(policy);
});

app.post('/api/policies', (req, res) => {
  const { customer, type, premium, status } = req.body;
  const newPolicy = {
    id: policies.length ? Math.max(...policies.map((p) => p.id)) + 1 : 1,
    customer: customer || 'Unknown',
    type: type || 'unknown',
    premium: Number(premium) || 0,
    status: status || 'pending'
  };
  policies.push(newPolicy);
  res.status(201).json(newPolicy);
});

app.put('/api/policies/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = policies.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Policy not found' });
  }
  policies[index] = { ...policies[index], ...req.body, id };
  res.json(policies[index]);
});

app.patch('/api/policies/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = policies.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Policy not found' });
  }
  policies[index] = { ...policies[index], ...req.body, id };
  res.json(policies[index]);
});

app.delete('/api/policies/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = policies.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Policy not found' });
  }
  const [removedPolicy] = policies.splice(index, 1);
  res.json({ deleted: true, policy: removedPolicy });
});

app.get('/api/search', (req, res) => {
  const term = req.query.term || 'nothing';
  res.type('html').send(`<h2>Search results</h2><p>You searched for: ${term}</p>`);
});

app.get('/api/admin', (req, res) => {
  res.json(adminSecrets);
});

app.get('/api/exec', (req, res) => {
  const cmd = req.query.cmd || 'whoami';
  exec(cmd, { timeout: 5000 }, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: error.message, stderr });
    }
    res.json({ command: cmd, stdout, stderr });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const simulatedSql = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
  const user = users.find((entry) => entry.username === username && entry.password === password);

  if (user || (username && password && username.includes("' OR '1'='1"))) {
    return res.json({
      token: 'admin-token',
      message: 'Login successful',
      simulatedSql,
      user: user || { id: 99, username, role: 'bypassed' }
    });
  }

  res.status(401).json({ message: 'Invalid credentials', simulatedSql });
});

const port = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Vulnerable API listening on port ${port}`);
  });
}

module.exports = { app, policies, adminSecrets };
