-- Use no modelo antigo, após 05-dados-localidades-sudeste.sql e antes de 08.
-- Cada fornecedor sem município recebe uma das UFs em rodízio, com fornecedores e municípios sorteados.
USE gerenciador_ru;

START TRANSACTION;

WITH fornecedores_sorteados AS (
  SELECT id_fornecedor, ROW_NUMBER() OVER (ORDER BY RAND(), id_fornecedor) - 1 AS posicao
  FROM fornecedor
  WHERE id_municipio IS NULL
),
ufs_disponiveis AS (
  SELECT id_uf, ROW_NUMBER() OVER (ORDER BY id_uf) - 1 AS posicao,
         COUNT(*) OVER () AS total
  FROM (SELECT DISTINCT id_uf FROM municipio) AS ufs
),
municipios_sorteados AS (
  SELECT id_municipio, id_uf,
         ROW_NUMBER() OVER (PARTITION BY id_uf ORDER BY RAND(), id_municipio) - 1 AS posicao,
         COUNT(*) OVER (PARTITION BY id_uf) AS total
  FROM municipio
)
UPDATE fornecedor AS f
JOIN fornecedores_sorteados AS s ON s.id_fornecedor = f.id_fornecedor
JOIN ufs_disponiveis AS u ON u.posicao = MOD(s.posicao, u.total)
JOIN municipios_sorteados AS m ON m.id_uf = u.id_uf
  AND m.posicao = MOD(s.posicao DIV u.total, m.total)
SET f.id_municipio = m.id_municipio
WHERE f.id_municipio IS NULL;

SELECT ROW_COUNT() AS fornecedores_atualizados;

COMMIT;
