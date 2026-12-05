-- Execute uma vez após 08-contato-endereco-obrigatorios.sql, com a aplicação parada.
-- Interrompa o script em caso de erro.
USE gerenciador_ru;

CREATE TABLE endereco (
  id_endereco INT PRIMARY KEY AUTO_INCREMENT,
  id_municipio INT NOT NULL,
  logradouro VARCHAR(160) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  CONSTRAINT fk_endereco_municipio
    FOREIGN KEY (id_municipio) REFERENCES municipio (id_municipio) ON DELETE RESTRICT,
  CONSTRAINT ck_endereco_campos CHECK (TRIM(logradouro) <> '' AND TRIM(numero) <> '')
);

-- O ID do fornecedor serve apenas para associar cada endereço copiado ao seu registro original.
INSERT INTO endereco (id_endereco, id_municipio, logradouro, numero)
SELECT id_fornecedor, id_municipio, logradouro, numero
FROM fornecedor;

ALTER TABLE fornecedor ADD COLUMN id_endereco INT NULL AFTER telefone;

UPDATE fornecedor AS f
JOIN endereco AS e ON e.id_endereco = f.id_fornecedor
SET f.id_endereco = e.id_endereco
WHERE f.id_fornecedor > 0;

ALTER TABLE fornecedor
  DROP CHECK ck_fornecedor_contato_endereco,
  DROP FOREIGN KEY fk_fornecedor_municipio_obrigatorio,
  MODIFY COLUMN id_endereco INT NOT NULL,
  ADD CONSTRAINT uk_fornecedor_endereco UNIQUE (id_endereco),
  ADD CONSTRAINT fk_fornecedor_endereco
    FOREIGN KEY (id_endereco) REFERENCES endereco (id_endereco) ON DELETE RESTRICT,
  ADD CONSTRAINT ck_fornecedor_telefone CHECK (TRIM(telefone) <> ''),
  DROP COLUMN id_municipio,
  DROP COLUMN logradouro,
  DROP COLUMN numero;
