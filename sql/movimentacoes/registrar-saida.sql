USE gerenciador_ru;

-- Exemplo com dois itens. O backend repete as operações para todos os itens do formulário.
SET @observacao = 'Preparo do almoço';
SET @idInsumo1 = 1;
SET @idInsumo2 = 7;
SET @quantidade1 = 1.500;
SET @quantidade2 = 1.000;

START TRANSACTION;
SELECT idInsumo, nome, unidadeMedida
FROM insumo
WHERE idInsumo IN (@idInsumo1, @idInsumo2)
ORDER BY idInsumo
FOR UPDATE;

SELECT idInsumo, quantidadeAtual
FROM estoque
WHERE idInsumo IN (@idInsumo1, @idInsumo2)
ORDER BY idInsumo
FOR UPDATE;

SET @registrar = @quantidade1 > 0 AND @quantidade2 > 0 AND (
  SELECT COUNT(*) = 2 FROM estoque WHERE idInsumo IN (@idInsumo1, @idInsumo2)
);
SET @registrar = @registrar AND (
      SELECT COUNT(*) = 2 FROM estoque
      WHERE (idInsumo = @idInsumo1 AND quantidadeAtual >= @quantidade1)
         OR (idInsumo = @idInsumo2 AND quantidadeAtual >= @quantidade2)
    );

INSERT INTO saidaEstoque (observacao)
SELECT @observacao WHERE @registrar;
SET @idOperacao = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);

UPDATE estoque
SET quantidadeAtual = quantidadeAtual - @quantidade1
WHERE idInsumo = @idInsumo1 AND @idOperacao IS NOT NULL AND quantidadeAtual >= @quantidade1;

UPDATE estoque
SET quantidadeAtual = quantidadeAtual - @quantidade2
WHERE idInsumo = @idInsumo2 AND @idOperacao IS NOT NULL AND quantidadeAtual >= @quantidade2;

INSERT INTO itemSaidaEstoque (idSaida, idInsumo, nomeInsumo, unidadeMedida, quantidade)
SELECT @idOperacao, idInsumo, nome, unidadeMedida,
       CASE WHEN idInsumo = @idInsumo1 THEN @quantidade1 ELSE @quantidade2 END
FROM insumo
WHERE idInsumo IN (@idInsumo1, @idInsumo2) AND @idOperacao IS NOT NULL;

SELECT @idOperacao AS idSaida, ROW_COUNT() AS itensRegistrados;
ROLLBACK;
