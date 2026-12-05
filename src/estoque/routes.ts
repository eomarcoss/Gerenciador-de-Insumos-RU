import { Router } from 'express';
import type { Response } from 'express';
import type { InsumoRepository } from '../insumos/insumo.js';
import type { FornecedorRepository } from '../fornecedores/fornecedor.js';
import { ApplicationError, ValidationError } from '../shared/errors.js';
import { lerCampoTexto } from '../shared/forms.js';
import type { EstoqueRepository } from './movimentacao.js';
import { EstoqueService, valoresFormulario } from './service.js';

export function criarRotasEstoque(
  repositorio: EstoqueRepository, repositorioInsumos: InsumoRepository, repositorioFornecedores: FornecedorRepository,
) {
  const rotas = Router();
  const servico = new EstoqueService(repositorio);

  rotas.get('/', async (requisicao, resposta) => {
    const tipo = lerCampoTexto(requisicao.query, 'tipo');
    const tipoSelecionado = tipo === 'ENTRADA' || tipo === 'SAIDA' ? tipo : undefined;
    const movimentacoes = await servico.listarMovimentacoes(tipoSelecionado);
    const status = lerCampoTexto(requisicao.query, 'status');
    const mensagem = status === 'compra' ? 'Compra registrada com sucesso.'
      : status === 'saida' ? 'Saída registrada com sucesso.' : '';

    resposta.render('estoque/index', { movimentacoes, tipoSelecionado, mensagem, title: 'Movimentações de estoque' });
  });

  for (const { caminho, tipo, titulo } of [
    { caminho: 'compra', tipo: 'ENTRADA', titulo: 'Registrar compra' },
    { caminho: 'saida', tipo: 'SAIDA', titulo: 'Registrar saída' },
  ] as const) {
    async function mostrarFormulario(
      resposta: Response, formulario: unknown, campos: Record<string, string> = {}, erroGeral = '', status = 200,
    ) {
      const [insumos, fornecedores] = await Promise.all([
        repositorioInsumos.listar(''),
        tipo === 'ENTRADA' ? repositorioFornecedores.listar('', '') : [],
      ]);
      resposta.status(status).render('estoque/form', {
        insumos, fornecedores, tipo, caminho, valores: valoresFormulario(formulario), campos, erroGeral, title: titulo,
      });
    }

    rotas.get('/' + caminho, async (_requisicao, resposta) => {
      await mostrarFormulario(resposta, null);
    });

    rotas.post('/' + caminho, async (requisicao, resposta) => {
      try {
        await servico.registrar(tipo, requisicao.body);
        resposta.redirect(303, '/movimentacoes?status=' + caminho);
      } catch (erro) {
        if (erro instanceof ValidationError) {
          await mostrarFormulario(resposta, requisicao.body, erro.campos, '', erro.status);
          return;
        }
        if (erro instanceof ApplicationError) {
          await mostrarFormulario(resposta, requisicao.body, {}, erro.message, erro.status);
          return;
        }
        throw erro;
      }
    });
  }

  return rotas;
}
