-- Execute uma vez em bancos que ainda usam o modelo antigo de localidades.
-- Pare a aplicação e execute o script com uma conta administradora, interrompendo em caso de erro.
USE gerenciador_ru;

CREATE TABLE uf_com_id (
  id_uf INT PRIMARY KEY AUTO_INCREMENT,
  sigla CHAR(2) NOT NULL UNIQUE,
  nome VARCHAR(40) NOT NULL,
  CONSTRAINT ck_uf_sudeste_id CHECK (sigla IN ('ES', 'MG', 'RJ', 'SP'))
);

CREATE TABLE municipio_com_id (
  id_municipio INT PRIMARY KEY AUTO_INCREMENT,
  id_uf INT NOT NULL,
  nome VARCHAR(120) NOT NULL,
  CONSTRAINT uk_municipio_uf_nome UNIQUE (id_uf, nome),
  CONSTRAINT fk_municipio_id_uf
    FOREIGN KEY (id_uf) REFERENCES uf_com_id (id_uf) ON DELETE RESTRICT
);

INSERT INTO uf_com_id (sigla, nome)
SELECT sigla, nome FROM uf ORDER BY sigla;

INSERT INTO municipio_com_id (id_uf, nome)
SELECT nova_uf.id_uf, m.nome
FROM municipio AS m
JOIN uf AS u ON u.codigo_ibge = m.codigo_uf
JOIN uf_com_id AS nova_uf ON nova_uf.sigla = u.sigla
ORDER BY nova_uf.id_uf, m.nome;

ALTER TABLE fornecedor
  ADD COLUMN id_municipio INT NULL AFTER telefone,
  ADD CONSTRAINT fk_fornecedor_id_municipio
    FOREIGN KEY (id_municipio) REFERENCES municipio_com_id (id_municipio) ON DELETE RESTRICT;

UPDATE fornecedor AS f
JOIN municipio AS m ON m.codigo_ibge = f.codigo_municipio
JOIN uf AS u ON u.codigo_ibge = m.codigo_uf
JOIN uf_com_id AS nova_uf ON nova_uf.sigla = u.sigla
JOIN municipio_com_id AS novo_m ON novo_m.id_uf = nova_uf.id_uf AND novo_m.nome = m.nome
SET f.id_municipio = novo_m.id_municipio
WHERE f.id_fornecedor > 0;

-- Confere a presença dos novos vínculos antes de remover a coluna antiga.
ALTER TABLE fornecedor
  ADD CONSTRAINT ck_fornecedor_migracao_municipio CHECK ((codigo_municipio IS NULL) = (id_municipio IS NULL));

RENAME TABLE uf TO uf_com_codigo, municipio TO municipio_com_codigo,
             uf_com_id TO uf, municipio_com_id TO municipio;

ALTER TABLE fornecedor
  DROP CHECK ck_fornecedor_migracao_municipio,
  DROP FOREIGN KEY fk_fornecedor_municipio,
  DROP COLUMN codigo_municipio;

DROP TABLE municipio_com_codigo;
DROP TABLE uf_com_codigo;
