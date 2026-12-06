USE gerenciador_ru;

-- Usada para abrir os formulários de edição e exclusão.
SET @idFornecedor = 2;
SELECT f.idFornecedor AS id, f.nome, COALESCE(f.email, '') AS email, f.telefone,
       e.idMunicipio AS municipioId, m.nome AS municipio, u.sigla AS uf,
       e.logradouro, e.numero
FROM fornecedor AS f
JOIN endereco AS e ON e.idEndereco = f.idEndereco
JOIN municipio AS m ON m.idMunicipio = e.idMunicipio
JOIN uf AS u ON u.idUf = m.idUf
WHERE f.idFornecedor = @idFornecedor;
