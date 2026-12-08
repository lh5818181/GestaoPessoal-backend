const express = require('express');
const cors = require('cors');
require('dotenv').config(); // Lê o .env

// O JWT_SECRET é obrigatório: sem ele o servidor não sobe.
// Nunca use um valor padrão embutido no código.
if (!process.env.JWT_SECRET) {
  console.error(
    'Erro: JWT_SECRET não definido. Crie um arquivo .env com JWT_SECRET (veja o .env.example).'
  );
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', require('./routes/auth'));

/**
 * Inicializa o servidor
 */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
