import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { ApplicationError } from '../shared/errors.js';
import type { EstoqueRepository, MovimentacaoDetalhada, MovimentacaoInput, TipoMovimentacao } from './movimentacao.js';

type LinhaMovimentacao = RowDataPacket & Omit<MovimentacaoDetalhada, 'quantidade' | 'data'> & {
  quantidade: string;
  data: Date;
};

export class MysqlEstoqueRepository implements EstoqueRepository {
  constructor(private readonly pool: Pool) {}

  async listarMovimentacoes(tipo?: TipoMovimentacao): Promise<MovimentacaoDetalhada[]> {
    const sql = [
      'SELECT m.idOperacao AS operacaoId, m.tipo, m.quantidade, m.dataMovimentacao AS data,',
      "COALESCE(m.observacao, '') AS observacao, m.nomeInsumo, m.unidadeMedida",
      'FROM vw_movimentacaoEstoque m',
      tipo ? 'WHERE m.tipo = ?' : '',
      'ORDER BY m.dataMovimentacao DESC, m.tipo, m.idOperacao DESC, m.idItem',
    ].join(' ');
    const [linhas] = await this.pool.execute<LinhaMovimentacao[]>(sql, tipo ? [tipo] : []);
    return linhas.map((linha) => ({ ...linha, quantidade: Number(linha.quantidade), data: linha.data.toISOString() }));
  }

  async registrar(dados: MovimentacaoInput): Promise<void> {
    const conexao = await this.pool.getConnection();
    try {
      await conexao.beginTransaction();
      const compra = dados.tipo === 'ENTRADA';

      const [operacao] = compra
        ? await conexao.execute<ResultSetHeader>(
          'INSERT INTO compra (idFornecedor, nomeFornecedor) SELECT idFornecedor, nome FROM fornecedor WHERE idFornecedor = ?',
          [dados.fornecedorId],
        )
        : await conexao.execute<ResultSetHeader>('INSERT INTO saidaEstoque (observacao) VALUES (?)', [dados.observacao || null]);
      if (operacao.affectedRows === 0) {
        throw new ApplicationError('O fornecedor selecionado não está mais cadastrado.', 409);
      }

      // A ordem por ID é a mesma para compras e saídas, inclusive quando há vários itens.
      for (const { insumoId, quantidade } of dados.itens) {
        const [[insumo]] = await conexao.execute<RowDataPacket[]>(
          'SELECT nome, unidadeMedida FROM insumo WHERE idInsumo = ? FOR UPDATE', [insumoId],
        );
        if (!insumo) throw new ApplicationError('Um dos insumos selecionados não está mais cadastrado.', 409);

        const [saldo] = await conexao.execute<ResultSetHeader>(
          compra
            ? 'UPDATE estoque SET quantidadeAtual = quantidadeAtual + ? WHERE idInsumo = ?'
            : 'UPDATE estoque SET quantidadeAtual = quantidadeAtual - ? WHERE idInsumo = ? AND quantidadeAtual >= ?',
          compra ? [quantidade, insumoId] : [quantidade, insumoId, quantidade],
        );
        if (saldo.affectedRows === 0) {
          throw new ApplicationError(compra
            ? 'O saldo de ' + insumo.nome + ' ainda não foi inicializado.'
            : 'Estoque insuficiente para ' + insumo.nome + '.', 409);
        }

        await conexao.execute(
          compra
            ? 'INSERT INTO itemCompra (idCompra, idInsumo, nomeInsumo, unidadeMedida, quantidade) VALUES (?, ?, ?, ?, ?)'
            : 'INSERT INTO itemSaidaEstoque (idSaida, idInsumo, nomeInsumo, unidadeMedida, quantidade) VALUES (?, ?, ?, ?, ?)',
          [operacao.insertId, insumoId, insumo.nome, insumo.unidadeMedida, quantidade],
        );
      }
      await conexao.commit();
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }
}
