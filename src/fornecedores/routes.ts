import { Router } from 'express';
import type { Response } from 'express';
import { ApplicationError, ValidationError } from '../shared/errors.js';
import { lerCampoTexto, lerId } from '../shared/forms.js';
import type { FornecedorRepository } from './fornecedor.js';
import { FornecedorService, valoresFormulario } from './service.js';

export function criarRotasFornecedores(repositorio: FornecedorRepository) {
  const rotas = Router();
  const servico = new FornecedorService(repositorio);
  const mensagens: Record<string, string> = {
    criado: 'Fornecedor cadastrado com sucesso.',
    atualizado: 'Fornecedor atualizado com sucesso.',
    excluido: 'Fornecedor excluído com sucesso.',
  };

  async function mostrarFormulario(
    resposta: Response,
    id: number | null,
    valores: ReturnType<typeof valoresFormulario>,
    campos: Record<string, string> = {},
    status = 200,
  ) {
    const [ufs, municipios] = await Promise.all([
      servico.listarUfs(),
      valores.uf ? servico.listarMunicipios(valores.uf) : [],
    ]);
    resposta.status(status).render('fornecedores/form', {
      id, valores, campos, ufs, municipios, title: id === null ? 'Novo fornecedor' : 'Editar fornecedor',
    });
  }

  rotas.get('/', async (requisicao, resposta) => {
    const busca = lerCampoTexto(requisicao.query, 'q').slice(0, 120);
    const uf = lerCampoTexto(requisicao.query, 'uf').toUpperCase();
    const codigoMensagem = lerCampoTexto(requisicao.query, 'status');
    let mensagem = '';

    if (Object.hasOwn(mensagens, codigoMensagem)) {
      mensagem = mensagens[codigoMensagem] ?? '';
    }

    const ufs = await servico.listarUfs();
    const ufSelecionada = ufs.find((unidade) => unidade.sigla === uf)?.sigla ?? '';
    const fornecedores = await servico.listar(busca, ufSelecionada);
    resposta.render('fornecedores/index', {
      fornecedores, busca, mensagem, ufs, ufSelecionada, title: 'Fornecedores',
    });
  });

  rotas.get('/municipios', async (requisicao, resposta) => {
    const uf = lerCampoTexto(requisicao.query, 'uf').toUpperCase();
    resposta.json(/^[A-Z]{2}$/.test(uf) ? await servico.listarMunicipios(uf) : []);
  });

  rotas.get('/novo', async (_requisicao, resposta) => {
    await mostrarFormulario(resposta, null, valoresFormulario(null));
  });

  rotas.post('/', async (requisicao, resposta) => {
    try {
      await servico.criar(requisicao.body);
      resposta.redirect(303, '/fornecedores?status=criado');
    } catch (erro) {
      if (erro instanceof ValidationError) {
        await mostrarFormulario(resposta, null, valoresFormulario(requisicao.body), erro.campos, erro.status);
        return;
      }

      throw erro;
    }
  });

  rotas.get('/:id/editar', async (requisicao, resposta) => {
    const id = lerId(requisicao.params.id);
    const fornecedor = await servico.buscarPorId(id);
    const municipioId = fornecedor.municipioId?.toString() ?? '';
    await mostrarFormulario(resposta, id, { ...fornecedor, municipioId });
  });

  rotas.post('/:id/editar', async (requisicao, resposta) => {
    const id = lerId(requisicao.params.id);

    try {
      await servico.atualizar(id, requisicao.body);
      resposta.redirect(303, '/fornecedores?status=atualizado');
    } catch (erro) {
      if (erro instanceof ValidationError) {
        await mostrarFormulario(resposta, id, valoresFormulario(requisicao.body), erro.campos, erro.status);
        return;
      }

      throw erro;
    }
  });

  rotas.get('/:id/excluir', async (requisicao, resposta) => {
    const id = lerId(requisicao.params.id);
    const fornecedor = await servico.buscarPorId(id);
    resposta.render('fornecedores/delete', { fornecedor, erro: null, title: 'Excluir fornecedor' });
  });

  rotas.post('/:id/excluir', async (requisicao, resposta) => {
    const id = lerId(requisicao.params.id);

    try {
      await servico.excluir(id);
      resposta.redirect(303, '/fornecedores?status=excluido');
    } catch (erro) {
      if (erro instanceof ApplicationError && erro.status === 409) {
        const fornecedor = await servico.buscarPorId(id);
        resposta.status(409).render('fornecedores/delete', { fornecedor, erro: erro.message, title: 'Excluir fornecedor' });
        return;
      }

      throw erro;
    }
  });

  return rotas;
}
