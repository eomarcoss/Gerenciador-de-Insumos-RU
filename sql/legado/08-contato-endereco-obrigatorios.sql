-- Execute uma vez após carregar as localidades e completar os endereços existentes.
USE gerenciador_ru;
SET NAMES utf8mb4;

-- Preenche somente lacunas nos fornecedores originais dos dados de demonstração.
UPDATE fornecedor
SET telefone = IF(COALESCE(TRIM(telefone), '') = '', CONCAT('(00) 0000-', LPAD(id_fornecedor, 4, '0')), telefone),
    logradouro = IF(COALESCE(TRIM(logradouro), '') = '', 'Rua de Demonstração', logradouro),
    numero = IF(COALESCE(TRIM(numero), '') = '', CAST(id_fornecedor AS CHAR), numero)
WHERE id_fornecedor BETWEEN 1 AND 100
  AND nome = CONCAT('Fornecedor de demonstração ', LPAD(id_fornecedor, 3, '0'))
  AND email = CONCAT('fornecedor', LPAD(id_fornecedor, 3, '0'), '@ru.example')
  AND (COALESCE(TRIM(telefone), '') = '' OR COALESCE(TRIM(logradouro), '') = '' OR COALESCE(TRIM(numero), '') = '');

ALTER TABLE fornecedor
  DROP FOREIGN KEY fk_fornecedor_id_municipio,
  MODIFY COLUMN telefone VARCHAR(30) NOT NULL,
  MODIFY COLUMN id_municipio INT NOT NULL,
  MODIFY COLUMN logradouro VARCHAR(160) NOT NULL,
  MODIFY COLUMN numero VARCHAR(20) NOT NULL,
  ADD CONSTRAINT fk_fornecedor_municipio_obrigatorio
    FOREIGN KEY (id_municipio) REFERENCES municipio (id_municipio) ON DELETE RESTRICT,
  ADD CONSTRAINT ck_fornecedor_contato_endereco CHECK (
    TRIM(telefone) <> '' AND TRIM(logradouro) <> '' AND TRIM(numero) <> ''
  );
