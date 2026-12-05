USE gerenciador_ru;

-- Consulta para conferência dos itens e do fornecedor registrado na compra.
SELECT c.idCompra, c.dataCompra, c.nomeFornecedor, ic.nomeInsumo, ic.unidadeMedida, ic.quantidade
FROM compra AS c
JOIN itemCompra AS ic ON ic.idCompra = c.idCompra
ORDER BY c.idCompra, ic.idItemCompra;
