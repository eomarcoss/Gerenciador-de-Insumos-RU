USE gerenciador_ru;

-- Busca vazia lista todos os insumos e seus saldos.
SET @busca = '';
SELECT i.idInsumo AS id, i.nome, COALESCE(i.descricao, '') AS descricao,
       i.unidadeMedida, e.quantidadeAtual AS quantidadeDisponivel
FROM insumo AS i
JOIN estoque AS e ON e.idInsumo = i.idInsumo
WHERE LOCATE(@busca, i.nome) > 0 OR LOCATE(@busca, COALESCE(i.descricao, '')) > 0
ORDER BY i.nome, i.idInsumo;
