# Gerenciador de Insumos do RU

Sistema para cadastrar insumos e fornecedores e registrar compras e saídas de estoque.

## 1. Baixe o projeto

Você precisa do **Node.js 22.9 ou superior** e do **MySQL Server 8.0** rodando no computador. Use o MySQL Workbench para executar os scripts SQL.

```powershell
git clone https://github.com/eomarcoss/Gerenciador-de-Insumos-RU.git
cd Gerenciador-de-Insumos-RU
npm ci
```

## 2. Crie o banco no MySQL

No Workbench, abra uma conexão com o MySQL local usando uma conta administradora. Abra e execute cada arquivo inteiro, nesta ordem.

1. [sql/01-criar-banco.sql](sql/01-criar-banco.sql) cria o banco `gerenciador_ru`, as tabelas e a view do histórico.
2. [sql/02-inserir-localidades.sql](sql/02-inserir-localidades.sql) carrega os estados e municípios do Sudeste usados no cadastro de fornecedores.
3. [sql/03-inserir-dados-demonstracao.sql](sql/03-inserir-dados-demonstracao.sql) carrega exemplos para testar as telas. Este passo é opcional.

Na mesma conexão administrativa, crie o usuário da aplicação. Troque `EscolhaUmaSenhaForte123!` pela senha que você quer usar.

```sql
CREATE USER 'ru_app'@'127.0.0.1' IDENTIFIED BY 'EscolhaUmaSenhaForte123!';
GRANT SELECT, INSERT, UPDATE, DELETE ON gerenciador_ru.* TO 'ru_app'@'127.0.0.1';
```

## 3. Configure e rode

Na pasta do projeto, copie o arquivo de configuração.

```powershell
Copy-Item .env.example .env
```

Abra o `.env` e preencha `DB_PASSWORD` com a senha escolhida no MySQL. Os valores padrão usam `127.0.0.1`, porta `3306`, usuário `ru_app` e banco `gerenciador_ru`. Se o MySQL estiver em outra porta, ajuste `DB_PORT`.

```powershell
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). No PowerShell, se `npm.ps1` estiver bloqueado, use `npm.cmd ci` e `npm.cmd run dev`.
