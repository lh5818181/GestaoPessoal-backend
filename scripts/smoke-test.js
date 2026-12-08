/**
 * Teste de fumaça da API (sem dependências externas).
 * Sobe o servidor num processo filho com um JWT_SECRET e um arquivo
 * de usuários temporários, exercita register/login/me e encerra.
 * Uso: npm test
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 5199;
const BASE = `http://localhost:${PORT}`;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gestao-pessoal-test-'));
const usersFile = path.join(tmpDir, 'users.json');

const server = spawn('node', ['index.js'], {
  cwd: path.join(__dirname, '..'),
  env: {
    ...process.env,
    PORT: String(PORT),
    JWT_SECRET: 'segredo-somente-para-testes',
    USERS_FILE: usersFile,
  },
  stdio: 'ignore',
});

let failures = 0;

function check(name, condition, detail) {
  if (condition) {
    console.log(`  ok - ${name}`);
  } else {
    failures += 1;
    console.error(`  FALHOU - ${name}${detail ? `: ${detail}` : ''}`);
  }
}

async function request(method, pathName, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${pathName}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function waitForServer(tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return true;
    } catch {
      // ainda subindo
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function main() {
  const up = await waitForServer();
  check('servidor sobe e responde /health', up);
  if (!up) return;

  // Registro
  const reg = await request('POST', '/auth/register', {
    name: 'Teste',
    email: 'teste@email.com',
    password: 'senha123',
  });
  check('POST /auth/register retorna 201', reg.status === 201, `status ${reg.status}`);
  check(
    'registro não devolve senha nem hash',
    reg.data && !('password' in reg.data) && !('passwordHash' in reg.data) &&
      !(reg.data.user && ('password' in reg.data.user || 'passwordHash' in reg.data.user)),
    JSON.stringify(reg.data)
  );

  // Registro duplicado
  const dup = await request('POST', '/auth/register', {
    name: 'Teste',
    email: 'teste@email.com',
    password: 'senha123',
  });
  check('e-mail duplicado retorna 409', dup.status === 409, `status ${dup.status}`);

  // Login com senha errada
  const bad = await request('POST', '/auth/login', {
    email: 'teste@email.com',
    password: 'errada',
  });
  check('login com senha errada retorna 401', bad.status === 401, `status ${bad.status}`);

  // Login correto
  const login = await request('POST', '/auth/login', {
    email: 'teste@email.com',
    password: 'senha123',
  });
  check('POST /auth/login retorna 200 com token', login.status === 200 && !!login.data?.token, `status ${login.status}`);
  const token = login.data?.token;

  // /auth/me sem token
  const noAuth = await request('GET', '/auth/me');
  check('GET /auth/me sem token retorna 401', noAuth.status === 401, `status ${noAuth.status}`);

  // /auth/me com token
  const me = await request('GET', '/auth/me', null, token);
  check(
    'GET /auth/me com token retorna o usuário',
    me.status === 200 && me.data?.user?.email === 'teste@email.com',
    `status ${me.status} body ${JSON.stringify(me.data)}`
  );

  // Persistência: o hash está no arquivo e não é a senha em texto puro
  const stored = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
  check(
    'usuário persistido com hash bcrypt (não texto puro)',
    stored.length === 1 &&
      typeof stored[0].passwordHash === 'string' &&
      stored[0].passwordHash.startsWith('$2') &&
      !JSON.stringify(stored).includes('senha123'),
    JSON.stringify(stored)
  );
}

main()
  .catch((err) => {
    failures += 1;
    console.error('Erro inesperado:', err);
  })
  .finally(() => {
    server.kill();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (failures > 0) {
      console.error(`\n${failures} verificação(ões) falhou(ram).`);
      process.exit(1);
    }
    console.log('\nSmoke test OK.');
  });
