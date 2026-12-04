const express = require('express');
const router = express.Router();
const { autenticar, apenasAdministrador } = require('../middleware/auth');
const produtoController = require('../controllers/produtoController');

// Operador e administrador podem buscar, ver detalhe do produto e a média de entrada
router.get('/buscar', autenticar, produtoController.buscar);
router.get('/desativados', autenticar, apenasAdministrador, produtoController.desativados);
router.get('/:id/media-entrada', autenticar, produtoController.mediaEntrada);
router.get('/:id', autenticar, produtoController.detalhe);

// Apenas administrador vê o histórico completo, edita, cadastra e desativa produtos
router.get('/:id/historico', autenticar, apenasAdministrador, produtoController.historico);
router.get('/:id/auditoria', autenticar, apenasAdministrador, produtoController.auditoria);
router.post('/', autenticar, apenasAdministrador, produtoController.criar);
router.patch('/:id', autenticar, apenasAdministrador, produtoController.editar);
router.patch('/:id/desativar', autenticar, apenasAdministrador, produtoController.desativar);
router.patch('/:id/reativar', autenticar, apenasAdministrador, produtoController.reativar);
router.delete('/:id', autenticar, apenasAdministrador, produtoController.excluir);

module.exports = router;
