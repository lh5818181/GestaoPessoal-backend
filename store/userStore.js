const fs = require('fs');
const path = require('path');

// Persistência mínima em arquivo JSON (sem banco de dados).
// O arquivo é criado na primeira escrita. Por padrão fica em
// data/users.json; o caminho pode ser sobrescrito pela variável
// USERS_FILE (usado pelos testes automatizados).
const USERS_FILE =
  process.env.USERS_FILE || path.join(__dirname, '..', 'data', 'users.json');

function loadUsers() {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function findByEmail(email) {
  return loadUsers().find(
    (user) => user.email.toLowerCase() === email.toLowerCase()
  );
}

function addUser(user) {
  const users = loadUsers();
  users.push(user);
  saveUsers(users);
  return user;
}

module.exports = { findByEmail, addUser };
