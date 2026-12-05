import { Router } from 'express';
import type { Response } from 'express';
import type { InsumoRepository } from '../insumos/insumo.js';
import { ApplicationError, ValidationError } from '../shared/errors.js';
import { lerCampoTexto } from '../shared/forms.js';
import type { EstoqueRepository } from './movimentacao.js';
import { EstoqueService, valoresFormulario } from './service.js';

export function criarRotasEstoque(repositorio: EstoqueRepository, repositorioInsumos: InsumoRepository) {
  const rotas = Router();
  const servico = new EstoqueService(repositorio);

  async function mostrarFormulario(
    resposta: Response,
    valores: Record<string, string>,
    campos: Record<string, string> = {},
    erroGeral = '',
    status = 200,
  ) {
    const insumos = await repositorioInsumos.listar('');
    resposta.status(status).render('estoque/form', {
      insumos, valores, campos, erroGeral, title: 'Registrar movimentação',
    });
  }

  rotas.get('/', async (requisicao, resposta) => {
    const tipo = lerCampoTexto(requisicao.query, 'tipo');
    const tipoSelecionado = tipo === 'ENTRADA' || tipo === 'SAIDA' ? tipo : undefined;
    const movimentacoes = await servico.listarMovimentacoes(tipoSelecionado);
    let mensagem = '';

    if (lerCampoTexto(requisicao.query, 'status') === 'registrado') {
      mensagem = 'Movimentação registrada com sucesso.';
    }

    resposta.render('estoque/index', {
      movimentacoes, tipoSelecionado, mensagem, title: 'Movimentações de estoque',
    });
  });

  rotas.get('/nova', async (_requisicao, resposta) => {
    await mostrarFormulario(resposta, { insumoId: '', tipo: 'ENTRADA', quantidade: '', observacao: '' });
  });

  rotas.post('/', async (requisicao, resposta) => {
    try {
      await servico.registrar(requisicao.body);
      resposta.redirect(303, '/movimentacoes?status=registrado');
    } catch (erro) {
      const valores = valoresFormulario(requisicao.body);

      if (erro instanceof ValidationError) {
        await mostrarFormulario(resposta, valores, erro.campos, '', erro.status);
        return;
      }

      if (erro instanceof ApplicationError) {
        await mostrarFormulario(resposta, valores, {}, erro.message, erro.status);
        return;
      }

      throw erro;
    }
  });

  return rotas;
}
