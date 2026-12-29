# Rios Online — documentação técnica

## 1. Visão geral

O protótipo usa uma arquitetura cliente-servidor simples:

- **Cliente:** HTML, CSS e JavaScript sem framework; renderização 2D via Canvas.
- **Servidor:** Node.js, HTTP para servir os arquivos estáticos e WebSocket (`ws`) para sessões e estado multiplayer.
- **Persistência:** arquivo JSON no disco (`data.json`), com diretório configurável por `DATA_DIR`.

O servidor é a autoridade para criação de contas/personagens, combate, XP, inventário, equipamentos, chat, guildas e estado dos monstros. O cliente envia intenções e recebe snapshots do mundo.

## 2. Estrutura do repositório

```text
rios-online/
├── server.js           # HTTP, WebSocket, regras e estado do mundo
├── package.json        # dependência ws e comando npm start
├── railway.json        # configuração de deploy
├── public/
│   └── index.html      # interface, Canvas, controles e cliente WebSocket
├── README.md           # instalação e primeiro uso
├── TECHNICAL.md        # esta documentação
└── PROTOCOL.md         # protocolo WebSocket
```

## 3. Fluxo de conexão

1. O navegador abre `/` e carrega `public/index.html`.
2. O cliente abre WebSocket no mesmo host, usando `ws://` em HTTP e `wss://` em HTTPS.
3. O usuário envia `register` ou `login`.
4. O servidor valida credenciais e associa a conexão à conta em `sessions`.
5. Se existir personagem, o cliente envia `enter`; caso contrário, abre o criador e envia `createCharacter`.
6. O servidor cria a sessão de jogador, envia `entered` e transmite o estado do mundo com `world`.
7. O cliente envia comandos de movimento/ação e redesenha o estado recebido.

## 4. Estado do servidor

| Estrutura | Responsabilidade |
|---|---|
| `db.users` | Salt e hash scrypt das contas |
| `db.characters` | Personagens persistidos |
| `players` | Jogadores conectados no mundo |
| `sessions` | Associação WebSocket → usuário autenticado |
| `sockets` | Associação usuário → WebSocket ativo |
| `monsters` | Monstros ativos e temporizadores de respawn |
| `guilds` | Índice em memória das guildas detectadas nos personagens |

O loop de simulação atualiza monstros a cada 350 ms e transmite um snapshot aos clientes conectados. Esse modelo é intencionalmente simples para um grupo pequeno; snapshots completos não são a estratégia ideal para um mundo com muitos jogadores.

## 5. Modelo de personagem

Campos persistidos principais:

- `name`, `classId`, `level`, `xp`
- `hp`, `maxHp`, `mana`, `maxMana`
- `look`: cabelo, pele, roupa, cor de detalhe e estilo
- `equipment`: slots equipados
- `inventory`: lista de IDs de itens
- `guild` e `quests`

As classes e seus atributos-base ficam no objeto `classes` em `server.js`. Ao criar personagem, o servidor copia os valores iniciais da classe selecionada. Alterações futuras no balanceamento não atualizam automaticamente personagens existentes.

## 6. Segurança e limites

Implementado no protótipo:
- Hash de senha com `crypto.scryptSync` e salt aleatório por usuário.
- Limpeza básica de strings exibidas/armazenadas.
- Verificação de autenticação antes de processar comandos de jogo.
- Cálculo de dano e XP no servidor.

Ainda necessário antes de produção:
- Rate limiting por IP/conta e atraso progressivo de login.
- Limite de tamanho e frequência de frames WebSocket.
- Validação de tipo, faixa e frequência de cada comando.
- Movimento autoritativo com colisão e velocidade máxima calculada no servidor.
- Consentimento explícito e zonas seguras para PvP.
- Sessões renováveis, expiração, logout e proteção contra conexões duplicadas.
- Banco SQL, migrações, backups e restauração testada.
- Monitoramento, alertas, logs estruturados e testes automatizados.

## 7. Evolução recomendada

### Próxima etapa (vertical slice)
1. Separar lógica de jogo em módulos (`auth`, `world`, `combat`, `persistence`).
2. Migrar `data.json` para PostgreSQL.
3. Implementar movimento validado no servidor e colisão de mapa.
4. Criar um mapa inicial com spawn, cidade, área de caça e um boss.
5. Criar testes de integração para registro, login, personagem, combate, inventário e reconexão.

### Etapa posterior
- Zonas/mapas independentes e transições.
- Sistema de grupos, guildas persistentes e PvP opt-in.
- Quests configuráveis, NPCs e drops.
- Spritesheets e animações com estados explícitos.
- Telemetria e testes de carga para dimensionar infraestrutura.

## 8. Deploy

O servidor escuta `process.env.PORT` e serve o cliente e o WebSocket pelo mesmo host. Em Railway, configure `npm start`, gere um domínio e monte um volume em `/data` com `DATA_DIR=/data`. O volume mantém o arquivo JSON após reinicializações, mas não oferece concorrência/consultas transacionais de um banco relacional.
