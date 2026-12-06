-- Execute em um banco novo para criar as tabelas do Gerenciador RU.
CREATE DATABASE gerenciador_ru
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

USE gerenciador_ru;

CREATE TABLE uf (
  idUf INTEGER AUTO_INCREMENT,
  sigla CHAR(2) NOT NULL,
  nome VARCHAR(40) NOT NULL,
  CONSTRAINT pkUf
    PRIMARY KEY (idUf),
  CONSTRAINT ukUfSigla
    UNIQUE (sigla),
  CONSTRAINT ckUfSudeste
    CHECK (sigla IN ('ES', 'MG', 'RJ', 'SP'))
);

CREATE TABLE municipio (
  idMunicipio INTEGER AUTO_INCREMENT,
  idUf INTEGER NOT NULL,
  nome VARCHAR(120) NOT NULL,
  CONSTRAINT pkMunicipio
    PRIMARY KEY (idMunicipio),
  CONSTRAINT fkMunicipioUf
    FOREIGN KEY (idUf)
      REFERENCES uf (idUf)
      ON DELETE RESTRICT,
  CONSTRAINT ukMunicipioUfNome
    UNIQUE (idUf, nome)
);

CREATE TABLE endereco (
  idEndereco INTEGER AUTO_INCREMENT,
  idMunicipio INTEGER NOT NULL,
  logradouro VARCHAR(160) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  CONSTRAINT pkEndereco
    PRIMARY KEY (idEndereco),
  CONSTRAINT fkEnderecoMunicipio
    FOREIGN KEY (idMunicipio)
      REFERENCES municipio (idMunicipio)
      ON DELETE RESTRICT,
  CONSTRAINT ckEnderecoCampos
    CHECK (TRIM(logradouro) <> '' AND TRIM(numero) <> '')
);

CREATE TABLE fornecedor (
  idFornecedor INTEGER AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(254),
  telefone VARCHAR(30) NOT NULL,
  idEndereco INTEGER NOT NULL,
  CONSTRAINT pkFornecedor
    PRIMARY KEY (idFornecedor),
  CONSTRAINT fkFornecedorEndereco
    FOREIGN KEY (idEndereco)
      REFERENCES endereco (idEndereco)
      ON DELETE RESTRICT,
  CONSTRAINT ukFornecedorEndereco
    UNIQUE (idEndereco),
  CONSTRAINT ckFornecedorTelefone
    CHECK (TRIM(telefone) <> '')
);

CREATE TABLE insumo (
  idInsumo INTEGER AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL,
  descricao VARCHAR(500),
  unidadeMedida ENUM('kg', 'g', 'L', 'mL', 'un') NOT NULL,
  CONSTRAINT pkInsumo
    PRIMARY KEY (idInsumo),
  CONSTRAINT ukInsumoNomeUnidade
    UNIQUE (nome, unidadeMedida)
);

CREATE TABLE estoque (
  idInsumo INTEGER NOT NULL,
  quantidadeAtual DECIMAL(15, 3) NOT NULL DEFAULT 0,
  CONSTRAINT pkEstoque
    PRIMARY KEY (idInsumo),
  CONSTRAINT fkEstoqueInsumo
    FOREIGN KEY (idInsumo)
      REFERENCES insumo (idInsumo)
      ON DELETE CASCADE,
  CONSTRAINT ckEstoqueQuantidade
    CHECK (quantidadeAtual >= 0)
);

CREATE TABLE compra (
  idCompra INTEGER AUTO_INCREMENT,
  idFornecedor INTEGER,
  nomeFornecedor VARCHAR(120) NOT NULL,
  dataCompra DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  CONSTRAINT pkCompra
    PRIMARY KEY (idCompra),
  CONSTRAINT fkCompraFornecedor
    FOREIGN KEY (idFornecedor)
      REFERENCES fornecedor (idFornecedor)
      ON DELETE SET NULL
);

CREATE TABLE itemCompra (
  idItemCompra INTEGER AUTO_INCREMENT,
  idCompra INTEGER NOT NULL,
  idInsumo INTEGER,
  nomeInsumo VARCHAR(120) NOT NULL,
  unidadeMedida ENUM('kg', 'g', 'L', 'mL', 'un') NOT NULL,
  quantidade DECIMAL(12, 3) NOT NULL,
  CONSTRAINT pkItemCompra
    PRIMARY KEY (idItemCompra),
  CONSTRAINT fkItemCompraCompra
    FOREIGN KEY (idCompra)
      REFERENCES compra (idCompra)
      ON DELETE RESTRICT,
  CONSTRAINT fkItemCompraInsumo
    FOREIGN KEY (idInsumo)
      REFERENCES insumo (idInsumo)
      ON DELETE SET NULL,
  CONSTRAINT ckItemCompraQuantidade
    CHECK (quantidade > 0)
);

CREATE TABLE saidaEstoque (
  idSaida INTEGER AUTO_INCREMENT,
  dataSaida DATETIME(3) NOT NULL DEFAULT (UTC_TIMESTAMP(3)),
  observacao VARCHAR(500),
  CONSTRAINT pkSaidaEstoque
    PRIMARY KEY (idSaida)
);

CREATE TABLE itemSaidaEstoque (
  idItemSaida INTEGER AUTO_INCREMENT,
  idSaida INTEGER NOT NULL,
  idInsumo INTEGER,
  nomeInsumo VARCHAR(120) NOT NULL,
  unidadeMedida ENUM('kg', 'g', 'L', 'mL', 'un') NOT NULL,
  quantidade DECIMAL(12, 3) NOT NULL,
  CONSTRAINT pkItemSaidaEstoque
    PRIMARY KEY (idItemSaida),
  CONSTRAINT fkItemSaidaEstoqueSaida
    FOREIGN KEY (idSaida)
      REFERENCES saidaEstoque (idSaida)
      ON DELETE RESTRICT,
  CONSTRAINT fkItemSaidaEstoqueInsumo
    FOREIGN KEY (idInsumo)
      REFERENCES insumo (idInsumo)
      ON DELETE SET NULL,
  CONSTRAINT ckItemSaidaEstoqueQuantidade
    CHECK (quantidade > 0)
);

CREATE VIEW vw_movimentacaoEstoque AS
SELECT
  'ENTRADA' AS tipo,
  c.idCompra AS idOperacao,
  i.idItemCompra AS idItem,
  i.idInsumo,
  i.nomeInsumo,
  i.unidadeMedida,
  i.quantidade,
  c.dataCompra AS dataMovimentacao,
  NULL AS observacao
FROM compra AS c
JOIN itemCompra AS i ON i.idCompra = c.idCompra
UNION ALL
SELECT
  'SAIDA',
  s.idSaida,
  i.idItemSaida,
  i.idInsumo,
  i.nomeInsumo,
  i.unidadeMedida,
  i.quantidade,
  s.dataSaida,
  s.observacao
FROM saidaEstoque AS s
JOIN itemSaidaEstoque AS i ON i.idSaida = s.idSaida;
