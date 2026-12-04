const express = require('express');
const router = express.Router();
const { autenticar, apenasAdministrador } = require('../middleware/auth');
const movimentacaoController = require('../controllers/movimentacaoController');

// Operador e administrador podem registrar movimentação
router.post('/', autenticar, movimentacaoController.registrar);

// Apenas administrador vê os relatórios
router.get('/relatorios/entrada-saida', autenticar, apenasAdministrador, movimentacaoController.relatorioEntradaSaida);
router.get('/relatorios/por-usuario', autenticar, apenasAdministrador, movimentacaoController.relatorioPorUsuario);
router.get('/', autenticar, apenasAdministrador, movimentacaoController.listar);

module.exports = router;
