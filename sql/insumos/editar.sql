USE gerenciador_ru;

SET @idInsumo = 1;
SET @nome = 'Insumo de teste';
SET @descricao = 'Descrição atualizada para demonstração';
SET @unidadeMedida = 'kg';

START TRANSACTION;
SELECT idInsumo, unidadeMedida
FROM insumo
WHERE idInsumo = @idInsumo
FOR UPDATE;

-- A unidade só pode mudar se o insumo ainda não tiver compras nem saídas.
SET @temHistorico = EXISTS (
  SELECT idInsumo FROM itemCompra WHERE idInsumo = @idInsumo
  UNION ALL
  SELECT idInsumo FROM itemSaidaEstoque WHERE idInsumo = @idInsumo
);

UPDATE insumo
SET nome = @nome, descricao = @descricao, unidadeMedida = @unidadeMedida
WHERE idInsumo = @idInsumo AND (unidadeMedida = @unidadeMedida OR @temHistorico = 0);
SELECT ROW_COUNT() AS registrosAlterados;
ROLLBACK;
