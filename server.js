const express = require('express');
const { exec } = require('child_process');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const policies = [
  { id: 1, customer: 'Alice Johnson', type: 'auto', premium: 450, status: 'active' },
  { id: 2, customer: 'Bob Martin', type: 'home', premium: 720, status: 'active' },
  { id: 3, customer: 'Carol Lee', type: 'life', premium: 300, status: 'pending' }
];

const adminSecrets = {
  apiKey: 'DEV-SECRET-123',
  dbPassword: 'P@ssw0rd!'
};

app.get('/', (req, res) => {
  res.type('html').send(`
    <h1>Vulnerable Insurance API</h1>
    <p>This app is intentionally insecure for local security testing.</p>
    <p>Use it only on localhost and do not expose it publicly.</p>
    <ul>
      <li><a href="/api/health">/api/health</a></li>
      <li><a href="/api/policies">/api/policies</a></li>
      <li><a href="/api/search?term=demo">/api/search?term=demo</a></li>
      <li><a href="/api/admin">/api/admin</a></li>
      <li><a href="/api/exec?cmd=whoami">/api/exec?cmd=whoami</a></li>
    </ul>
  `);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vulnerable lab API is running' });
});

app.get('/api/policies', (req, res) => {
  res.json(policies);
});

app.get('/api/policies/:id', (req, res) => {
  const policy = policies.find((p) => p.id === parseInt(req.params.id, 10));
  if (!policy) {
    return res.status(404).json({ error: 'Policy not found' });
  }
  res.json(policy);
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
  if (username === 'admin' && password === 'password') {
    return res.json({ token: 'admin-token', message: 'Login successful' });
  }
  res.status(401).json({ message: 'Invalid credentials' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Vulnerable API listening on port ${port}`);
});
