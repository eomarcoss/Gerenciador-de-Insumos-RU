USE gerenciador_ru;

SET @idFornecedor = 2;
SET @idMunicipio = 1;
SET @nome = 'Fornecedor de teste';
SET @email = 'fornecedor@example.com';
SET @telefone = '(27) 3000-0000';
SET @logradouro = 'Rua de teste';
SET @numero = '11';

START TRANSACTION;
UPDATE fornecedor AS f
JOIN endereco AS e ON e.idEndereco = f.idEndereco
SET f.nome = @nome, f.email = @email, f.telefone = @telefone,
    e.idMunicipio = @idMunicipio, e.logradouro = @logradouro, e.numero = @numero
WHERE f.idFornecedor = @idFornecedor;
SELECT f.idFornecedor, f.nome, f.telefone, e.logradouro, e.numero
FROM fornecedor AS f
JOIN endereco AS e ON e.idEndereco = f.idEndereco
WHERE f.idFornecedor = @idFornecedor;
ROLLBACK;
