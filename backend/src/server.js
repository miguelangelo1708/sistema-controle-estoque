const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const modo = require('./config/modo');

const app = express();

// Cabeçalhos HTTP de segurança padrão (esconde tecnologia do servidor,
// evita clickjacking, força alguns comportamentos seguros do navegador).
app.use(helmet());

// Só aceita requisições vindas do próprio frontend do sistema — antes
// aceitava de qualquer site, o que não faz sentido pra uma ferramenta
// interna. Em desenvolvimento (sem FRONTEND_ORIGIN definido), libera
// geral pra não travar o `npm run dev`.
app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true
}));

// Rota de diagnóstico — NÃO faz parte de /api, então nunca é repassada
// para o servidor. Serve para conferir rapidamente, pelo navegador, qual
// papel esta máquina assumiu (útil na hora de instalar/depurar).
app.get('/modo', (req, res) => {
    res.json({
        modo: modo.ehServidor ? 'servidor' : 'cliente',
        hostname_desta_maquina: modo.hostnameAtual,
        hostname_configurado_como_servidor: modo.hostnameServidor || '(não definido — modo servidor único)',
        endereco_do_servidor: modo.ehServidor ? null : `${modo.enderecoServidor}:${modo.portaServidor}`
    });
});

if (modo.ehServidor) {
    // ------------------------------------------------------------------
    // MODO SERVIDOR: esta máquina guarda o banco de dados e atende a API
    // de verdade — tanto para o navegador local quanto para a máquina
    // cliente (via proxy).
    // ------------------------------------------------------------------
    const authRoutes = require('./routes/authRoutes');
    const produtoRoutes = require('./routes/produtoRoutes');
    const movimentacaoRoutes = require('./routes/movimentacaoRoutes');
    const usuarioRoutes = require('./routes/usuarioRoutes');
    const linhaRoutes = require('./routes/linhaRoutes');
    const localRoutes = require('./routes/localRoutes');

    // Limite de tamanho do corpo da requisição — nenhuma tela do sistema
    // precisa enviar mais que uns poucos KB de uma vez, então isso barra
    // tentativas de mandar um corpo gigante pra sobrecarregar o servidor.
    app.use(express.json({ limit: '200kb' }));

    // Limite geral: protege o servidor de ficar sobrecarregado por uso
    // repetitivo/em loop (ex: uma tela travada refazendo a mesma consulta).
    // 300 requisições por minuto por IP é bem folgado pro uso normal do
    // sistema — e agora precisa dar conta das DUAS máquinas.
    const limiteGeral = rateLimit({
        windowMs: 60 * 1000,
        max: 300,
        standardHeaders: true,
        legacyHeaders: false,
        message: { erro: 'Muitas requisições em pouco tempo. Aguarde um instante.' }
    });
    app.use('/api', limiteGeral);

    // Limite mais rígido só no login: dificulta tentativa de adivinhar
    // senha por força bruta, sem afetar o uso normal do resto do sistema.
    const limiteLogin = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        message: { erro: 'Muitas tentativas de login. Aguarde alguns minutos.' }
    });
    app.use('/api/auth/login', limiteLogin);

    app.use('/api/auth', authRoutes);
    app.use('/api/produtos', produtoRoutes);
    app.use('/api/movimentacoes', movimentacaoRoutes);
    app.use('/api/usuarios', usuarioRoutes);
    app.use('/api/linhas', linhaRoutes);
    app.use('/api/locais', localRoutes);

    app.get('/api/health', (req, res) => res.json({ status: 'ok', modo: 'servidor' }));
} else {
    // ------------------------------------------------------------------
    // MODO CLIENTE: esta máquina não tem banco de dados local. Toda
    // chamada /api/* é repassada (proxy) para a máquina servidor na rede.
    // Se o servidor estiver desligado ou fora da rede, o sistema aqui
    // para de funcionar — é a dependência mencionada.
    //
    // IMPORTANTE: o proxy é montado ANTES do express.json()/rate limiter,
    // porque precisa repassar o corpo da requisição "cru"; se o corpo já
    // tivesse sido lido por outro middleware antes, o repasse quebraria.
    // ------------------------------------------------------------------
    if (!modo.enderecoServidor) {
        console.error(
            '[CLIENTE] SERVER_HOSTNAME está definido, mas não foi possível determinar o ' +
            'endereço do servidor. Defina SERVER_HOST (IP do servidor) no .env.'
        );
    }

    app.use(
        '/api',
        createProxyMiddleware({
            target: `http://${modo.enderecoServidor}:${modo.portaServidor}`,
            changeOrigin: true,
            onError(err, req, res) {
                console.error('[CLIENTE] Falha ao falar com o servidor:', err.message);
                res.status(503).json({
                    erro:
                        'Não foi possível falar com o computador servidor. ' +
                        'Verifique se ele está ligado e conectado à rede.'
                });
            }
        })
    );
}

// Serve o build de produção do frontend (frontend/dist) a partir do próprio
// backend, nas DUAS máquinas. Assim cada máquina fica disponível numa porta
// só — sem precisar rodar `npm run dev` do Vite. Só o /api muda de
// comportamento (local no servidor, repassado no cliente); a interface é
// idêntica nas duas.
const pastaFrontend = path.join(__dirname, '..', '..', 'frontend', 'dist');
app.use(express.static(pastaFrontend));

// Qualquer rota que não seja /api/* nem /modo cai aqui e devolve o
// index.html, para que o React Router (client-side) assuma o roteamento
// no navegador.
app.get(/^(?!\/api|\/modo).*/, (req, res) => {
    res.sendFile(path.join(pastaFrontend, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    if (modo.ehServidor) {
        console.log(`[SERVIDOR] Rodando na porta ${PORT} (host: ${modo.hostnameAtual}).`);
        if (modo.hostnameServidor) {
            console.log('[SERVIDOR] A outra máquina (cliente) depende desta estar ligada e acessível na rede.');
        }
    } else {
        console.log(`[CLIENTE] Rodando na porta ${PORT} (host: ${modo.hostnameAtual}).`);
        console.log(`[CLIENTE] Depende do servidor "${modo.hostnameServidor}" em ${modo.enderecoServidor}:${modo.portaServidor}.`);
    }
});
