USE gerenciador_ru;

SET @idMunicipio = 1;
SET @logradouro = 'Rua de teste';
SET @numero = '10';
SET @nome = 'Fornecedor de teste';
SET @email = 'fornecedor@example.com';
SET @telefone = '(27) 3000-0000';

START TRANSACTION;
INSERT INTO endereco (idMunicipio, logradouro, numero)
VALUES (@idMunicipio, @logradouro, @numero);
SET @idEndereco = LAST_INSERT_ID();

INSERT INTO fornecedor (nome, email, telefone, idEndereco)
VALUES (@nome, @email, @telefone, @idEndereco);
SELECT LAST_INSERT_ID() AS idFornecedor;
ROLLBACK;
