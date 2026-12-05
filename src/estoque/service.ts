import { ValidationError } from '../shared/errors.js';
import { lerCampoTexto } from '../shared/forms.js';
import type { EstoqueRepository, ItemMovimentacao, TipoMovimentacao } from './movimentacao.js';

function lerLista(formulario: unknown, campo: string): string[] {
  if (typeof formulario !== 'object' || formulario === null) return [];
  const valor = (formulario as Record<string, unknown>)[campo];
  if (typeof valor === 'string') return [valor.trim()];
  return Array.isArray(valor) ? valor.map((item) => typeof item === 'string' ? item.trim() : '') : [];
}

export function valoresFormulario(formulario: unknown) {
  const insumos = lerLista(formulario, 'insumoId');
  const quantidades = lerLista(formulario, 'quantidade');
  return {
    fornecedorId: lerCampoTexto(formulario, 'fornecedorId'),
    observacao: lerCampoTexto(formulario, 'observacao'),
    itens: Array.from({ length: Math.max(1, insumos.length, quantidades.length) }, (_, i) => ({
      insumoId: insumos[i] ?? '', quantidade: quantidades[i] ?? '',
    })),
  };
}

function idValido(valor: string): boolean {
  return /^[1-9]\d*$/.test(valor) && Number(valor) <= 2147483647;
}

export class EstoqueService {
  constructor(private readonly repositorio: EstoqueRepository) {}

  listarMovimentacoes(tipo?: TipoMovimentacao) {
    return this.repositorio.listarMovimentacoes(tipo);
  }

  registrar(tipo: TipoMovimentacao, formulario: unknown) {
    const valores = valoresFormulario(formulario);
    const erros: Record<string, string> = {};
    const vistos = new Set<number>();
    const itens: ItemMovimentacao[] = [];

    for (const [indice, item] of valores.itens.entries()) {
      const insumoId = Number(item.insumoId);
      const quantidade = item.quantidade.replace(',', '.');
      if (!idValido(item.insumoId)) {
        erros['insumoId' + indice] = 'Selecione um insumo válido.';
      } else if (vistos.has(insumoId)) {
        erros['insumoId' + indice] = 'Informe a quantidade total deste insumo em uma única linha.';
      }
      if (!/^\d{1,9}(\.\d{1,3})?$/.test(quantidade) || Number(quantidade) <= 0) {
        erros['quantidade' + indice] = 'Informe uma quantidade positiva com até três casas decimais.';
      }
      vistos.add(insumoId);
      itens.push({ insumoId, quantidade });
    }

    if (tipo === 'ENTRADA' && !idValido(valores.fornecedorId)) {
      erros.fornecedorId = 'Selecione um fornecedor válido.';
    }
    if (tipo === 'SAIDA' && valores.observacao.length > 500) {
      erros.observacao = 'A observação deve ter até 500 caracteres.';
    }
    if (Object.keys(erros).length > 0) throw new ValidationError(erros);

    itens.sort((a, b) => a.insumoId - b.insumoId);
    return this.repositorio.registrar(tipo === 'ENTRADA'
      ? { tipo, itens, fornecedorId: Number(valores.fornecedorId) }
      : { tipo, itens, observacao: valores.observacao });
  }
}
