const express = require('express');
const router = express.Router();
const { autenticar, apenasAdministrador } = require('../middleware/auth');
const linhaController = require('../controllers/linhaController');

// Operador e administrador podem ver a lista (usada no dropdown de produto)
router.get('/', autenticar, linhaController.listar);

// Só administrador vê a lista completa (com inativas), pra poder gerenciar/excluir
router.get('/todas', autenticar, apenasAdministrador, linhaController.listarTodas);

// Só administrador cadastra/desativa linhas
router.post('/', autenticar, apenasAdministrador, linhaController.criar);
router.patch('/:id/desativar', autenticar, apenasAdministrador, linhaController.desativar);
router.delete('/:id', autenticar, apenasAdministrador, linhaController.excluir);

module.exports = router;
