const http = require('http');

function request(path, method, body, extraHeaders) {
  return new Promise((resolve, reject) => {
    const headers = {
      'Content-Type': 'application/json',
      ...extraHeaders,
    };
    const req = http.request('http://localhost:3000' + path, {
      method,
      headers,
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data || '{}') });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  console.log('=== 1. LOGIN ===');
  const login = await request('/auth/login', 'POST', { email: 'super@yubokits.com', password: 'Admin123!' });
  console.log('Status:', login.status);
  if (login.status !== 200) {
    console.log('ERREUR:', login.body.message || JSON.stringify(login.body));
    return;
  }
  const token = login.body.token;
  console.log('Token:', token.substring(0, 30) + '...');
  console.log('User:', login.body.user.email, login.body.user.role);
  console.log('');

  console.log('=== 2. GET /admin ===');
  const admins = await request('/admin', 'GET', null, { Authorization: 'Bearer ' + token });
  console.log('Status:', admins.status);
  if (admins.status !== 200) {
    console.log('ERREUR:', admins.body.message || JSON.stringify(admins.body));
    return;
  }
  console.log('Nombre d\'admins:', admins.body.length);
  admins.body.forEach(a => console.log(' -', a.email, a.role, a.name || ''));
  console.log('');

  console.log('=== 3. GET /admin/:id ===');
  if (admins.body.length > 0) {
    const id = admins.body[0].id;
    const admin = await request('/admin/' + id, 'GET', null, { Authorization: 'Bearer ' + token });
    console.log('Status:', admin.status);
    if (admin.status !== 200) {
      console.log('ERREUR:', admin.body.message || JSON.stringify(admin.body));
      return;
    }
    console.log('Admin:', admin.body.email, admin.body.role, admin.body.name || '');
  }
  console.log('');
  console.log('=== TOUT OK ===');
}

main().catch(e => console.error('ERREUR CRITIQUE:', e.message));
