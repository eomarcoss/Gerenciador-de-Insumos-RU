import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ApplicationError } from '../shared/errors.js';
import type { Fornecedor, FornecedorInput, FornecedorRepository, Municipio, UnidadeFederativa } from './fornecedor.js';

type LinhaFornecedor = RowDataPacket & Fornecedor;
const consultaFornecedores = [
  "SELECT f.idFornecedor AS id, f.nome, COALESCE(f.email, '') AS email, f.telefone,",
  'e.idMunicipio AS municipioId, m.nome AS municipio, u.sigla AS uf, e.logradouro, e.numero',
  'FROM fornecedor f JOIN endereco e ON e.idEndereco = f.idEndereco',
  'JOIN municipio m ON m.idMunicipio = e.idMunicipio JOIN uf u ON u.idUf = m.idUf',
].join(' ');
const consultaMunicipios = 'SELECT m.idMunicipio AS id, m.nome, u.sigla AS uf FROM municipio m'
  + ' JOIN uf u ON u.idUf = m.idUf';

export class MysqlFornecedorRepository implements FornecedorRepository {
  private readonly pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  async listar(busca: string, uf: string): Promise<Fornecedor[]> {
    const sql = consultaFornecedores
      + " WHERE (LOCATE(?, f.nome) > 0 OR LOCATE(?, COALESCE(f.email, '')) > 0"
      + " OR LOCATE(?, COALESCE(f.telefone, '')) > 0)"
      + (uf ? ' AND u.sigla = ?' : '')
      + ' ORDER BY f.idFornecedor';
    const parametros = [busca, busca, busca];
    if (uf) parametros.push(uf);

    const [linhas] = await this.pool.execute<LinhaFornecedor[]>(sql, parametros);
    return linhas;
  }

  async listarUfs(): Promise<UnidadeFederativa[]> {
    const [linhas] = await this.pool.query<(RowDataPacket & UnidadeFederativa)[]>('SELECT sigla, nome FROM uf ORDER BY nome');
    return linhas;
  }

  async listarMunicipios(uf: string): Promise<Municipio[]> {
    const [linhas] = await this.pool.execute<(RowDataPacket & Municipio)[]>(
      consultaMunicipios + ' WHERE u.sigla = ? ORDER BY m.nome, m.idMunicipio', [uf],
    );
    return linhas;
  }

  async buscarMunicipio(id: number): Promise<Municipio | null> {
    const [linhas] = await this.pool.execute<(RowDataPacket & Municipio)[]>(
      consultaMunicipios + ' WHERE m.idMunicipio = ?', [id],
    );
    return linhas[0] ?? null;
  }

  async buscarPorId(id: number, conexao: Pool | PoolConnection = this.pool): Promise<Fornecedor | null> {
    const sql = consultaFornecedores + ' WHERE f.idFornecedor = ?';
    const [linhas] = await conexao.execute<LinhaFornecedor[]>(sql, [id]);
    return linhas[0] ?? null;
  }

  async criar(dados: FornecedorInput): Promise<number> {
    return this.emTransacao(async (conexao) => {
      const [endereco] = await conexao.execute<ResultSetHeader>(
        'INSERT INTO endereco (idMunicipio, logradouro, numero) VALUES (?, ?, ?)',
        [dados.municipioId, dados.logradouro, dados.numero],
      );
      const [fornecedor] = await conexao.execute<ResultSetHeader>(
        'INSERT INTO fornecedor (nome, email, telefone, idEndereco) VALUES (?, ?, ?, ?)',
        [dados.nome, dados.email, dados.telefone, endereco.insertId],
      );
      return fornecedor.insertId;
    });
  }

  async atualizar(id: number, dados: FornecedorInput): Promise<Fornecedor | null> {
    return this.emTransacao(async (conexao) => {
      await conexao.execute(
        'UPDATE fornecedor f JOIN endereco e ON e.idEndereco = f.idEndereco'
        + ' SET f.nome = ?, f.email = ?, f.telefone = ?, e.idMunicipio = ?, e.logradouro = ?, e.numero = ?'
        + ' WHERE f.idFornecedor = ?',
        [dados.nome, dados.email, dados.telefone, dados.municipioId, dados.logradouro, dados.numero, id],
      );
      return this.buscarPorId(id, conexao);
    });
  }

  async excluir(id: number): Promise<boolean> {
    try {
      return await this.emTransacao(async (conexao) => {
        const [linhas] = await conexao.execute<(RowDataPacket & { idEndereco: number })[]>(
          'SELECT idEndereco FROM fornecedor WHERE idFornecedor = ? FOR UPDATE', [id],
        );
        const fornecedor = linhas[0];
        if (!fornecedor) return false;

        await conexao.execute('DELETE FROM fornecedor WHERE idFornecedor = ?', [id]);
        await conexao.execute('DELETE FROM endereco WHERE idEndereco = ?', [fornecedor.idEndereco]);
        return true;
      });
    } catch (erro) {
      if (
        typeof erro === 'object' && erro !== null && 'code' in erro
        && (erro.code === 'ER_ROW_IS_REFERENCED' || erro.code === 'ER_ROW_IS_REFERENCED_2')
      ) {
        throw new ApplicationError('Este fornecedor possui compras vinculadas e não pode ser excluído.', 409);
      }

      throw erro;
    }
  }

  private async emTransacao<T>(operacao: (conexao: PoolConnection) => Promise<T>): Promise<T> {
    const conexao = await this.pool.getConnection();
    try {
      await conexao.beginTransaction();
      const resultado = await operacao(conexao);
      await conexao.commit();
      return resultado;
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }
}
