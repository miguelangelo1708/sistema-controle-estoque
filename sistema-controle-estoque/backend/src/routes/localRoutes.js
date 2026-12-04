const express = require('express');
const router = express.Router();
const { autenticar, apenasAdministrador } = require('../middleware/auth');
const localController = require('../controllers/localController');

// Operador e administrador usam a lista pra registrar movimentação e ver o resumo dos freezers
router.get('/', autenticar, localController.listar);
router.get('/freezers/resumo', autenticar, localController.resumoFreezers);

// Só administrador cadastra/desativa locais (na prática, freezers novos)
router.post('/', autenticar, apenasAdministrador, localController.criar);
router.patch('/:id/desativar', autenticar, apenasAdministrador, localController.desativar);

module.exports = router;
