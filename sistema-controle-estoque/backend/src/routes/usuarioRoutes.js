const express = require('express');
const router = express.Router();
const { autenticar, apenasAdministrador } = require('../middleware/auth');
const usuarioController = require('../controllers/usuarioController');

// Qualquer usuário logado pode trocar a própria senha
router.patch('/me/senha', autenticar, usuarioController.trocarSenha);

// Toda gestão de funcionários é exclusiva do administrador
router.get('/', autenticar, apenasAdministrador, usuarioController.listar);
router.get('/logins', autenticar, apenasAdministrador, usuarioController.logins);
router.post('/', autenticar, apenasAdministrador, usuarioController.criar);
router.patch('/:id/desativar', autenticar, apenasAdministrador, usuarioController.desativar);
router.patch('/:id/ativar', autenticar, apenasAdministrador, usuarioController.ativar);

module.exports = router;
