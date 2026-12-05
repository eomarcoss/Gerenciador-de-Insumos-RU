USE gerenciador_ru;

-- Usada para abrir a edição e a confirmação de exclusão.
SET @idInsumo = 1;
SELECT i.idInsumo AS id, i.nome, COALESCE(i.descricao, '') AS descricao, i.unidadeMedida
FROM insumo AS i
WHERE i.idInsumo = @idInsumo;
