import { demoApi } from './demo';

const BASE_URL = '/api';

/**
 * Wrapper único para todas as chamadas à API.
 * Já injeta o token JWT (se existir) e trata erros de forma consistente.
 */
async function requisitar(caminho, opcoes = {}) {
    const token = localStorage.getItem('token');

    const resposta = await fetch(`${BASE_URL}${caminho}`, {
        ...opcoes,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...opcoes.headers
        }
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro inesperado ao comunicar com o servidor.');
    }

    return dados;
}

const apiNormal = {
    login: (email, senha) =>
        requisitar('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) }),

    buscarProdutos: (termo) =>
        requisitar(`/produtos/buscar?q=${encodeURIComponent(termo)}`),

    detalheProduto: (id) =>
        requisitar(`/produtos/${id}`),

    mediaEntradaProduto: (id) =>
        requisitar(`/produtos/${id}/media-entrada`),

    historicoProduto: (id) =>
        requisitar(`/produtos/${id}/historico`),

    auditoriaProduto: (id) =>
        requisitar(`/produtos/${id}/auditoria`),

    criarProduto: (dados) =>
        requisitar('/produtos', { method: 'POST', body: JSON.stringify(dados) }),

    editarProduto: (id, dados) =>
        requisitar(`/produtos/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),

    desativarProduto: (id) =>
        requisitar(`/produtos/${id}/desativar`, { method: 'PATCH' }),

    reativarProduto: (id) =>
        requisitar(`/produtos/${id}/reativar`, { method: 'PATCH' }),

    excluirProduto: (id) =>
        requisitar(`/produtos/${id}`, { method: 'DELETE' }),

    listarProdutosDesativados: () =>
        requisitar('/produtos/desativados'),

    registrarMovimentacao: (dados) =>
        requisitar('/movimentacoes', { method: 'POST', body: JSON.stringify(dados) }),

    relatorioEntradaSaida: (inicio, fim) =>
        requisitar(`/movimentacoes/relatorios/entrada-saida?inicio=${inicio || ''}&fim=${fim || ''}`),

    relatorioPorUsuario: (filtros = {}) => {
        const params = new URLSearchParams(filtros);
        return requisitar(`/movimentacoes/relatorios/por-usuario?${params.toString()}`);
    },

    listarMovimentacoes: (filtros = {}) => {
        const params = new URLSearchParams(filtros);
        return requisitar(`/movimentacoes?${params.toString()}`);
    },

    listarUsuarios: () =>
        requisitar('/usuarios'),

    trocarSenha: (senha_atual, senha_nova) =>
        requisitar('/usuarios/me/senha', { method: 'PATCH', body: JSON.stringify({ senha_atual, senha_nova }) }),

    criarUsuario: (dados) =>
        requisitar('/usuarios', { method: 'POST', body: JSON.stringify(dados) }),

    desativarUsuario: (id) =>
        requisitar(`/usuarios/${id}/desativar`, { method: 'PATCH' }),

    ativarUsuario: (id) =>
        requisitar(`/usuarios/${id}/ativar`, { method: 'PATCH' }),

    listarLogins: (filtros = {}) => {
        const params = new URLSearchParams(filtros);
        return requisitar(`/usuarios/logins?${params.toString()}`);
    },

    listarLinhas: () =>
        requisitar('/linhas'),

    listarTodasLinhas: () =>
        requisitar('/linhas/todas'),

    criarLinha: (nome) =>
        requisitar('/linhas', { method: 'POST', body: JSON.stringify({ nome }) }),

    desativarLinha: (id) =>
        requisitar(`/linhas/${id}/desativar`, { method: 'PATCH' }),

    excluirLinha: (id) =>
        requisitar(`/linhas/${id}`, { method: 'DELETE' }),

    listarLocais: () =>
        requisitar('/locais'),

    criarLocal: (dados) =>
        requisitar('/locais', { method: 'POST', body: JSON.stringify(dados) }),

    desativarLocal: (id) =>
        requisitar(`/locais/${id}/desativar`, { method: 'PATCH' }),

    resumoFreezers: () =>
        requisitar('/locais/freezers/resumo')
};

export const api = import.meta.env.MODE === 'demo' ? demoApi : apiNormal;
