USE gerenciador_ru;

-- A aplicação confere se o município selecionado pertence à UF informada.
SET @idMunicipio = 1;
SELECT m.idMunicipio AS id, m.nome, u.sigla AS uf
FROM municipio AS m
JOIN uf AS u ON u.idUf = m.idUf
WHERE m.idMunicipio = @idMunicipio;
