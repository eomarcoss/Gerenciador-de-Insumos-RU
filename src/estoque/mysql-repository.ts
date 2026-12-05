import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { ApplicationError } from '../shared/errors.js';
import type { EstoqueRepository, Movimentacao, MovimentacaoDetalhada, MovimentacaoInput, TipoMovimentacao } from './movimentacao.js';
import type { UnidadeMedida } from '../insumos/insumo.js';

interface LinhaMovimentacao extends RowDataPacket {
  id: number;
  insumoId: number;
  tipo: TipoMovimentacao;
  quantidade: string;
  observacao: string;
  data: Date;
  nomeInsumo: string;
  unidadeMedida: UnidadeMedida;
}

export class MysqlEstoqueRepository implements EstoqueRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async listarMovimentacoes(tipo?: TipoMovimentacao): Promise<MovimentacaoDetalhada[]> {
    const sql = [
      'SELECT m.idMovimentacao AS id, m.idInsumo AS insumoId, m.tipo, m.quantidade,',
      "COALESCE(m.observacao, '') AS observacao, m.dataMovimentacao AS data,",
      'i.nome AS nomeInsumo, i.unidadeMedida',
      'FROM movimentacaoEstoque m JOIN insumo i ON i.idInsumo = m.idInsumo',
      tipo ? 'WHERE m.tipo = ?' : '',
      'ORDER BY m.dataMovimentacao DESC, m.idMovimentacao DESC',
    ].join(' ');
    const [linhas] = await this.pool.execute<LinhaMovimentacao[]>(sql, tipo ? [tipo] : []);

    return linhas.map((linha) => ({
      id: linha.id,
      insumoId: linha.insumoId,
      tipo: linha.tipo,
      quantidade: Number(linha.quantidade),
      observacao: linha.observacao,
      data: linha.data.toISOString(),
      nomeInsumo: linha.nomeInsumo,
      unidadeMedida: linha.unidadeMedida,
    }));
  }

  async registrar(dados: MovimentacaoInput): Promise<Movimentacao> {
    const conexao = await this.pool.getConnection();

    try {
      await conexao.beginTransaction();

      // Uma movimentação por vez pode conferir e alterar o estoque deste insumo.
      const [insumos] = await conexao.execute<RowDataPacket[]>(
        'SELECT idInsumo FROM insumo WHERE idInsumo = ? FOR UPDATE',
        [dados.insumoId],
      );

      if (insumos.length === 0) {
        throw new ApplicationError('O insumo selecionado não foi encontrado.', 404);
      }

      const [saldos] = await conexao.execute<RowDataPacket[]>(
        "SELECT COALESCE(SUM(CASE WHEN tipo = 'ENTRADA' THEN quantidade ELSE -quantidade END), 0) AS quantidade"
        + ' FROM movimentacaoEstoque WHERE idInsumo = ?',
        [dados.insumoId],
      );
      const saldoAtual = Math.round(Number(saldos[0]?.quantidade ?? 0) * 1000);
      const quantidadeSolicitada = Math.round(dados.quantidade * 1000);

      if (dados.tipo === 'SAIDA' && quantidadeSolicitada > saldoAtual) {
        throw new ApplicationError('Estoque insuficiente. A saída não pode ser maior que o saldo disponível.', 409);
      }

      const data = new Date();
      const [resultado] = await conexao.execute<ResultSetHeader>(
        'INSERT INTO movimentacaoEstoque (idInsumo, tipo, quantidade, dataMovimentacao, observacao)'
        + ' VALUES (?, ?, ?, ?, ?)',
        [dados.insumoId, dados.tipo, dados.quantidade, data, dados.observacao],
      );

      await conexao.commit();
      return { id: resultado.insertId, ...dados, data: data.toISOString() };
    } catch (erro) {
      // Se qualquer etapa falhar, nada da movimentação é gravado.
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }
}
