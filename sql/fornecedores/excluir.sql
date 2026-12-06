USE gerenciador_ru;

SET @idFornecedor = 2;
SET @idEndereco = NULL;

START TRANSACTION;
SELECT idEndereco INTO @idEndereco
FROM fornecedor
WHERE idFornecedor = @idFornecedor
FOR UPDATE;

-- As compras guardam o nome do fornecedor mesmo após excluir o cadastro.
DELETE FROM fornecedor WHERE idFornecedor = @idFornecedor;
DELETE FROM endereco WHERE idEndereco = @idEndereco;
ROLLBACK;
