USE gerenciador_ru;

-- Use NULL para todas, ENTRADA para compras ou SAIDA para retiradas.
SET @tipo = NULL;
SELECT m.idOperacao AS operacaoId, m.tipo, m.quantidade, m.dataMovimentacao AS data,
       COALESCE(m.observacao, '') AS observacao, m.nomeInsumo, m.unidadeMedida
FROM vw_movimentacaoEstoque AS m
WHERE @tipo IS NULL OR m.tipo = @tipo
ORDER BY m.dataMovimentacao DESC, m.tipo, m.idOperacao DESC, m.idItem;
