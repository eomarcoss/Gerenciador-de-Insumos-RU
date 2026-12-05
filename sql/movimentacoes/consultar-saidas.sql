USE gerenciador_ru;

-- Consulta para conferência das retiradas agrupadas por registro.
SELECT s.idSaida, s.dataSaida, i.nomeInsumo, i.unidadeMedida, i.quantidade, s.observacao
FROM saidaEstoque AS s
JOIN itemSaidaEstoque AS i ON i.idSaida = s.idSaida
ORDER BY s.idSaida, i.idItemSaida;
