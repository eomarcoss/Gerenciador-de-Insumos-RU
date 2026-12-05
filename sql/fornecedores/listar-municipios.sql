USE gerenciador_ru;

SET @uf = 'ES';
SELECT m.idMunicipio AS id, m.nome, u.sigla AS uf
FROM municipio AS m
JOIN uf AS u ON u.idUf = m.idUf
WHERE u.sigla = @uf
ORDER BY m.nome, m.idMunicipio;
