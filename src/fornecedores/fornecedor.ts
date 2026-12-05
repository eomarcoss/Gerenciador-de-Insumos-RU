export interface UnidadeFederativa {
  sigla: string;
  nome: string;
}

export interface Municipio {
  id: number;
  nome: string;
  uf: string;
}

export interface FornecedorInput {
  nome: string;
  email: string;
  telefone: string;
  municipioId: number;
  logradouro: string;
  numero: string;
}

export interface Fornecedor extends FornecedorInput {
  id: number;
  municipio: string;
  uf: string;
}

export interface FornecedorRepository {
  listar(busca: string, uf: string): Promise<Fornecedor[]>;
  listarUfs(): Promise<UnidadeFederativa[]>;
  listarMunicipios(uf: string): Promise<Municipio[]>;
  buscarMunicipio(id: number): Promise<Municipio | null>;
  buscarPorId(id: number): Promise<Fornecedor | null>;
  criar(dados: FornecedorInput): Promise<number>;
  atualizar(id: number, dados: FornecedorInput): Promise<Fornecedor | null>;
  excluir(id: number): Promise<boolean>;
}
