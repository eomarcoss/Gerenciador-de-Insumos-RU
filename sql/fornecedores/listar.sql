USE gerenciador_ru;

-- Use busca e UF vazias para listar todos.
SET @busca = '';
SET @uf = '';

SELECT f.idFornecedor AS id, f.nome, COALESCE(f.email, '') AS email, f.telefone,
       e.idMunicipio AS municipioId, m.nome AS municipio, u.sigla AS uf,
       e.logradouro, e.numero
FROM fornecedor AS f
JOIN endereco AS e ON e.idEndereco = f.idEndereco
JOIN municipio AS m ON m.idMunicipio = e.idMunicipio
JOIN uf AS u ON u.idUf = m.idUf
WHERE (LOCATE(@busca, f.nome) > 0 OR LOCATE(@busca, COALESCE(f.email, '')) > 0
       OR LOCATE(@busca, COALESCE(f.telefone, '')) > 0)
  AND (@uf = '' OR u.sigla = @uf)
ORDER BY f.idFornecedor;
