const http = require('http');

function apiCall(path, method, body, headers) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, 'http://localhost:3000');
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: url.pathname + url.search,
      method,
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch { resolve(data); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function main() {
  // 1. Login pour obtenir un token
  console.log('=== 1. LOGIN ===');
  const login = await apiCall('/auth/login', 'POST', { email: 'super@yubokits.com', password: 'Admin123!' });
  console.log('Login OK:', login.user?.email, '/', login.user?.role);
  const token = login.token;

  // 2. GET /admin sans token (doit échouer)
  console.log('\n=== 2. Sans token (doit être 401) ===');
  try {
    await apiCall('/admin', 'GET');
    console.log('ERREUR: devrait être 401');
  } catch (err) {
    console.log('OK - 401:', err.message);
  }

  // 3. GET /admin avec token
  console.log('\n=== 3. GET /admin (avec token) ===');
  const admins = await apiCall('/admin', 'GET', null, { Authorization: `Bearer ${token}` });
  console.log('Admins:', admins.length, '->', admins.map((a) => a.email));

  // 4. POST /admin/add (créer un admin)
  console.log('\n=== 4. POST /admin/add ===');
  const newAdmin = await apiCall('/admin/add', 'POST', { email: 'test-admin@yubokits.com', password: 'Test123!', name: 'Test Admin', role: 'ADMIN' }, { Authorization: `Bearer ${token}` });
  console.log('Créé:', newAdmin.email, '/', newAdmin.role);

  // 5. GET /admin (vérifier que le nouvel admin est là)
  console.log('\n=== 5. GET /admin (après ajout) ===');
  const admins2 = await apiCall('/admin', 'GET', null, { Authorization: `Bearer ${token}` });
  console.log('Admins:', admins2.length);

  // 6. GET /robotics-projects (public, sans token)
  console.log('\n=== 6. GET /robotics-projects (public) ===');
  const projects = await apiCall('/robotics-projects', 'GET');
  console.log('Projets:', projects.length);

  // 7. POST /robotics-projects (admin)
  console.log('\n=== 7. POST /robotics-projects (create) ===');
  const newProject = await apiCall('/robotics-projects', 'POST', {
    title: 'Speedster Racing Kit',
    level: 'Beginner',
    duration: '3-5 hours',
    description: 'High-speed line follower and racing robot',
    imageUrl: 'https://images.unsplash.com/photo-1535378950297-663492f987f8?w=800',
    learningObjectives: ['Control theory', 'High precision movement'],
    requiredComponents: ['Racing motors', 'IR sensor array'],
    skills: ['PID Control', 'Agile Build'],
    codeUrl: 'https://github.com/example/speedster',
    instructionsUrl: 'https://example.com/instructions',
    status: 'published',
  }, { Authorization: `Bearer ${token}` });
  console.log('Créé:', newProject.title, '/', newProject.status);

  // 8. GET /robotics-projects?status=published (public)
  console.log('\n=== 8. GET /robotics-projects?status=published (public) ===');
  const published = await apiCall('/robotics-projects?status=published', 'GET');
  console.log('Published:', published.length, '->', published.map((p) => p.title));

  // 9. PATCH /robotics-projects/:id/status → draft
  console.log('\n=== 9. PATCH /robotics-projects/:id/status → draft ===');
  await apiCall(`/robotics-projects/${newProject.id}/status`, 'PATCH', { status: 'draft' }, { Authorization: `Bearer ${token}` });
  const afterDraft = await apiCall('/robotics-projects?status=published', 'GET');
  console.log('Published après draft:', afterDraft.length, '(devrait être', projects.length, ')');

  // 10. PATCH /robotics-projects/:id/status → published
  console.log('\n=== 10. PATCH /robotics-projects/:id/status → published ===');
  await apiCall(`/robotics-projects/${newProject.id}/status`, 'PATCH', { status: 'published' }, { Authorization: `Bearer ${token}` });
  const afterPublish = await apiCall('/robotics-projects?status=published', 'GET');
  console.log('Published après publish:', afterPublish.length, '->', afterPublish.map((p) => p.title));

  // 11. DELETE /robotics-projects/:id
  console.log('\n=== 11. DELETE /robotics-projects/:id ===');
  await apiCall(`/robotics-projects/${newProject.id}`, 'DELETE', null, { Authorization: `Bearer ${token}` });
  const afterDelete = await apiCall('/robotics-projects?status=published', 'GET');
  console.log('Published après delete:', afterDelete.length, '(devrait être', projects.length, ')');

  console.log('\n=== TEST COMPLET ✅ ===');
}

main().catch((err) => {
  console.error('ERREUR:', err.message || err);
  process.exit(1);
});
