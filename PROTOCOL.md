# Protocolo WebSocket (protótipo)

Mensagens são objetos JSON enviados pelo cliente ao servidor. O servidor responde com eventos JSON. Não há versionamento formal do protocolo nesta fase.

## Cliente → servidor

| `type` | Campos principais | Uso |
|---|---|---|
| `register` | `username`, `password` | Criar conta |
| `login` | `username`, `password` | Autenticar |
| `createCharacter` | `name`, `classId`, `look` | Criar personagem |
| `enter` | — | Entrar no mundo com personagem existente |
| `move` | `dx`, `dy`, `dir` | Solicitar movimento |
| `attack` | — | Ataque básico |
| `spell` | `n` (1–3) | Lançar habilidade |
| `appearance` | `look` | Alterar aparência |
| `useItem` | `index` | Usar/equipar item do inventário |
| `chat` | `text` | Enviar mensagem global |
| `guildCreate` | `name` | Criar guilda experimental |
| `guildJoin` | `name` | Entrar em guilda existente na sessão |
| `pvp` | `target` | Ataque PvP experimental |
| `questClaim` | — | Resgatar missão de slimes |

## Servidor → cliente

| `type` | Campos principais | Uso |
|---|---|---|
| `authError` | `text` | Erro de autenticação/criação |
| `authenticated` | `username`, `hasCharacter` | Login concluído |
| `needCharacter` | — | Conta sem personagem |
| `characterCreated` | — | Personagem criado; cliente deve enviar `enter` |
| `entered` | `self`, `items` | Dados completos do jogador |
| `selfUpdate` | `self`, `items` | Atualização de atributos/inventário |
| `world` | `world`, `players`, `monsters` | Snapshot compartilhado |
| `chat` | `name`, `text` | Mensagem do chat |
| `notice` | `text` | Aviso de jogo |

## Observações

- A conexão é autenticada por sessão em memória associada ao WebSocket; não há token persistente ou refresh token.
- O servidor deve continuar sendo a fonte de verdade para posição, combate, vida, mana, XP e inventário. O cliente não deve ser considerado confiável.
- Os payloads são documentação do comportamento atual, não um contrato estável de API.
