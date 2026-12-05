# Manual do Gerenciador de Insumos do RU

Este manual é para quem vai ler, testar ou apresentar o projeto pela primeira vez. Comece pelo exemplo de cadastro e, ao chegar na parte de banco de dados, acompanhe uma saída de estoque.

## 1. O que o sistema faz

O Restaurante Universitário pode **cadastrar insumos**, **manter os dados dos fornecedores** e **registrar compras e saídas de estoque**. A aba Insumos mostra o saldo de cada item. A aba Movimentações de estoque mostra o histórico em ordem decrescente de data e hora, com filtros por tipo. Os botões **Registrar compra** e **Registrar saída** aceitam vários insumos na mesma operação.

| Tecnologia | Papel no projeto |
| --- | --- |
| Node.js | Executa o servidor no computador. |
| TypeScript | Define os formatos dos dados e permite verificar os tipos antes de executar a versão compilada. |
| Express | Recebe os pedidos do navegador e encaminha cada endereço para a função correspondente. |
| EJS | Monta as páginas HTML no servidor com os dados da rota. |
| Bootstrap e CSS | Dão aparência às tabelas, aos formulários e às mensagens. |
| MySQL e `mysql2` | O MySQL armazena os registros e aplica as restrições das tabelas. O pacote `mysql2` permite ao Node executar SQL. |
| MySQL Workbench | Permite consultar os dados e visualizar o modelo entidade-relacionamento. |

## 2. Como rodar e conferir

1. Abra a pasta do projeto no VS Code. Rode `npm install` na primeira vez.
2. Prepare o schema, o usuário e o arquivo `.env` conforme o [README](README.md#2-crie-o-banco-no-mysql). O arquivo `.env` registra o host, a porta, o usuário, a senha e o nome do banco. Use a senha do usuário da aplicação e mantenha o arquivo fora do Git.
3. Rode `npm run dev` e abra [http://localhost:3000](http://localhost:3000). Se o PowerShell bloquear `npm.ps1`, use `npm.cmd run dev`. O terminal deve exibir `Conectado ao MySQL.`.
4. Para executar a versão compilada, rode `npm run build` e depois `npm start`. Encerre o servidor anterior com `Ctrl+C` antes de iniciar outro na mesma porta.

### Como ler o código pela primeira vez

Abra [o formulário de insumos](views/insumos/form.ejs), encontre os atributos `action` e `method`, e siga para a [rota de insumos](src/insumos/routes.ts). Depois, procure o método `criar` no [serviço](src/insumos/service.ts) e no [repositório MySQL](src/insumos/mysql-repository.ts).

```mermaid
flowchart LR
    A["Navegador e formulário HTML"] --> B["Rota Express"]
    B --> C["Serviço TypeScript"]
    C --> D["Repositório"]
    D --> E["MySQL"]
    B --> F["Template EJS"]
    F --> G["HTML exibido no navegador"]
```

A **rota** recebe os campos e decide qual resposta enviar. O **serviço** valida os dados e solicita a operação. O **repositório** consulta ou grava no MySQL. Cada **interface TypeScript** especifica as operações que o repositório deve oferecer.

## 3. Um cadastro do começo ao fim

Imagine que alguém cadastre **Lentilha** com unidade **kg**.

1. O navegador pede `GET /insumos/novo`. A rota usa o EJS para montar o formulário vazio.
2. Ao clicar em **Cadastrar insumo**, o formulário envia `POST /insumos` com `nome`, `descricao` e `unidadeMedida`.
3. A rota lê `requisicao.body` e chama `servico.criar`. O serviço lê os campos, remove espaços nas pontas e verifica nome, descrição e unidade. Um campo inválido faz o formulário reaparecer com status HTTP `422`, os valores digitados e a mensagem do campo.
4. Com dados válidos, o repositório executa um `INSERT` com parâmetros `?`. Os campos digitados são enviados como valores da consulta, separados do comando SQL. O MySQL gera o identificador do novo insumo e grava o registro na tabela `insumo`.
5. A rota responde com um redirecionamento `303` para `/insumos?status=criado`. O navegador faz um novo `GET`, e a listagem carrega os dados atualizados. Atualizar essa página repete a consulta, sem reenviar o cadastro.

Na busca, `GET /insumos?q=lentilha` leva o termo ao repositório. A edição usa `GET` para abrir o formulário preenchido e `POST` para gravar, ambos em `/insumos/:id/editar`. A exclusão usa o mesmo princípio em `/insumos/:id/excluir`. O primeiro acesso mostra a confirmação e o envio confirma a operação. Em `/fornecedores`, o fluxo é equivalente. Um identificador malformado gera `400`, e um registro ausente gera `404`.

## 4. As cinco tabelas e seus relacionamentos

Os registros ficam nas tabelas InnoDB do schema `gerenciador_ru`, no servidor MySQL. Reiniciar o Node encerra as conexões do aplicativo. Quando ele volta, consulta os mesmos registros no banco.

Uma **chave primária (PK)** identifica uma linha na própria tabela. Uma **chave estrangeira (FK)** aponta para uma linha de outra tabela. A constraint `fkCompraFornecedor` liga `compra.idFornecedor` a `fornecedor.idFornecedor`.

```mermaid
erDiagram
    fornecedor ||--o{ compra : fornece
    uf ||--o{ municipio : contem
    municipio ||--o{ endereco : localiza
    endereco ||--o| fornecedor : atende
    compra ||--o{ itemCompra : possui
    insumo ||--o{ itemCompra : aparece_em
    insumo ||--|| estoque : tem
    saidaEstoque ||--o{ itemSaidaEstoque : contem
    insumo ||--o{ itemSaidaEstoque : compoe
```

Cada compra pertence a um fornecedor, e cada fornecedor pode ter zero ou várias compras. A tabela `itemCompra` liga uma compra a um insumo e guarda a quantidade recebida. A tabela `itemSaidaEstoque` faz o mesmo para a quantidade retirada.

| Tabela | O que representa | Campos principais |
| --- | --- | --- |
| `insumo` | Produto utilizado no RU | `idInsumo` (PK), `nome`, `descricao`, `unidadeMedida` |
| `fornecedor` | Contato de quem fornece os produtos | `idFornecedor` (PK), `nome`, `email` (opcional), `telefone`, `idEndereco` (FK única) |
| `endereco` | Endereço de um fornecedor | `idEndereco` (PK), `idMunicipio` (FK), `logradouro`, `numero` |
| `municipio` | Cidade associada a uma UF | `idMunicipio` (PK), `idUf` (FK), `nome` |
| `uf` | Unidades federativas do Sudeste | `idUf` (PK), `sigla`, `nome` |
| `compra` | Compra feita de um fornecedor em uma data | `idCompra` (PK), `idFornecedor` (FK), `dataCompra` |
| `itemCompra` | Insumo recebido em uma compra | `idItemCompra` (PK), `idCompra` (FK), `idInsumo` (FK), `quantidade` |
| `saidaEstoque` | Registro da retirada | `idSaida` (PK), `dataSaida`, `observacao` |
| `itemSaidaEstoque` | Insumo retirado em uma saída | `idItemSaida` (PK), `idSaida` (FK), `idInsumo` (FK), `quantidade` |
| `estoque` | Saldo atual de um insumo | `idInsumo` (PK e FK), `quantidadeAtual` |
| `vw_movimentacaoEstoque` | Histórico de entradas e saídas | `idOperacao`, `idItem`, `idInsumo`, `tipo`, `quantidade`, `dataMovimentacao`, `observacao` |

Fornecedores e insumos podem ser excluídos mesmo com histórico. Nesses vínculos, `ON DELETE SET NULL` limpa a referência ao cadastro e preserva o registro da compra ou da saída com o nome e a unidade gravados. O saldo atual pertence ao cadastro e é removido com o insumo. A unidade de medida de um insumo com histórico continua protegida.

No Workbench, abra **Schemas → gerenciador_ru → Tables**. Use **Select Rows** no menu de contexto para abrir os registros. Para obter o diagrama do banco instalado, use **Database → Reverse Engineer**, selecione o schema `gerenciador_ru` e mantenha **Place imported objects on a diagram** marcado. Salve o modelo como `.mwb` pelo menu **File → Save**.

## 5. Como o estoque funciona

O saldo fica em `estoque`. Um insumo novo começa com saldo zero. Ao registrar uma compra ou saída, a aplicação grava a operação, seus itens e a alteração dos saldos na mesma transação.

Os formulários mostram o saldo ao lado do nome de cada insumo. Esse valor pode mudar até o envio. O servidor verifica o saldo atual antes de registrar a saída.

O serviço aceita quantidade positiva com até três casas decimais. Os valores `1,250` e `1.250` representam a mesma quantidade. O MySQL grava os itens em `DECIMAL(12,3)` e compara a quantidade solicitada com o saldo na atualização da tabela `estoque`.

### Como duas saídas simultâneas são tratadas

Considere um saldo de **10 kg** e duas pessoas tentando retirar **7 kg** ao mesmo tempo.

1. O repositório [de estoque MySQL](src/estoque/mysql-repository.ts) abre uma transação. O comando `SELECT ... FOR UPDATE` bloqueia a linha do insumo até a transação terminar.
2. A primeira solicitação consulta os 10 kg, grava a saída de 7 kg e confirma com `commit`. O saldo passa a 3 kg.
3. A segunda solicitação aguarda o bloqueio. Quando consegue prosseguir, consulta o saldo de 3 kg e recebe o erro de estoque insuficiente. O repositório usa `rollback` quando a operação falha.
4. A conexão volta para o conjunto de conexões reutilizáveis, chamado **pool**. O histórico mantém somente a saída confirmada.

## 6. Para que serve cada arquivo

### Inicialização, configuração e utilitários

| Arquivo | O que faz |
| --- | --- |
| [README.md](README.md) | Explica como instalar dependências, executar, compilar e configurar o projeto com MySQL. |
| [package.json](package.json) | Declara o nome do projeto, as dependências e os comandos `dev`, `build` e `start`. |
| [package-lock.json](package-lock.json) | Registra as versões resolvidas das dependências para reproduzir a instalação. O npm mantém esse arquivo. |
| [tsconfig.json](tsconfig.json) | Configura a compilação de `src/` para `dist/` e as verificações de tipos. Os imports usam `.js`, a extensão dos arquivos que o Node executa depois da compilação. |
| [.gitignore](.gitignore) | Exclui do controle de versão arquivos locais como `.env`, `node_modules/` e `dist/`. |
| [.env.example](.env.example) | Modelo sem senha para configurar a conexão local com o MySQL. |
| [src/server.ts](src/server.ts) | É a entrada do programa. Valida a porta, prepara os dados, inicia o servidor e encerra a conexão do banco ao parar. |
| [src/app.ts](src/app.ts) | Monta o Express, configura o EJS, publica arquivos estáticos, conecta as três rotas às suas URLs e trata erros gerais. Também fornece aos templates a formatação de data e quantidade. |
| [src/database.ts](src/database.ts) | Cria o pool MySQL, confere a conexão com `SELECT 1` e entrega os repositórios SQL. |
| [src/repositories.ts](src/repositories.ts) | Reúne os três contratos em `Repositorios`. |
| [src/shared/forms.ts](src/shared/forms.ts) | Lê campos de texto e interpreta identificadores positivos. |
| [src/shared/errors.ts](src/shared/errors.ts) | Define `ApplicationError`, com mensagem e status HTTP, e `ValidationError`, que identifica os campos inválidos. |

### Insumos

| Arquivo | O que faz |
| --- | --- |
| [src/insumos/insumo.ts](src/insumos/insumo.ts) | Define as unidades permitidas, os campos de entrada, os registros com ID e saldo e as operações do repositório. |
| [src/insumos/routes.ts](src/insumos/routes.ts) | Recebe listagem, pesquisa, cadastro, edição e exclusão. Renderiza os formulários e redireciona após salvar. |
| [src/insumos/service.ts](src/insumos/service.ts) | Valida nome, unidade de medida e descrição. Solicita as operações ao repositório e trata registros ausentes. |
| [src/insumos/mysql-repository.ts](src/insumos/mysql-repository.ts) | Faz o CRUD na tabela `insumo` com SQL parametrizado. Usa uma transação na edição para conferir vínculos antes de trocar a unidade e traduz a recusa de exclusão dada pela chave estrangeira. |

### Fornecedores

| Arquivo | O que faz |
| --- | --- |
| [src/fornecedores/fornecedor.ts](src/fornecedores/fornecedor.ts) | Define nome, e-mail, telefone, identificador e o contrato do repositório. |
| [src/fornecedores/routes.ts](src/fornecedores/routes.ts) | Recebe os formulários de fornecedor, mostra a confirmação de exclusão e devolve mensagens. |
| [src/fornecedores/service.ts](src/fornecedores/service.ts) | Valida os campos de contato e endereço e confere se o município pertence à UF selecionada. Trata fornecedores inexistentes. |
| [src/fornecedores/mysql-repository.ts](src/fornecedores/mysql-repository.ts) | Consulta fornecedor e endereço, grava ou exclui os dois em uma transação e traduz a recusa de exclusão por compras vinculadas. |

### Movimentações de estoque

| Arquivo | O que faz |
| --- | --- |
| [src/estoque/movimentacao.ts](src/estoque/movimentacao.ts) | Define entrada, saída e movimentações com data, ID e dados do insumo. Inclui o contrato do repositório. |
| [src/estoque/routes.ts](src/estoque/routes.ts) | Mostra o histórico em `/movimentacoes` e oferece os formulários em `/movimentacoes/compra` e `/movimentacoes/saida`. |
| [src/estoque/service.ts](src/estoque/service.ts) | Valida o ID do insumo, o tipo, a quantidade e a observação antes de solicitar o registro. |
| [src/estoque/mysql-repository.ts](src/estoque/mysql-repository.ts) | Consulta a view do histórico e registra as operações com transação e bloqueio por insumo. |

### Telas e arquivos do navegador

O EJS usa `<% ... %>` para comandos como condições e laços. A marca `<%= ... %>` exibe valores com escape de HTML. Neste projeto, `<%- include(...) %>` insere trechos HTML de templates compartilhados.

| Arquivo | O que faz |
| --- | --- |
| [views/partials/header.ejs](views/partials/header.ejs) | Abre o HTML, carrega os estilos e monta a navegação com a aba ativa. |
| [views/partials/footer.ejs](views/partials/footer.ejs) | Fecha o conteúdo principal e o documento HTML. |
| [views/partials/form-errors.ejs](views/partials/form-errors.ejs) | Lista os erros dos campos com links para o local correspondente no formulário. |
| [views/insumos/index.ejs](views/insumos/index.ejs) | Mostra a pesquisa e a tabela de insumos com o saldo de cada item. |
| [views/insumos/form.ejs](views/insumos/form.ejs) | Renderiza os campos de cadastro e edição. |
| [views/insumos/delete.ejs](views/insumos/delete.ejs) | Mostra o insumo selecionado, a confirmação e uma eventual mensagem de vínculo. |
| [views/fornecedores/index.ejs](views/fornecedores/index.ejs) | Mostra a pesquisa, o filtro por UF e a lista de fornecedores com contatos e município. |
| [views/fornecedores/form.ejs](views/fornecedores/form.ejs) | Renderiza os campos de contato e endereço com seleção de município por UF. |
| [views/fornecedores/delete.ejs](views/fornecedores/delete.ejs) | Mostra a confirmação e uma eventual mensagem sobre compras vinculadas. |
| [views/estoque/index.ejs](views/estoque/index.ejs) | Exibe os filtros e o histórico com data, hora, tipo e quantidade movimentada. |
| [views/estoque/form.ejs](views/estoque/form.ejs) | Exibe o formulário de compra ou saída, com várias linhas de insumos e quantidades. |
| [views/error.ejs](views/error.ejs) | Exibe erros de página ou operação e dá acesso de volta à listagem. |
| [public/app.css](public/app.css) | Define cores, tipografia, espaçamento e comportamento das telas em diferentes larguras. |
| [public/estoque.js](public/estoque.js) | Adiciona e remove linhas de insumo no formulário. |

### Scripts SQL

| Arquivo | O que faz |
| --- | --- |
| [sql/01-criar-banco.sql](sql/01-criar-banco.sql) | É o **DDL**. Define o schema, as tabelas, as chaves, as unidades, os tipos de movimentação e as restrições de quantidade. |
| [sql/02-inserir-localidades.sql](sql/02-inserir-localidades.sql) | Cadastra as quatro UFs e os 1.668 municípios do Sudeste. |
| [sql/03-inserir-dados-demonstracao.sql](sql/03-inserir-dados-demonstracao.sql) | Cadastra fornecedores, insumos, compras e saídas de demonstração e inicializa os saldos. |
| [sql/insumos](sql/insumos), [sql/fornecedores](sql/fornecedores) e [sql/movimentacoes](sql/movimentacoes) | Exemplos de SQL separados por aba e por operação. |

Rode `npm run build` para compilar e verificar os tipos do projeto.

## 7. Roteiro para apresentar em sala

1. **Comece pela necessidade do RU.** Mostre as três abas e cite um exemplo de cada operação. Use um insumo novo para trabalhar com saldo zero.
2. **Cadastre e pesquise um insumo.** Abra o formulário, a rota, o serviço e o repositório. Identifique o `INSERT` que gravou o produto e o `SELECT` que o mostrou na listagem.
3. **Abra o diagrama no Workbench.** Mostre como `compra` aponta para o fornecedor, como `itemCompra` liga a compra ao insumo e como o histórico aponta para o mesmo insumo.
4. **Demonstre a regra de estoque.** Registre 10 kg de entrada, retire 3 kg e mostre os 7 kg de saldo. Tente retirar 8 kg e confira que o saldo e o histórico permanecem iguais.
5. **Demonstre a integridade dos dados.** Exclua o insumo movimentado e mostre que as entradas e saídas continuam no histórico. Cadastre um fornecedor independente e demonstre a edição e a exclusão.
6. **Mostre onde os dados ficaram.** No Workbench, consulte o insumo criado e suas movimentações. Reinicie o servidor Node e reabra a aplicação para mostrar a persistência.

### Perguntas que o grupo pode treinar

| Pergunta | Resposta esperada |
| --- | --- |
| Por que usar o repositório? | As rotas cuidam do HTTP, os serviços validam os dados e os repositórios concentram o acesso ao MySQL. |
| Como a página é montada? | A rota reúne os dados e manda o EJS renderizar um template. O navegador recebe HTML. |
| Por que existem `compra` e `itemCompra`? | O fornecedor e a data pertencem à compra. O insumo e a quantidade pertencem a cada item. Uma compra pode conter vários itens. |
| Onde fica o saldo? | Na tabela `estoque`. A compra soma a quantidade recebida e a saída subtrai a quantidade retirada. |
| Quem impede a saída excessiva? | O backend confere o saldo na mesma transação que registra a saída. O bloqueio impede que duas solicitações usem o mesmo saldo ao mesmo tempo. |
| O que acontece com o histórico após excluir um cadastro? | O vínculo ao cadastro fica nulo, e compras e saídas mantêm os nomes, unidades e quantidades registrados. |
| Qual a diferença entre DDL, DML e DQL? | DDL define a estrutura com `CREATE`. DML grava alterações com `INSERT`, `UPDATE` e `DELETE`. DQL consulta os registros com `SELECT`. |
