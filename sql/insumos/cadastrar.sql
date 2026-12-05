USE gerenciador_ru;

SET @nome = 'Arroz integral de teste';
SET @descricao = 'Insumo usado para demonstrar o cadastro';
SET @unidadeMedida = 'kg';

START TRANSACTION;
INSERT INTO insumo (nome, descricao, unidadeMedida)
VALUES (@nome, @descricao, @unidadeMedida);
SET @idInsumo = LAST_INSERT_ID();

INSERT INTO estoque (idInsumo) VALUES (@idInsumo);
SELECT @idInsumo AS idInsumo, quantidadeAtual
FROM estoque
WHERE idInsumo = @idInsumo;
ROLLBACK;
