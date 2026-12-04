const os = require('os');
require('dotenv').config();

// ---------------------------------------------------------------------
// Detecção automática de papel (servidor x cliente) com base no hostname
// ---------------------------------------------------------------------
// O sistema roda em duas máquinas, com o MESMO código instalado nas duas.
// Uma delas guarda o banco MySQL e atende as requisições (a "servidor");
// a outra depende da primeira estar ligada e acessível na rede (a
// "cliente"), e apenas repassa (faz proxy de) as chamadas /api para lá.
//
// A decisão de qual papel esta máquina assume é feita automaticamente
// comparando o hostname real do computador (os.hostname()) com o valor
// configurado em SERVER_HOSTNAME no .env — esse valor deve ser o MESMO
// nas duas máquinas (o hostname do computador-servidor).
//
// Se SERVER_HOSTNAME não for definido, assume-se o comportamento antigo:
// uma única máquina fazendo tudo (modo servidor).

const hostnameAtual = os.hostname();
const hostnameServidor = (process.env.SERVER_HOSTNAME || '').trim();

const ehServidor =
    !hostnameServidor || hostnameAtual.toLowerCase() === hostnameServidor.toLowerCase();

// Endereço de rede pelo qual a máquina cliente alcança o servidor.
// Por exigência do sistema, o acesso é SEMPRE pelo hostname (o mesmo
// valor de SERVER_HOSTNAME) — nunca por IP. Isso depende da resolução
// de nome funcionar na rede local (normal em rede Windows/mesmo grupo
// de trabalho, via NetBIOS; teste com "ping <hostname>" a partir da
// máquina cliente antes de considerar a instalação concluída).
const enderecoServidor = hostnameServidor;
const portaServidor = process.env.SERVER_PORT || process.env.PORT || 3000;

module.exports = {
    hostnameAtual,
    hostnameServidor,
    ehServidor,
    enderecoServidor,
    portaServidor
};