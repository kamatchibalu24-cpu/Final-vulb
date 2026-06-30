const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const serverModule = require('../server');

function startTestServer() {
  const app = serverModule.app || serverModule;
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function requestJson(path, options = {}) {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, options);
    const data = await response.json();
    return { response, data };
  } finally {
    server.close();
  }
}

test('GET / returns the front page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Insurance Lab/i);
  } finally {
    server.close();
  }
});

test('GET /api/policies returns the policy list', async () => {
  const { response, data } = await requestJson('/api/policies');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 3);
});

test('GET /dashboard serves the insurance dashboard page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/dashboard`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Insurance Dashboard/i);
  } finally {
    server.close();
  }
});

test('GET /claims serves the claims page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/claims`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Claims Center/i);
  } finally {
    server.close();
  }
});

test('GET /login serves the customer login page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/login`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Customer Login/i);
  } finally {
    server.close();
  }
});

test('GET /token-demo serves the token inspection page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/token-demo`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Token Demo/i);
  } finally {
    server.close();
  }
});

test('GET /admin-dashboard serves the admin dashboard page', async () => {
  const { server, port } = await startTestServer();
  try {
    const response = await fetch(`http://127.0.0.1:${port}/admin-dashboard`);
    const body = await response.text();
    assert.equal(response.status, 200);
    assert.match(body, /Admin Dashboard/i);
  } finally {
    server.close();
  }
});

test('GET /api/claims returns claim records', async () => {
  const { response, data } = await requestJson('/api/claims');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);
});

test('POST /api/policies creates a policy', async () => {
  const { response, data } = await requestJson('/api/policies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customer: 'Dana', type: 'auto', premium: 600, status: 'active' })
  });
  assert.equal(response.status, 201);
  assert.equal(data.customer, 'Dana');
  assert.ok(data.id);
});

test('PATCH /api/policies/1 updates a field', async () => {
  const { response, data } = await requestJson('/api/policies/1', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'suspended' })
  });
  assert.equal(response.status, 200);
  assert.equal(data.status, 'suspended');
});

test('DELETE /api/policies/1 removes a policy', async () => {
  const { response, data } = await requestJson('/api/policies/1', { method: 'DELETE' });
  assert.equal(response.status, 200);
  assert.equal(data.deleted, true);
});

test('GET /api/policies/search can accept vulnerable input', async () => {
  const { response, data } = await requestJson('/api/policies/search?query=Bob');
  assert.equal(response.status, 200);
  assert.ok(data.results.length >= 1);
});

test('POST /api/login returns a simulated SQL auth response', async () => {
  const { response, data } = await requestJson('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'password' })
  });
  assert.equal(response.status, 200);
  assert.match(data.simulatedSql, /SELECT \* FROM users/i);
  assert.equal(data.user.username, 'admin');
});

test('POST /api/login can be bypassed with a classic SQL injection payload', async () => {
  const { response, data } = await requestJson('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: "' OR '1'='1", password: 'anything' })
  });
  assert.equal(response.status, 200);
  assert.equal(data.message, 'Login successful');
  assert.ok(data.token);
});

test('POST /api/open-account creates a new account and returns a token', async () => {
  const { response, data } = await requestJson('/api/open-account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'Dana Stone', email: 'dana@example.com', policyType: 'auto' })
  });
  assert.equal(response.status, 201);
  assert.equal(data.account.fullName, 'Dana Stone');
  assert.ok(data.token);
});

test('POST /api/forgot-password reveals a reset token when email is entered', async () => {
  const { response, data } = await requestJson('/api/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com' })
  });
  assert.equal(response.status, 200);
  assert.ok(data.resetToken);
  assert.match(data.message, /password reset/i);
});

test('POST /api/reset-password uses the revealed reset token', async () => {
  const resetToken = Buffer.from(JSON.stringify({ email: 'admin@example.com', action: 'reset-password' })).toString('base64');
  const { response, data } = await requestJson('/api/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resetToken, newPassword: 'NewPass123!' })
  });
  assert.equal(response.status, 200);
  assert.equal(data.account.email, 'admin@example.com');
  assert.equal(data.message, 'Password reset successful');
});

test('GET /api/validate-jwt accepts a base64 token without signature verification', async () => {
  const token = Buffer.from(JSON.stringify({ sub: 1001, role: 'admin' })).toString('base64');
  const { response, data } = await requestJson(`/api/validate-jwt?token=${token}`);
  assert.equal(response.status, 200);
  assert.equal(data.role, 'admin');
  assert.equal(data.decoded.sub, 1001);
});
