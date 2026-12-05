-- Execute em um banco novo para criar as tabelas do Gerenciador RU.
CREATE DATABASE IF NOT EXISTS gerenciador_ru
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
    PRIMARY KEY (idInsumo)
);

CREATE TABLE compra (
  idCompra INTEGER AUTO_INCREMENT,
  idFornecedor INTEGER NOT NULL,
  dataCompra DATE NOT NULL,
  CONSTRAINT pkCompra
    PRIMARY KEY (idCompra),
  CONSTRAINT fkCompraFornecedor
    FOREIGN KEY (idFornecedor)
      REFERENCES fornecedor (idFornecedor)
      ON DELETE RESTRICT
);

CREATE TABLE itemCompra (
  idItemCompra INTEGER AUTO_INCREMENT,
  idCompra INTEGER NOT NULL,
  idInsumo INTEGER NOT NULL,
  quantidade DECIMAL(12, 3) NOT NULL,
  precoUnitario DECIMAL(12, 2) NOT NULL,
  CONSTRAINT pkItemCompra
    PRIMARY KEY (idItemCompra),
  CONSTRAINT fkItemCompraCompra
    FOREIGN KEY (idCompra)
      REFERENCES compra (idCompra)
      ON DELETE RESTRICT,
  CONSTRAINT fkItemCompraInsumo
    FOREIGN KEY (idInsumo)
      REFERENCES insumo (idInsumo)
      ON DELETE RESTRICT,
  CONSTRAINT ckItemCompraQuantidade
    CHECK (quantidade > 0),
  CONSTRAINT ckItemCompraPrecoUnitario
    CHECK (precoUnitario >= 0)
);

CREATE TABLE movimentacaoEstoque (
  idMovimentacao INTEGER AUTO_INCREMENT,
  idInsumo INTEGER NOT NULL,
  tipo ENUM('ENTRADA', 'SAIDA') NOT NULL,
  quantidade DECIMAL(12, 3) NOT NULL,
  dataMovimentacao DATETIME(3) NOT NULL COMMENT 'Data e hora em UTC',
  observacao VARCHAR(500),
  CONSTRAINT pkMovimentacaoEstoque
    PRIMARY KEY (idMovimentacao),
  CONSTRAINT fkMovimentacaoEstoqueInsumo
    FOREIGN KEY (idInsumo)
      REFERENCES insumo (idInsumo)
      ON DELETE RESTRICT,
  CONSTRAINT ckMovimentacaoEstoqueQuantidade
    CHECK (quantidade > 0)
);
