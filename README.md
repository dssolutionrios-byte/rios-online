# Rios Online — protótipo jogável 0.4

MMORPG 2D top-down para navegador, com cliente Canvas e servidor Node.js/WebSocket. O projeto é um **primeiro protótipo jogável**, voltado a testes com um pequeno grupo de amigos — não é ainda uma versão de produção pública.

## Requisitos
- Node.js 20 LTS ou superior (Node 18+ também deve funcionar).
- npm.
- Navegador moderno com Canvas e WebSocket.

## Executar localmente

```bash
npm install
npm start
```

Abra `http://localhost:3000`. Para testar multiplayer, abra o endereço em duas ou mais abas/dispositivos conectados à mesma rede. Em outro dispositivo da rede local, use o IP local do computador que executa o servidor, por exemplo `http://192.168.0.20:3000`.

## Jogar
1. Crie uma conta e entre.
2. Crie um personagem escolhendo uma das oito classes.
3. Personalize cabelo, pele, roupa, detalhes e estilo de cabelo.
4. Use WASD/setas para andar, Espaço para atacar e teclas 1–3 para magias.
5. No celular, use o direcional na tela e os botões de ação.
6. Derrote monstros, ganhe XP, equipe itens, converse e explore o mapa.

## Classes disponíveis
Cavaleiro, Mago, Paladino, Druida, Bárbaro, Assassino, Monge e Necromante. Os atributos-base e nomes de habilidades são definidos em `server.js`, no objeto `classes`.

## Deploy no Railway
- Crie um projeto a partir deste repositório GitHub.
- O comando de inicialização é `npm start`.
- Gere um domínio público no serviço.
- Adicione um volume persistente com mount path `/data`.
- Defina a variável `DATA_DIR=/data`.
- O processo usa `process.env.PORT`; não fixe uma porta no painel.
- O cliente escolhe `wss://` automaticamente quando servido por HTTPS.

## Persistência atual e avisos
O protótipo grava contas/personagens em `data.json` (ou em `DATA_DIR/data.json`, se `DATA_DIR` estiver definido). Senhas são armazenadas com scrypt + salt. O arquivo JSON é adequado apenas para testes pequenos e uma única instância do servidor. Para crescer, substitua a camada de persistência por PostgreSQL e migrações.

Antes de abrir ao público, implemente rate limiting e proteção contra tentativas de login, validação autoritativa de movimento/combate, limites de mensagens, moderação, backups, logs, monitoramento, testes de carga, recuperação de senha, políticas de privacidade e revisão de segurança. O PvP/guildas/quests são recursos experimentais e precisam de regras e validações adicionais.

## Documentação técnica
- `TECHNICAL.md`: arquitetura, componentes, dados e deploy.
- `PROTOCOL.md`: mensagens WebSocket e payloads.

## Limitações conhecidas do protótipo
- O mundo é uma única área compartilhada; não há instâncias, troca de mapas ou pathfinding avançado.
- As animações dos personagens são desenhadas proceduralmente no Canvas; não são spritesheets finais.
- As habilidades compartilham uma lógica de dano/cura simplificada; ainda não há árvores de talentos ou cooldowns individuais por habilidade.
- PvP é experimental e não possui fila de duelo/consentimento robusto.
- Persistência em JSON não é adequada para múltiplas réplicas do servidor.
