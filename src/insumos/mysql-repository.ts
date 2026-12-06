import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ApplicationError, ValidationError } from '../shared/errors.js';
import type { Insumo, InsumoComSaldo, InsumoInput, InsumoRepository } from './insumo.js';

type LinhaInsumo = RowDataPacket & Insumo;

const colunasInsumo = "i.idInsumo AS id, i.nome, COALESCE(i.descricao, '') AS descricao, i.unidadeMedida";

function relancarErroAoSalvar(erro: unknown): never {
  if (erro instanceof Error && 'code' in erro && erro.code === 'ER_DUP_ENTRY') {
    throw new ValidationError({ nome: 'Já existe um insumo com esse nome e essa unidade de medida.' });
  }

  throw erro;
}

export class MysqlInsumoRepository implements InsumoRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async listar(busca: string): Promise<InsumoComSaldo[]> {
    const sql = 'SELECT ' + colunasInsumo
      + ', e.quantidadeAtual AS quantidadeDisponivel'
      + ' FROM insumo i JOIN estoque e ON e.idInsumo = i.idInsumo'
      + " WHERE (LOCATE(?, i.nome) > 0 OR LOCATE(?, COALESCE(i.descricao, '')) > 0)"
      + ' ORDER BY i.nome ASC, i.idInsumo ASC';

    // Os valores são enviados separadamente dos comandos SQL.
    const [linhas] = await this.pool.execute<(LinhaInsumo & { quantidadeDisponivel: string })[]>(sql, [busca, busca]);
    return linhas.map((linha) => ({ ...linha, quantidadeDisponivel: Number(linha.quantidadeDisponivel) }));
  }

  async buscarPorId(id: number): Promise<Insumo | null> {
    const sql = 'SELECT ' + colunasInsumo + ' FROM insumo i WHERE i.idInsumo = ?';
    const [linhas] = await this.pool.execute<LinhaInsumo[]>(sql, [id]);

    if (linhas.length === 0) {
      return null;
    }

    return linhas[0] ?? null;
  }

  async criar(dados: InsumoInput): Promise<Insumo> {
    const conexao = await this.pool.getConnection();
    try {
      await conexao.beginTransaction();
      const [resultado] = await conexao.execute<ResultSetHeader>(
        'INSERT INTO insumo (nome, descricao, unidadeMedida) VALUES (?, ?, ?)',
        [dados.nome, dados.descricao, dados.unidadeMedida],
      );
      await conexao.execute('INSERT INTO estoque (idInsumo) VALUES (?)', [resultado.insertId]);
      await conexao.commit();
      return { id: resultado.insertId, ...dados };
    } catch (erro) {
      await conexao.rollback();
      relancarErroAoSalvar(erro);
    } finally {
      conexao.release();
    }
  }

  async atualizar(id: number, dados: InsumoInput): Promise<Insumo | null> {
    const conexao = await this.pool.getConnection();

    try {
      await conexao.beginTransaction();

      // O mesmo bloqueio é usado pelo registro de movimentações.
      const [insumos] = await conexao.execute<LinhaInsumo[]>(
        'SELECT ' + colunasInsumo + ' FROM insumo i WHERE i.idInsumo = ? FOR UPDATE',
        [id],
      );
      const insumo = insumos[0];

      if (insumo === undefined) {
        await conexao.commit();
        return null;
      }

      if (insumo.unidadeMedida !== dados.unidadeMedida) {
        const [vinculos] = await conexao.execute<RowDataPacket[]>(
          'SELECT idInsumo FROM itemCompra WHERE idInsumo = ?'
          + ' UNION ALL SELECT idInsumo FROM itemSaidaEstoque WHERE idInsumo = ? LIMIT 1',
          [id, id],
        );

        if (vinculos.length > 0) {
          throw new ApplicationError('A unidade de medida não pode ser alterada porque o insumo possui registros vinculados.', 409);
        }
      }

      await conexao.execute(
        'UPDATE insumo SET nome = ?, descricao = ?, unidadeMedida = ? WHERE idInsumo = ?',
        [dados.nome, dados.descricao, dados.unidadeMedida, id],
      );
      await conexao.commit();
      return { id, ...dados };
    } catch (erro) {
      await conexao.rollback();
      relancarErroAoSalvar(erro);
    } finally {
      conexao.release();
    }
  }

  async excluir(id: number): Promise<boolean> {
    const [resultado] = await this.pool.execute<ResultSetHeader>(
      'DELETE FROM insumo WHERE idInsumo = ?', [id],
    );
    return resultado.affectedRows > 0;
  }
}
