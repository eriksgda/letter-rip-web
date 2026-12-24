# Letter Rip — WEB

![status](https://img.shields.io/badge/status-em%20desenvolvimento-orange)
[![English](https://img.shields.io/badge/lang-en-blue?style=flat-square)](../README.md)
![license](https://img.shields.io/badge/license-MIT-blue)

Frontend do **Letter Rip**, um jogo de adivinhação de palavras em português com múltiplos tamanhos, inspirado no [Termo](https://term.ooo/). Construído com **Angular 19** e **SCSS**, consome a [Letter Rip API](https://github.com/eriksgda/letter-rip-api) e oferece:

- jogo livre imediato **com ou sem conta**;
- desafios diários e bônus diários;
- rankings, conquistas e histórico de partidas;
- compartilhamento de resultado, i18n (inglês / português), temas claro/escuro e layout responsivo para celulares e tablets.

---

## Índice

- [Funcionalidades](#funcionalidades)
- [Tema](#tema)
- [Tecnologias](#tecnologias)
- [Requisitos](#requisitos)
- [Como executar](#como-executar)
- [Configuração](#configuração)
- [Arquitetura da aplicação](#arquitetura-da-aplicação)
  - [Rotas](#rotas)
  - [Autenticação e fluxo de refresh](#autenticação-e-fluxo-de-refresh)
  - [Modo convidado](#modo-convidado)
  - [Fluxo de jogo](#fluxo-de-jogo)
  - [Chaves no navegador](#chaves-no-navegador)
- [Componentes e serviços](#componentes-e-serviços)
- [Internacionalização](#internacionalização)
- [Design responsivo e acessibilidade](#design-responsivo-e-acessibilidade)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Scripts](#scripts)
- [Notas de deploy](#notas-de-deploy)
- [Repositórios relacionados](#repositórios-relacionados)
- [Licença](#licença)

---

## Funcionalidades

- **Modo convidado** — abra o jogo e jogue imediatamente sem conta. Partidas de convidado são apenas jogo livre e não são salvas.
- **Jogo livre** — palavra secreta aleatória com tantas tentativas quantas letras; a sessão livre ativa continua após recarregar e é preservada ao iniciar de novo.
- **Hub diário** — desafios de hoje de 5/7/11/13 letras com estados disponível / em andamento / concluído, bônus diários e número do desafio.
- **Tabuleiro interativo** — teclado físico e na tela, toque/clique na linha ativa para posicionar o cursor, Backspace/Delete na posição do cursor, animações nas letras e tamanho dinâmico para palavras longas.
- **Histórico de partidas** — paginação no servidor, estatísticas agregadas, distribuição de tentativas e modal de detalhes clicável com palpites coloridos.
- **Rankings** — abas hoje / últimos 7 dias / todos os tempos, quadros combinado/tamanho diário/livre e linha do jogador atual fixada.
- **Conquistas** — cartões de progresso, resumo de desbloqueios e toasts quando novas conquistas são ganhas.
- **Configurações da conta** — alterar usuário/senha e excluir conta com confirmação.
- **Compartilhar resultado** — Web Share API com fallback de clipboard, cabeçalho + grade de emojis + URL com espaçamento legível.
- **Interface em inglês e português** — i18n baseado em JSON com paridade de chaves; palavras secretas continuam em português (pt-BR).
- **Temas claro e escuro** — paleta Coral & Paper, segue a configuração do dispositivo por padrão e lembra Automático / Claro / Escuro.
- **Layout responsivo** — sidebar no desktop acima de 1024px; barra superior + menu hambúrguer em celulares e tablets.

---

## Tema

O app traz variantes clara e escura da paleta **Coral & Paper**, definidas como propriedades CSS em `src/styles/themes.scss` e mapeadas por `src/styles/variables.scss`.

- A preferência padrão é `system`: segue `prefers-color-scheme` e atualiza ao vivo quando a configuração do dispositivo muda.
- O controle de tema fica no rodapé da sidebar/drawer (conectado e convidado) e nas ações da marca das páginas de autenticação. Um botão alterna Automático -> Claro -> Escuro, mostrando um ícone e o modo atual em inglês ou português.
- A escolha fica salva em `localStorage` na chave `letter-rip-theme` (`system`, `light` ou `dark`). Valores inválidos voltam para Automático.
- Mudanças feitas em outra aba sincronizam ao vivo pelo evento `storage` do navegador (valores inválidos e remoções são tratados com segurança).
- Um pequeno script inline em `src/index.html` define `data-theme` e `meta[name="theme-color"]` antes do Angular carregar, evitando o flash do tema errado.
- O favicon usa a paleta coral; as cores das letras corretas (`#2F9E5B`) e presentes (`#D8A516`) continuam iguais nos dois temas.

---

## Tecnologias

| Tecnologia | Finalidade |
|---|---|
| Angular 19 | Framework SPA (componentes standalone, signals) |
| TypeScript 5.7 | Código da aplicação |
| RxJS 7.8 | HTTP e fluxos reativos |
| SCSS | Estilização global e dos componentes |
| Lucide Angular | Ícones |
| ngx-toastr | Notificações toast |
| Jasmine + Karma | Configuração de testes unitários |

---

## Requisitos

- **Node.js** `^18.19.1`, `^20.11.1` ou `>= 22.0.0` (Node 22 recomendado; `.nvmrc` fixa 22)
- **npm**
- **Letter Rip API** rodando em `http://localhost:8080` (veja [letter-rip-api](https://github.com/eriksgda/letter-rip-api))

---

## Como executar

### 1. Clone o repositório

```bash
git clone https://github.com/eriksgda/letter-rip-web.git
cd letter-rip-web
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Inicie a API

No repositório da API:

```bash
docker compose up -d
./mvnw spring-boot:run
```

### 4. Execute o frontend

```bash
npm start
```

A aplicação fica disponível em **http://localhost:4200**.

> `/` redireciona para `/signup`. Convidados podem iniciar uma partida livre com “Jogar sem conta”. Login e cadastro ficam disponíveis pelo menu.

### Build de produção

```bash
npm run build
```

O bundle de produção é gerado em `dist/letter-rip-web/browser`.

---

## Configuração

A URL base da API vem dos arquivos de environment do Angular:

| Arquivo | `production` | `apiBaseUrl` | Usado por |
|---|---|---|---|
| `src/environments/environment.ts` | `false` | `http://localhost:8080` | `npm start`, `npm test`, builds de desenvolvimento |
| `src/environments/environment.production.ts` | `true` | `https://letter-rip-api-production.up.railway.app` | `npm run build` (produção) |

A configuração de produção no `angular.json` troca `environment.ts` por `environment.production.ts` com `fileReplacements`. Os services (game, user, leaderboard, login, signup) e o `auth.interceptor.ts` leem `environment.apiBaseUrl`, então nenhum host fica fixo no código da aplicação.

Para outro ambiente, edite os arquivos de environment e garanta que `CORS_ALLOWED_ORIGINS` da API inclua a origem do frontend.

---

## Arquitetura da aplicação

A aplicação inicializa componentes standalone do Angular em `src/app/app.config.ts`, registrando:

- o router;
- `HttpClient` com `authInterceptor`;
- notificações `ngx-toastr`;
- ícones Lucide.

### Rotas

| Rota | Componente | Acesso |
|---|---|---|
| `/game` | `GameComponent` | Público — funciona para convidados e autenticados |
| `/login` | `LoginComponent` | Convidados; autenticados redirecionam para `/game` |
| `/signup` | `SignupComponent` | Convidados; autenticados redirecionam para `/game` |
| `/` | Redireciona para `/signup` | Público |
| Caminhos desconhecidos | Redirecionam para `/game` | Público |

`GameComponent` alterna a tela interna com `ContentFlag` (`DAILY`, `GAME`, `HISTORY`, `LEADERBOARD`, `ACHIEVEMENTS`, `SETTINGS`) em vez de rotas separadas.

### Autenticação e fluxo de refresh

- Tokens ficam em `localStorage` (`auth-access-token`, `auth-refresh-token`) para as sessões sobreviverem ao fechamento de abas e reinício do navegador. Na inicialização, tokens antigos ainda em `sessionStorage` são migrados uma vez para `localStorage` (quando não existem lá) e as cópias em `sessionStorage` são removidas. `clearTokens()` remove as chaves de token dos dois armazenamentos; chaves de convidado e jogo continuam em `sessionStorage`.
- `authInterceptor`:
  - ignora requisições de login/register/refresh;
  - envia `Authorization: Bearer <access_token>` quando disponível;
  - renova tokens proativamente quando o access token está expirado/próximo de expirar;
  - em `401`, tenta refresh uma vez e repete a requisição; requisições concorrentes compartilham o mesmo refresh;
  - se o refresh for rejeitado com `401`/`403`, limpa tokens dos dois armazenamentos e redireciona uma vez para `/login` (sem redirecionar se a sessão já foi limpa ou substituída);
  - em erros de rede ou `5xx` no refresh, mantém os tokens e não redireciona para que a próxima requisição possa tentar de novo;
  - descarta um refresh que resolver depois do logout ou depois que outro login substituiu a sessão, sem gravar tokens de volta nem repetir a requisição.
- `AuthService` valida o formato do payload JWT e o `exp` numérico; tokens malformados ou sem `exp` são tratados como inválidos/expirados. `isAuthenticated()` e os guards rejeitam tokens ausentes, malformados ou expirados.
- Acesso ao armazenamento é envolvido em try/catch para que armazenamento bloqueado não quebre login, refresh de token, início de partida, envio de palpite ou salvamento de linha parcial.
- Formulários de login, cadastro e configurações aceitam envio com Enter e evitam envios duplicados.
- Usuários autenticados que acessam `/login` ou `/signup` são redirecionados para `/game` pelo `reverseAuthguardGuard`.

### Modo convidado

Sem tokens:

- `/game` abre direto em uma **partida livre de convidado** (`GUEST_RESUME` no carregamento inicial, `GUEST_NEW` ao iniciar novo jogo).
- O app chama apenas endpoints públicos `/game/guest/**`.
- Nenhuma chamada é feita para status, desafios diários, histórico, rankings ou conquistas.
- O menu mostra apenas Novo jogo, Como jogar, Entrar, Criar conta e idioma.
- O modal de resultado oculta pontos e histórico, exibe aviso de convidado e oferece “Entrar para salvar”.
- Sessões de convidado usam uma chave dedicada de `sessionStorage` e linhas parcialmente digitadas são salvas por id de sessão.
- Ao entrar na conta, as chaves de convidado são limpas para não misturar progresso.

### Fluxo de jogo

1. `GuessesComponent` recebe um `GameLaunch`:
   - `FREE_NEW`, `FREE_RESUME`, `GUEST_NEW`, `GUEST_RESUME` ou `DAILY` com tamanho.
2. O componente inicia/retoma a sessão correspondente na API e restaura palpites enviados e linha parcialmente digitada.
3. Teclado e tabuleiro:
   - toque/clique em uma célula da linha ativa para posicionar o cursor;
   - letras preenchem a célula atual;
   - `Space` / setas movem o cursor;
   - `Backspace` limpa a célula atual se preenchida, senão a anterior;
   - `Delete` limpa a célula atual;
   - `Enter` envia o palpite.
4. Ao enviar, a API retorna as letras avaliadas e, se finalizar, o resultado. O modal de resultado abre e conquistas são exibidas em toasts.
5. Desistir pede confirmação, revela a palavra e encerra a sessão.
6. A sessão livre ativa é retomada tanto por **Continuar jogo livre** quanto por **Novo jogo** até terminar/desistir; uma nova palavra só é sorteada depois disso.

### Chaves no navegador

| Chave | Armazenamento | Finalidade |
|---|---|---|
| `auth-access-token` | `localStorage` | Token JWT de acesso (cópia legada de `sessionStorage` migrada uma vez e removida) |
| `auth-refresh-token` | `localStorage` | Token JWT de refresh (cópia legada de `sessionStorage` migrada uma vez e removida) |
| `letter-rip-session-id` | `sessionStorage` | Id da sessão autenticada ativa |
| `letter-rip-guest-session-id` | `sessionStorage` | Id da sessão de convidado ativa |
| `letter-rip-partial-row-<sessionId>` | `sessionStorage` | Linha parcialmente digitada e cursor |
| `letter-rip-language` | `localStorage` | Idioma selecionado (`en` ou `pt`) |
| `letter-rip-theme` | `localStorage` | Preferência de tema (`system`, `light` ou `dark`) |

---

## Componentes e serviços

### Componentes

| Componente | Responsabilidade |
|---|---|
| `pages/game` | Shell principal: troca de conteúdo, paginação/detalhe do histórico, rankings, status/diários, modais |
| `components/user-asidebar` | Sidebar desktop e barra superior + drawer hambúrguer em celular/tablet; navegação, estatísticas, tema, idioma, ações de conta |
| `components/daily-hub` | Cabeçalho de hoje, cartões diários, bônus e CTA de jogo livre |
| `components/guesses` | Tabuleiro, teclado, lógica de cursor/edição, restauração de sessão, modal de resultado e grade de compartilhamento |
| `components/modal` | Modal reutilizável: como jogar, idioma, contatos, confirmação de desistência, resultado, detalhe de partida |
| `components/auth-layout` | Layout compartilhado de login/cadastro, CTA de convidado, ajuda/idioma/sobre |
| `components/primary-input` | Input de formulário com ícone e alternância de visibilidade de senha |
| `components/account-settings` | Atualização de perfil e exclusão de conta |
| `components/achievements` | Resumo, cartões e progresso de conquistas |

### Serviços

| Serviço | Responsabilidade |
|---|---|
| `game.service.ts` | Endpoints de sessões autenticadas e de convidado, visão diária/início |
| `user.service.ts` | Status, histórico paginado, detalhe de partida, conquistas, atualizar/excluir conta |
| `leaderboard.service.ts` | Parâmetros e paginação de ranking |
| `login.service.ts` / `signup.service.ts` | Chamadas de autenticação e armazenamento de tokens |
| `auth.service.ts` | Armazenamento de tokens (`localStorage` + migração única de `sessionStorage`), validação de JWT, verificação de expiração, extração de usuário, logout |
| `theme.service.ts` | Preferência de tema, escuta do tema claro/escuro do sistema e de eventos `storage` entre abas, atualização de `data-theme` e `theme-color` |
| `interceptors/auth.interceptor.ts` | Header Bearer, refresh único compartilhado, retry em 401 e tratamento de refresh rejeitado |
| `services/game/key-action.service.ts` | Mapeamento de teclas para ações do jogo |
| `services/game/game-session-storage.ts` | Chaves de sessão/linha parcial e helpers seguros de `sessionStorage` |
| `share.service.ts` | Geração do texto de compartilhamento + Web Share/clipboard fallback |
| `i18n.service.ts` | Troca de idioma com signal e busca de traduções |

---

## Internacionalização

- Traduções ficam em `src/assets/i18n/en.json` e `src/assets/i18n/pt.json`.
- Os dois arquivos devem manter exatamente as mesmas chaves.
- O idioma é detectado pelo navegador, persistido em `localStorage` (`letter-rip-language`) e pode ser trocado pela sidebar/drawer ou páginas de autenticação.
- Palavras secretas e validação do dicionário são sempre em português (pt-BR), independente do idioma da interface.

---

## Design responsivo e acessibilidade

- **Desktop (> 1024px):** sidebar fixa de 264px com marca, cartão de usuário, estatísticas e navegação.
- **Celulares e tablets (<= 1024px):**
  - barra superior compacta com marca, avatar/ícone de convidado e botão hambúrguer;
  - drawer off-canvas com usuário/convidado, estatísticas, navegação completa, idioma e ações de conta;
  - fecha ao clicar no backdrop, pressionar Escape ou selecionar uma ação;
  - drawer oculto usa `visibility: hidden` para que os controles não recebam foco quando fechado.
- **Layout no celular (320-430px):** as páginas de autenticação mantêm os botões de idioma/tema dimensionados pelo ícone e rótulo (mínimo 44px) e usam cabeçalho compacto em celulares baixos para o formulário e o botão principal aparecerem mais cedo. Placeholders de senha truncam com reticências ao lado do botão de mostrar/ocultar, e os campos usam 16px em telas pequenas para evitar o zoom do iOS ao focar.
- **Jogo no celular:** a barra de ferramentas fica compacta em no máximo duas linhas, o tabuleiro se ajusta à largura e altura disponíveis para palavras de 5, 7, 11 e 13 letras (rolagem vertical interna e rolagem até a linha ativa continuam disponíveis em palavras longas ou telas curtas), e o teclado fica fixo na parte inferior com linhas de largura total e teclas de 44-56px de altura. Enter e Delete mantêm alvos maiores e rótulos.
- **Central diária no celular:** os cartões diários usam grade compacta de duas colunas com menos espaçamento interno, mantendo visíveis todos os estados, ações e bônus.
- **Toque:** teclas do jogo e células do tabuleiro usam `touch-action: manipulation` e `user-select: none` para evitar zoom por toque duplo e seleção de texto sem bloquear o pinch zoom da página.
- **Áreas de toque:** controles no celular têm pelo menos 44px de altura, incluindo Desistir, Ver resultado, abas/chips do ranking, paginação, ações de modais, salvar/excluir/cancelar das configurações, botões de autenticação e do drawer, ações diárias, botão Como jogar do jogo, botões de fechar modal e botões de mostrar/ocultar senha. Botões de tema/idioma/contato da autenticação têm pelo menos 44x44 CSS px.
- **Modais:** modais ocultos usam `aria-hidden` + `inert`; modais abertos prendem o foco em Tab/Shift+Tab e deixam o conteúdo de fundo inerte até fechar, restaurando o foco ao fechar. Em celulares baixos os modais ficam dentro da viewport dinâmica, rolam internamente, empilham ações em largura total e linhas longas de palpites no detalhe da partida rolam dentro do modal.
- **Safe areas e escala de texto:** `viewport-fit=cover` mais espaçamento `env(safe-area-inset-*)` com fallback 0 protegem a página de autenticação, a barra superior móvel, o drawer, a área de conteúdo/teclado do jogo e os modais em celulares com notch. `-webkit-text-size-adjust: 100%` / `text-size-adjust: 100%` evitam a inflação automática de texto; o pinch zoom da página continua habilitado.
- **Movimento reduzido:** animações/transições são desativadas com `prefers-reduced-motion`.
- **Acessibilidade:** rótulos em botões de ícone, `aria-label` em células/teclas, `aria-expanded`/`aria-controls` no botão de menu, cartões de histórico acessíveis por teclado, `aria-invalid`/`aria-describedby` com IDs únicos de erro nos campos de login/cadastro/configurações e abas de período do ranking ligadas ao `tabpanel` com `aria-controls`/`aria-labelledby`. Teclas corretas do teclado usam um verde mais escuro para o texto branco atingir pelo menos 4,5:1 nos dois temas; letras corretas e presentes do tabuleiro mantêm as cores aprovadas.

---

## Estrutura do projeto

```text
src/
├── app/
│   ├── components/
│   │   ├── account-settings/
│   │   ├── achievements/
│   │   ├── auth-layout/
│   │   ├── daily-hub/
│   │   ├── guesses/
│   │   ├── modal/
│   │   ├── primary-input/
│   │   └── user-asidebar/
│   ├── interceptors/        # auth.interceptor.ts
│   ├── pages/
│   │   ├── game/
│   │   ├── login/
│   │   └── signup/
│   ├── services/
│   │   ├── game/            # game.service.ts, key actions, storage keys
│   │   ├── guard/           # reverse auth guard
│   │   ├── auth.service.ts
│   │   ├── i18n.service.ts
│   │   ├── leaderboard.service.ts
│   │   ├── login.service.ts
│   │   ├── share.service.ts
│   │   ├── signup.service.ts
│   │   └── user.service.ts
│   ├── types/               # DTOs, enums e modelos de tela
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.component.ts
├── assets/
│   ├── i18n/en.json, pt.json
│   └── logo.svg
├── styles/variables.scss
├── main.scss
└── index.html
```

---

## Scripts

| Comando | Descrição |
|---|---|
| `npm start` | Inicia servidor de desenvolvimento em `http://localhost:4200` (`ng serve`) |
| `npm run build` | Build de produção em `dist/letter-rip-web/browser` |
| `npm run watch` | Build de desenvolvimento em modo watch |
| `npm test` | Executa testes unitários com Karma/Jasmine |
| `npx ng generate component ...` | Gera artefatos Angular |

---

## Notas de deploy

### Vercel (grátis)

O `vercel.json` define o comando de build (`npm run build`), o diretório de saída (`dist/letter-rip-web/browser`) e uma reescrita de todos os caminhos para `/index.html` (SPA), então links diretos como `/game` funcionam ao recarregar. Ele também envia headers de segurança em todas as rotas: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (câmera, microfone e geolocalização desativados) e um Content-Security-Policy permitindo self, scripts/estilos inline necessários ao Angular e à inicialização do tema, Google Fonts e a origem de produção da API. O `.nvmrc` fixa o Node 22.

Passos de deploy:

1. Crie uma conta Vercel Hobby com GitHub (sem cartão) e importe `eriksgda/letter-rip-web`, branch `main`. As configurações vêm do `vercel.json`; confirme que o Node 22 está sendo usado.
2. Faça o deploy e copie a URL de produção (`https://<projeto>.vercel.app`).
3. No serviço da API no Railway (`letter-rip-api`), defina `CORS_ALLOWED_ORIGINS` com a URL da Vercel. Separe várias origens por vírgula, sem espaços; URLs de preview continuam bloqueadas a menos que sejam adicionadas lá.
4. Verifique: `/` redireciona para `/signup`, caminhos desconhecidos redirecionam para `/game`, modo convidado e cadastro/login funcionam, recarregar `/game` devolve o app e o preflight da API inclui `access-control-allow-origin` para a origem da Vercel.

Outras observações:

- Gere com `npm run build` e sirva os arquivos estáticos de `dist/letter-rip-web/browser`.
- Configure o servidor web para cair em `index.html` nas rotas da SPA (`/game`, `/login`, `/signup`).
- Aponte as URLs da API no frontend para a API pública e configure `CORS_ALLOWED_ORIGINS` na API.
- Sirva via HTTPS em produção (Web Share e clipboard funcionam melhor em contextos seguros).

---

## Repositórios relacionados

- API: [letter-rip-api](https://github.com/eriksgda/letter-rip-api)

---

## Licença

Este projeto está licenciado sob a licença MIT — veja o arquivo [LICENSE](../LICENSE) para detalhes.
