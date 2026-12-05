-- Execute após 01-criar-banco.sql com uma conta administradora.
USE gerenciador_ru;

CREATE TABLE IF NOT EXISTS uf (
  id_uf INT PRIMARY KEY AUTO_INCREMENT,
  sigla CHAR(2) NOT NULL UNIQUE,
  nome VARCHAR(40) NOT NULL,
  CONSTRAINT ck_uf_sudeste_id CHECK (sigla IN ('ES', 'MG', 'RJ', 'SP'))
);

CREATE TABLE IF NOT EXISTS municipio (
  id_municipio INT PRIMARY KEY AUTO_INCREMENT,
  id_uf INT NOT NULL,
  nome VARCHAR(120) NOT NULL,
  CONSTRAINT uk_municipio_uf_nome UNIQUE (id_uf, nome),
  CONSTRAINT fk_municipio_id_uf
    FOREIGN KEY (id_uf) REFERENCES uf (id_uf) ON DELETE RESTRICT
);

-- As três colunas e a chave são adicionadas na mesma operação.
SET @ddl_endereco_fornecedor = IF(
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'fornecedor' AND column_name = 'id_municipio'
  ),
  'DO 0',
  'ALTER TABLE fornecedor
    ADD COLUMN id_municipio INT NULL,
    ADD COLUMN logradouro VARCHAR(160) NULL,
    ADD COLUMN numero VARCHAR(20) NULL,
    ADD CONSTRAINT fk_fornecedor_id_municipio
      FOREIGN KEY (id_municipio) REFERENCES municipio (id_municipio) ON DELETE RESTRICT'
);
PREPARE ddl_endereco_fornecedor FROM @ddl_endereco_fornecedor;
EXECUTE ddl_endereco_fornecedor;
DEALLOCATE PREPARE ddl_endereco_fornecedor;
