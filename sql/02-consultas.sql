-- Consultas para conferir os dados e os relacionamentos no MySQL.
USE gerenciador_ru;

-- Fornecedores com município, UF e endereço.
SELECT f.idFornecedor, f.nome, f.email, f.telefone, m.nome AS municipio, u.sigla AS uf,
       e.logradouro, e.numero
FROM fornecedor AS f
JOIN endereco AS e ON e.idEndereco = f.idEndereco
JOIN municipio AS m ON m.idMunicipio = e.idMunicipio
JOIN uf AS u ON u.idUf = m.idUf
ORDER BY f.nome, f.idFornecedor;

-- Saldo por insumo, incluindo os que ainda não têm movimentações.
SELECT i.idInsumo, i.nome, i.unidadeMedida,
       COALESCE(SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.quantidade
                         ELSE -m.quantidade END), 0) AS saldo
FROM insumo AS i
LEFT JOIN movimentacaoEstoque AS m ON m.idInsumo = i.idInsumo
GROUP BY i.idInsumo, i.nome, i.unidadeMedida
ORDER BY i.nome ASC, i.idInsumo ASC;

-- Histórico de entradas e saídas.
SELECT m.idMovimentacao, i.nome AS insumo, m.tipo, m.quantidade,
       i.unidadeMedida, m.dataMovimentacao AS dataUtc, m.observacao
FROM movimentacaoEstoque AS m
JOIN insumo AS i ON i.idInsumo = m.idInsumo
ORDER BY m.dataMovimentacao DESC, m.idMovimentacao DESC;

-- Itens de compra com os respectivos fornecedores e insumos.
SELECT c.idCompra, c.dataCompra, f.nome AS fornecedor,
       i.nome AS insumo, ic.quantidade, ic.precoUnitario
FROM itemCompra AS ic
JOIN compra AS c ON c.idCompra = ic.idCompra
JOIN fornecedor AS f ON f.idFornecedor = c.idFornecedor
JOIN insumo AS i ON i.idInsumo = ic.idInsumo
ORDER BY c.idCompra, ic.idItemCompra;
