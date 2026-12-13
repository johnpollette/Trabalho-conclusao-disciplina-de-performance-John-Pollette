# E-commerce Performance Lab API

API REST local para aulas de testes de performance com k6 e JMeter. A aplicação usa Node.js, Express e armazenamento exclusivamente em memória; não depende de banco de dados nem de serviços externos. Os dados iniciais são criados novamente a cada inicialização.

## Requisitos e instalação

- Node.js 18 ou superior e npm.

Na pasta do projeto:

```bash
npm install
npm start
```

O serviço inicia em `http://localhost:3000`. Para desenvolvimento com reinício automático: `npm run dev`.

## Usuário de demonstração e autenticação

Credenciais: `admin@ecommerce.local` / `123456`.

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ecommerce.local","password":"123456"}'
```

A resposta inclui `token` e `user`. Envie o token nas rotas protegidas usando `Authorization: Bearer <token>`. Também é possível criar uma conta com `POST /auth/register`.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | `/status` | Público |
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público |
| GET | `/auth/me` | JWT |
| GET, POST | `/categories` | POST exige JWT |
| GET | `/categories/:id` | Público |
| GET, POST | `/products` | POST exige JWT |
| GET, PATCH, DELETE | `/products/:id` | PATCH/DELETE exigem JWT |
| GET | `/products/:id/stock` | Público |
| GET | `/search/products` | Público |
| GET, DELETE | `/cart` | JWT |
| POST | `/cart/items` | JWT |
| PATCH, DELETE | `/cart/items/:productId` | JWT |
| GET, POST | `/orders` | JWT |
| GET | `/orders/:id` | JWT |
| PATCH | `/orders/:id/status` | JWT |
| GET, PATCH | `/users/me` | JWT |

As listas de produtos aceitam `category`, `minPrice`, `maxPrice`, `search`, `page` e `limit`. A busca aceita `q`, `category`, `minPrice`, `maxPrice`, `page` e `limit`. `GET /orders` aceita filtro `status`.

## Exemplos

```bash
curl 'http://localhost:3000/products?category=Computers&minPrice=500&maxPrice=5000&page=1&limit=10'
curl 'http://localhost:3000/search/products?q=notebook&category=Computers&minPrice=1000&maxPrice=5000'
curl http://localhost:3000/status
curl http://localhost:3000/cart -H 'Authorization: Bearer SEU_TOKEN'
curl -X POST http://localhost:3000/cart/items -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"productId":10,"quantity":2}'
curl -X POST http://localhost:3000/orders -H 'Authorization: Bearer SEU_TOKEN'
```

Exemplo de resposta paginada: `{"items":[{"id":1,"name":"Notebook Pro 15 1","categoryId":1,"price":49.9,"stock":20,"createdAt":"..."}],"page":1,"limit":10,"total":100,"totalPages":10}`. Um pedido contém `id`, `userId`, `items`, `total`, `status` e `createdAt`.

## Swagger / OpenAPI

Abra [http://localhost:3000/api-docs](http://localhost:3000/api-docs). A especificação JSON fica em `/api-docs/openapi.json`. No Swagger UI, use **Authorize** e informe o JWT para explorar rotas protegidas.



## Testes de performance com k6
## Autor: John Pollette

Os testes k6 estão separados do servidor. Inicie a API com `npm start` e, em outro terminal, execute cada modelo separadamente:

```powershell
k6 run .\tests\k6\performanceJP.closed.js
k6 run .\tests\k6\performanceJP.open.js
```

O fluxo HTTP compartilhado está em `tests/k6/performanceJP.scenario.js`; os arquivos `performanceJP.closed.js` e `performanceJP.open.js` configuram modelos de carga diferentes e reutilizam esse fluxo. `tests/k6/performanceJP.test.js` é a versão inicial do teste; para executar os cenários atualizados, use os dois comandos acima.

### Conceitos solicitados no trabalho

| Conceito | Onde foi aplicado |
|---|---|
| Ramp-up e ramp-down | `performanceJP.closed.js` usa `ramping-vus`: começa com 1 VU, sobe para 10, mantém a carga e reduz até 0. `performanceJP.open.js` usa `ramping-arrival-rate`: aumenta a taxa de chegada de iterações de 5 para 10 e depois 20 por segundo, antes de reduzi-la. |
| Think Time (`sleep`) | `performanceJP.scenario.js` executa `sleep(1)` ao fim de cada iteração para simular o tempo de espera do usuário. |
| Checks | `performanceJP.scenario.js` usa `check()` para validar o login (`200`), o status (`200`), o cadastro (`201`) e o acesso autenticado (`200`). |
| Thresholds | Os dois modelos verificam duração média de até `400 ms`, taxa de erros de aplicação de até `1%` e taxa de falha no cadastro de até `1%`. |
| Dados dinâmicos e únicos | O cadastro combina o nome sorteado com `__VU`, `__ITER` e `Date.now()` para gerar nome e e-mail diferentes em cada iteração. |
| Reaproveitamento de dados de outra request | `setup()` faz login e retorna o token. O cenário recebe esse dado e o envia no header `Authorization: Bearer` ao consultar `/auth/me`. |
| Variáveis de ambiente | `BASE_URL` configura o endereço da API. `AUTH_EMAIL` e `AUTH_PASSWORD` permitem substituir as credenciais usadas no login. Os valores padrão apontam para a API local e o usuário de demonstração. |
| Massa de dados externa / Data Driven Test | `performanceJP.scenario.js` carrega `fixtures/massaDeDadosUsuarios.json` com `SharedArray` e seleciona um nome e uma senha para os cadastros. |
| Função `setup` | Executa o login uma vez antes das iterações e disponibiliza o token aos VUs. |
| Métricas customizadas | O cenário cria `Trend` para a duração do cadastro, `Counter` para contar cadastros e `Rate` para medir erros e falhas de cadastro. |
| Modelo fechado | `performanceJP.closed.js` usa `ramping-vus`: a carga é controlada pelo número de usuários virtuais. |
| Modelo aberto | `performanceJP.open.js` usa `ramping-arrival-rate`: a carga é controlada pela taxa de chegada de iterações, independentemente do tempo de resposta. |
| Modularização | A lógica de login e requisições fica separada da configuração de carga. Os dois arquivos de execução importam o fluxo comum de `performanceJP.scenario.js`. |

Para apontar os testes a outro endereço, defina `BASE_URL` antes de executar. Exemplo no PowerShell:

```powershell
$env:BASE_URL = "http://localhost:3000"
$env:AUTH_EMAIL = "admin@ecommerce.local"
$env:AUTH_PASSWORD = "123456"
k6 run .\tests\k6\performanceJP.closed.js
```

### Bônus: endpoints com degradação

`tests/k6/bonus.test.js` aplica carga aberta em `GET /products`, `GET /search/products` e `GET /orders`. Os dois primeiros têm thresholds de duração média de `400 ms`; o terceiro monitora erros de aplicação acima do limite de `1%`. Execute com `k6 run .\tests\k6\bonus.test.js`. Os resultados dependem da taxa efetivamente atingida e da aleatoriedade dos erros; registre o resumo do k6 como evidência, em vez de considerar a configuração do teste, por si só, uma medição.

## Testes automatizados

```bash
npm test -- --runTestsByPath tests/k6/api.test.js
```

Os testes de API usam Jest e Supertest. Os cenários de carga usam k6 e devem ser executados com os comandos da seção anterior.
