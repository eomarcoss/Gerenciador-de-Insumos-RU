import { ApplicationError, ValidationError } from '../shared/errors.js';
import { lerCampoTexto } from '../shared/forms.js';
import type { FornecedorInput, FornecedorRepository } from './fornecedor.js';

export function valoresFormulario(formulario: unknown) {
  return {
    nome: lerCampoTexto(formulario, 'nome'),
    email: lerCampoTexto(formulario, 'email'),
    telefone: lerCampoTexto(formulario, 'telefone'),
    uf: lerCampoTexto(formulario, 'uf').toUpperCase(),
    municipioId: lerCampoTexto(formulario, 'municipioId'),
    logradouro: lerCampoTexto(formulario, 'logradouro'),
    numero: lerCampoTexto(formulario, 'numero'),
  };
}

async function validarFornecedor(formulario: unknown, repositorio: FornecedorRepository): Promise<FornecedorInput> {
  const valores = valoresFormulario(formulario);
  const erros: Record<string, string> = {};

  if (valores.nome.length === 0 || valores.nome.length > 120) {
    erros.nome = 'Informe um nome com até 120 caracteres.';
  }

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valores.email);

  if (valores.email.length > 254 || (valores.email !== '' && !emailValido)) {
    erros.email = 'Informe um e-mail válido com até 254 caracteres.';
  }

  if (valores.telefone.length === 0 || valores.telefone.length > 30) {
    erros.telefone = 'Informe um telefone com até 30 caracteres.';
  }

  if (valores.logradouro.length === 0 || valores.logradouro.length > 160) {
    erros.logradouro = 'Informe um logradouro com até 160 caracteres.';
  }

  if (valores.numero.length === 0 || valores.numero.length > 20) {
    erros.numero = 'Informe um número com até 20 caracteres ou use s/n.';
  }

  if (!/^[A-Z]{2}$/.test(valores.uf)) {
    erros.uf = 'Selecione uma UF válida.';
  }

  const municipioId = Number(valores.municipioId);
  if (!/^[1-9]\d*$/.test(valores.municipioId) || !Number.isSafeInteger(municipioId)) {
    erros.municipioId = 'Selecione um município.';
  } else if (!erros.uf) {
    const municipio = await repositorio.buscarMunicipio(municipioId);
    if (municipio?.uf !== valores.uf) {
      erros.municipioId = 'Selecione um município da UF escolhida.';
    }
  }

  if (Object.keys(erros).length > 0) {
    throw new ValidationError(erros);
  }

  const { nome, email, telefone, logradouro, numero } = valores;
  return { nome, email, telefone, municipioId, logradouro, numero };
}

export class FornecedorService {
  private readonly repositorio: FornecedorRepository;

  constructor(repositorio: FornecedorRepository) {
    this.repositorio = repositorio;
  }

  listar(busca: string, uf: string) {
    return this.repositorio.listar(busca, uf);
  }

  listarUfs() {
    return this.repositorio.listarUfs();
  }

  listarMunicipios(uf: string) {
    return this.repositorio.listarMunicipios(uf);
  }

  async buscarPorId(id: number) {
    const fornecedor = await this.repositorio.buscarPorId(id);

    if (fornecedor === null) {
      throw new ApplicationError('Fornecedor não encontrado.', 404);
    }

    return fornecedor;
  }

  async criar(formulario: unknown) {
    const dados = await validarFornecedor(formulario, this.repositorio);
    return this.repositorio.criar(dados);
  }

  async atualizar(id: number, formulario: unknown) {
    const dados = await validarFornecedor(formulario, this.repositorio);
    const fornecedor = await this.repositorio.atualizar(id, dados);

    if (fornecedor === null) {
      throw new ApplicationError('Fornecedor não encontrado.', 404);
    }

    return fornecedor;
  }

  async excluir(id: number) {
    const excluido = await this.repositorio.excluir(id);

    if (!excluido) {
      throw new ApplicationError('Fornecedor não encontrado.', 404);
    }
  }
}
