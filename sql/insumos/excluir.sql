USE gerenciador_ru;

SET @idInsumo = 1;
START TRANSACTION;

-- O saldo é excluído junto com o insumo. Os itens históricos permanecem.
DELETE FROM insumo WHERE idInsumo = @idInsumo;
SELECT ROW_COUNT() AS insumosExcluidos;
ROLLBACK;
