const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { findByEmail, addUser } = require('../store/userStore');

const SALT_ROUNDS = 10;

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function signToken(user) {
  return jwt.sign(publicUser(user), process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

/**
 * POST /auth/register
 * Cria um usuário com a senha armazenada como hash bcrypt.
 * A senha nunca é registrada em log nem devolvida na resposta.
 */
async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ message: 'Informe nome, e-mail e senha.' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res
      .status(400)
      .json({ message: 'A senha deve ter ao menos 6 caracteres.' });
  }
  if (findByEmail(email)) {
    return res.status(409).json({ message: 'E-mail já cadastrado.' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = {
    id: Date.now().toString(36),
    name,
    email,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  addUser(user);

  return res.status(201).json({
    message: 'Usuário cadastrado com sucesso!',
    user: publicUser(user),
  });
}

/**
 * POST /auth/login
 * Autentica com e-mail + senha comparando o hash bcrypt.
 * Não existe mais nenhuma credencial fixa embutida no código.
 */
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'Informe e-mail e senha.' });
  }

  const user = findByEmail(email);
  if (!user) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: 'Credenciais inválidas' });
  }

  return res.json({ token: signToken(user), user: publicUser(user) });
}

/**
 * GET /auth/me — rota protegida (middleware verifyToken).
 */
function getMe(req, res) {
  if (!req.user) {
    return res.status(401).json({ message: 'Usuário não autenticado' });
  }

  res.json({ user: publicUser(req.user) });
}

module.exports = { register, login, getMe };
