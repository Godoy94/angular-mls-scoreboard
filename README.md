# MLS Scoreboard ⚽

Painel da Major League Soccer (MLS) construído com **Angular 22** e dados reais da API pública de futebol da [ESPN](https://www.espn.com.br/futebol/). Acompanhe jogos e placares, consulte outras datas, veja a classificação separada por Conferência Leste e Oeste com saldo de gols e zonas dos playoffs, filtre por franquia e escolha sua franquia favorita.

![Preview](docs/screenshot.png)

## Funcionalidades

- ⚽ Jogos com placar, situação (agendado, ao vivo com tempo de jogo, encerrado), data e horário de Brasília, estádio e cidade
- 📅 Consulta de jogos por data e botão para voltar à rodada atual
- 🔁 Fora de temporada, quando a rodada atual vem vazia, exibe os jogos mais recentes da temporada com um aviso
- 🔎 Filtros por franquia, situação (ao vivo, encerrados, agendados) e busca por franquia, estádio ou cidade
- 📊 Resumo com jogos carregados, jogos ao vivo, encerrados e total de gols
- 🏆 Página de classificação separada por **Conferência Leste** e **Conferência Oeste**: posição, pontos, jogos, vitórias, empates, derrotas, gols pró/contra, saldo e aproveitamento, com zonas de playoffs da MLS Cup (1º ao 7º de cada conferência) e Wild Card (8º e 9º), líderes de cada conferência, melhor ataque e defesa, filtro por conferência e seleção de temporada
- ♥ Franquia favorita salva no `localStorage`, destacada nos jogos e na tabela, com resumo de posição na conferência, pontos e desempenho
- ⏳ Estados de carregamento, erro com "Tentar novamente" e estados vazios
- 📱 Layout responsivo e acessível

## APIs utilizadas

- `GET https://site.web.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard` — rodada atual
- `GET https://site.web.api.espn.com/apis/site/v2/sports/soccer/usa.1/scoreboard?dates=AAAAMMDD` — jogos de uma data (ou `dates=AAAA` para a temporada)
- `GET https://site.web.api.espn.com/apis/v2/sports/soccer/usa.1/standings` — classificação por conferência (aceita `season=AAAA`)

Nenhuma chave de API é necessária.

> Observação: na entressafra, a ESPN rotula a classificação padrão com o ano da próxima temporada (por exemplo, "2027 MLS" em dezembro de 2026), embora a tabela ainda seja a da temporada anterior. Quando o ano informado é futuro e todas as franquias já disputaram a temporada completa, o painel exibe o ano anterior.

## Stack tecnológica

- **Angular 22.3.4** (componentes standalone, Signals, `computed`, `@if`/`@for`, `inject()`, rotas com lazy loading)
- **TypeScript** em modo estrito, **SCSS** e **Reactive Forms**
- **HttpClient** (`provideHttpClient()`)
- **ESLint** (`angular-eslint`)
- **Vitest + jsdom** com HTTP mockado via `provideHttpClientTesting()`
- **GitHub Actions** com Node 22 (lint, testes e build)

## Estrutura de pastas

```
src/app/
├── models/                  # Tipos das respostas da ESPN, jogos, conferências e franquia favorita
├── pages/
│   ├── matches-page/        # Jogos, placares, filtros por data/franquia/situação e resumo da favorita
│   └── standings-page/      # Classificação por conferência, destaques e zonas dos playoffs
├── services/                # EspnService (API) e FavoriteClubService (localStorage)
├── testing/                 # Fixtures usadas nos testes
└── utils/                   # Mapeamento, conferências, status em pt-BR, filtros, zonas e formatação
```

## Como executar

```bash
npm install
npm start        # http://localhost:4200
npm run lint     # ESLint
npm test         # Vitest (execução única)
npm run build    # build de produção em dist/
```

## Integração contínua

O workflow `.github/workflows/ci.yml` roda em pushes e pull requests para `main`: `npm ci`, `npm run lint`, `npm test` e `npm run build` com Node 22.
