import type { UnidadeMedida } from '../insumos/insumo.js';

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA';

export interface ItemMovimentacao {
  insumoId: number;
  quantidade: string;
}

export type MovimentacaoInput = { itens: ItemMovimentacao[] } & (
  { tipo: 'ENTRADA'; fornecedorId: number } | { tipo: 'SAIDA'; observacao: string }
);

export interface MovimentacaoDetalhada {
  operacaoId: number;
  tipo: TipoMovimentacao;
  quantidade: number;
  data: string;
  observacao: string;
  nomeInsumo: string;
  unidadeMedida: UnidadeMedida;
}

export interface EstoqueRepository {
  listarMovimentacoes(tipo?: TipoMovimentacao): Promise<MovimentacaoDetalhada[]>;
  registrar(dados: MovimentacaoInput): Promise<void>;
}
