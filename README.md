# Gestão Pessoal — Back-end

API REST em Node.js + Express para o Sistema de Gestão Pessoal. Autenticação com JWT e senhas armazenadas com hash bcrypt. Sem banco de dados: os usuários são persistidos em um arquivo JSON local (`data/users.json`, ignorado pelo Git).

> ⚠️ **Projeto em desenvolvimento.** Hoje a API cobre apenas autenticação. As rotas de Finanças, Metas e Tarefas ainda não existem — o front-end deve tratar essas seções como indisponíveis até serem implementadas aqui.

## Como rodar

```bash
npm install
cp .env.example .env   # e preencha o JWT_SECRET
npm start              # API em http://localhost:5000
```

### Variáveis de ambiente (`.env`)

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `JWT_SECRET` | sim | Segredo usado para assinar os tokens JWT. O servidor **não sobe sem ele**. Gere um valor aleatório e longo, por exemplo: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Nunca commite o `.env` nem compartilhe este valor. |
| `PORT` | não | Porta do servidor (padrão `5000`). |
| `USERS_FILE` | não | Caminho do arquivo de usuários (padrão `data/users.json`). Usado pelos testes. |

### Testes

```bash
npm test   # teste de fumaça: sobe o servidor e exercita register/login/me
```

## Contrato da API

Base URL: `http://localhost:5000` (em produção, a URL do deploy). No front-end, configure a base URL por variável de ambiente, por exemplo `VITE_API_URL=http://localhost:5000`.

Todas as respostas são JSON. Erros seguem o formato `{ "message": "..." }`.

### `GET /health`

Verifica se a API está no ar.

- **Resposta `200`:**
  ```json
  { "status": "ok" }
  ```

### `POST /auth/register`

Cria um usuário. A senha é armazenada apenas como hash bcrypt — nunca é salva em texto puro nem devolvida na resposta.

- **Request:**
  ```json
  { "name": "Luis Henrique", "email": "luis@email.com", "password": "senha123" }
  ```
  Senha com ao menos 6 caracteres.
- **Resposta `201`:**
  ```json
  {
    "message": "Usuário cadastrado com sucesso!",
    "user": { "id": "m1abc...", "name": "Luis Henrique", "email": "luis@email.com" }
  }
  ```
- **Erros:** `400` (campos ausentes ou senha curta), `409` (e-mail já cadastrado).

### `POST /auth/login`

Autentica com e-mail e senha e devolve um token JWT (válido por 1 hora).

- **Request:**
  ```json
  { "email": "luis@email.com", "password": "senha123" }
  ```
- **Resposta `200`:**
  ```json
  {
    "token": "<jwt>",
    "user": { "id": "m1abc...", "name": "Luis Henrique", "email": "luis@email.com" }
  }
  ```
- **Erros:** `400` (campos ausentes), `401` (credenciais inválidas).

### `GET /auth/me`

Retorna o usuário autenticado. **Requer autenticação.**

- **Header:** `Authorization: Bearer <token>`
- **Resposta `200`:**
  ```json
  { "user": { "id": "m1abc...", "name": "Luis Henrique", "email": "luis@email.com" } }
  ```
- **Erros:** `401` (token ausente), `403` (token inválido ou expirado).

## Estrutura

```
index.js                    # servidor Express, monta o router /auth
routes/auth.js              # rotas POST /register, POST /login, GET /me
controllers/authController.js  # register/login/me (bcrypt + JWT)
middleware/verifyToken.js   # valida o JWT do header Authorization
store/userStore.js          # persistência dos usuários em data/users.json
scripts/smoke-test.js       # teste de fumaça (npm test)
```

## Segurança

- Não há nenhuma credencial fixa embutida no código.
- Senhas nunca são registradas em log nem retornadas nas respostas.
- O `JWT_SECRET` vem do ambiente; sem ele o servidor se recusa a subir.
- O arquivo `data/users.json` (com os hashes) é ignorado pelo Git.
