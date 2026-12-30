# MÓDULO BOT ANIME GRUPOS - KRYPTON SaaS

## 📋 Descrição

Módulo completo de WhatsApp Bot Multi-Tenant com white-label para o sistema KRYPTON SaaS. Inspirado nos clássicos bots de grupos (Sakura Bot, Venom Bot, Brizas Bot), mas com diferenciais SaaS.

## 🏗️ Arquitetura

### Estrutura de Arquivos

```
src/
├── api/
│   └── routes/
│       └── bot-grupos.js          # Rotas da API (backend)
├── bot-grupos/
│   ├── bot.js                    # Classe principal do bot (Baileys)
│   ├── comandos.js               # 100+ comandos organizados
│   ├── BotManager.js             # Gerenciador de múltiplas instâncias
│   └── README.md                 # Este arquivo
├── panel/
│   ├── src/
│   │   ├── pages/
│   │   │   └── panel/
│   │   │       └── BotGrupos.jsx # Painel de configuração
│   │   └── styles/
│   │       └── painelEmpresas/
│   │           └── bot-grupos.css # Estilos do painel
└── tenants/
    └── {companyId}/
        └── bot-grupos/
            ├── config.json       # Configuração do bot por empresa
            ├── groups_config.json # Configuração por grupo
            ├── users_data.json    # Dados dos usuários (XP, nível)
            ├── games_data.json    # Dados dos jogos
            └── auth/             # Sessão do WhatsApp (Baileys)
```

### Por Empresa (Multi-Tenant)

Cada empresa tem sua própria instância isolada:
- Configuração personalizada (nome, foto, prefixo, donos, VIPs)
- Dados de usuários separados
- Sessão WhatsApp independente
- Configurações por grupo específicas

## 🔧 Instalação

### 1. Instalar Dependências

```bash
npm install @whiskeysockets/baileys pino axios
```

### 2. Adicionar Rota no Servidor

No arquivo `src/app.js` ou `src/index.js`:

```javascript
const botGruposRoutes = require('./api/routes/bot-grupos')
app.use('/api/bot-grupos', botGruposRoutes)
```

### 3. Adicionar Módulo no Painel

No arquivo `panel/src/pages/panel/CompanyPanel.jsx` ou similar:

```javascript
import BotGrupos from './BotGrupos'

// No componente, adicionar:
{activeModule === 'bot-grupos' && <BotGrupos />}
```

### 4. Ativar Módulo para Empresa

No arquivo `tenants/{companyId}/config.json`:

```json
{
  "modules": {
    "botGrupos": true
  }
}
```

## 📝 Configuração

### config.json (por empresa)

```json
{
  "botName": "Sakura Bot",
  "botImage": "https://url-da-imagem.jpg",
  "prefix": "/",
  "owners": ["5511999999999@s.whatsapp.net"],
  "premiumUsers": ["5511888888888@s.whatsapp.net"],
  "status": false,
  "customMessages": {
    "menuHeader": "🤖 *MENU DO BOT*",
    "menuFooter": "© 2026 Bot Krypton - Powered by KRYPTON SaaS",
    "welcomeMessage": "👋 Bem-vindo ao grupo, {user}!",
    "goodbyeMessage": "👋 Até logo, {user}!",
    "onlyAdminMsg": "⚠️ Este comando é apenas para administradores!",
    "onlyOwnerMsg": "⚠️ Este comando é apenas para donos do bot!",
    "onlyPremiumMsg": "⚠️ Este comando é apenas para usuários VIP!"
  }
}
```

### groups_config.json (por grupo)

```json
{
  "12036301234567890@g.us": {
    "botAtivo": true,
    "antilink": true,
    "antiaudio": false,
    "antifake": true,
    "antipalavrao": false,
    "welcome": true,
    "goodbye": false,
    "mutados": []
  }
}
```

## 🎮 Comandos (100+)

### Comandos do Dono (15)
- `/addbotgp [link]` - Bot entra em grupo via link
- `/sairgp` - Bot sai do grupo
- `/botoff` / `/boton` - Ativa/desativa bot no grupo
- `/setnomebot [nome]` - Altera nome do bot
- `/setfotobot` - Altera foto do bot
- `/setprefixo [símbolo]` - Altera prefixo
- `/addpremium @user` / `/delpremium @user` - Gerencia VIPs
- `/listagp` - Lista grupos do bot
- `/transmitir [texto]` - Envio global
- `/statusbot` - Status do bot
- `/reiniciar` - Reinicia bot
- `/eval [código]` - Executa JS (debug)
- `/block @user` / `/unblock @user` - Bloqueia/desbloqueia

### Comandos de Admin (25)
- `/abrirgrupo` / `/fechargrupo` - Abre/fecha grupo
- `/ban` / `/banir @user` - Remove participante
- `/add [numero]` - Adiciona participante
- `/promover @user` / `/rebaixar @user` - Gerencia admins
- `/mutar @user` / `/desmutar @user` - Gerencia mutes
- `/antilink [on/off]` - Anti-links
- `/antiaudio [on/off]` - Anti-áudios
- `/antifake [on/off]` - Anti-fakes
- `/antipalavrao [on/off]` - Anti-palavrões
- `/bemvindo [on/off]` - Boas-vindas
- `/marcar` / `/hidetag [texto]` - Marca oculto
- `/marcartodos [texto]` - Marca visível
- `/apagar` / `/del` - Apaga mensagem
- `/linkgrupo` - Link do grupo
- `/redefinirlink` - Novo link
- `/mudarnomegp [nome]` - Nome do grupo
- `/mudardescgp [desc]` - Descrição
- `/mudarfotogp` - Foto do grupo
- `/advertir @user` - Sistema de advertências
- `/limparchat` - Limpa chat
- `/sorteio [prêmio]` - Sorteio
- `/enquete [pergunta | op1 | op2]` - Enquete

### Perfil e Utilidades (20)
- `/menu` / `/ajuda` - Menu do bot
- `/perfil` / `/perfil @user` - Perfil do usuário
- `/rankativo` - Ranking de atividade
- `/sticker` / `/fig` - Cria figurinha
- `/toimg` - Figurinha para imagem
- `/attp [texto]` - Figurinha de texto
- `/ping` - Velocidade de resposta
- `/dono` - Contato dos donos
- `/regras` - Regras do grupo
- `/infogp` - Estatísticas do grupo
- `/clima [cidade]` - Previsão do tempo
- `/cep [numero]` - Consulta CEP
- `/traduzir [idioma] [texto]` - Tradução
- `/calcular [expressão]` - Calculadora
- `/encurtar [url]` - Encurta link
- `/tts [texto]` - Texto para voz
- `/play [música]` - (estrutura pronta)
- `/pinterest [busca]` - (estrutura pronta)
- `/afk [motivo]` - Status ausente
- `/level` - Nível de XP

### Jogos (15)
- `/velha @user` / `/jogar [1-9]` - Jogo da velha
- `/forca` / `/letra [x]` - Jogo da forca
- `/ppt [pedra/papel/tesoura]` - Pedra papel tesoura
- `/caraoucoroa` - Cara ou coroa
- `/dado` - Dado
- `/roletarussa` - Roleta russa
- `/adivinhe` - Adivinhe o número
- `/anagrama` - Anagrama
- `/matematica` - Desafio matemático
- `/quiz` - Quiz
- `/cassino` / `/slot` - Caça-níquel
- `/duelo @user` - Duelo RPG
- `/pescar` - Mini-game pesca
- `/minerar` - Mini-game mineração
- `/saldo` / `/rankricos` - Ranking de moedas

### Interação e Diversão (25)
- `/bebado` / `/bebado @user` - Medidor de embriaguez
- `/beijo @user` - Beijo
- `/tapa @user` - Tapa
- `/abraco @user` - Abraço
- `/chute @user` - Chute
- `/soco @user` - Soco
- `/ship @user1 @user2` - Ship
- `/casar @user` / `/divorciar` - Casamento virtual
- `/gado` / `/gado @user` - Medidor de gado
- `/corno` / `/corno @user` - Medidor de corno
- `/gay` / `/gay @user` - Medidor gay
- `/feio` / `/bonito @user` - Beleza
- `/qi` / `/qi @user` - Inteligência
- `/sorte` / `/sorte @user` - Sorte
- `/programa @user` - Programa humor
- `/fbi @user` - Alerta FBI
- `/prisao @user` - Prisão
- `/verdade` / `/desafio` - Verdade ou desafio
- `/cantada` - Cantada
- `/piada` - Piada
- `/conselho` - Conselho
- `/fraseanime` - Frase de anime
- `/top5 [tema]` - Top 5
- `/chance [pergunta]` - Chance
- `/sn [pergunta]` - Sim ou não

## 🔐 Hierarquia de Permissões

1. **Dono do Bot** (`isOwner`): Número em `config.owners`
2. **Admin do Grupo** (`isGroupAdmin`): Admin no WhatsApp
3. **Usuário Premium** (`isPremium`): Em `config.premiumUsers`
4. **Usuário Comum** (`isUser`): Qualquer participante

## 🚀 Como Iniciar

### Modo Desenvolvimento

```javascript
const BotManager = require('./src/bot-grupos/BotManager')

// Iniciar bot específico
botManager.startBot('jonisio')

// Parar bot
botManager.stopBot('jonisio')

// Reiniciar bot
botManager.restartBot('jonisio')
```

### Modo Produção

O `BotManager` carrega automaticamente todas as empresas com o módulo ativado ao iniciar o servidor.

## 📊 API Endpoints

- `GET /api/bot-grupos/:companyId` - Obter configuração
- `POST /api/bot-grupos/:companyId` - Salvar configuração
- `POST /api/bot-grupos/:companyId/toggle` - Ativar/desativar bot
- `POST /api/bot-grupos/:companyId/group/:groupId` - Configurar grupo
- `GET /api/bot-grupos/:companyId/stats` - Estatísticas

## 🎨 Customização

O módulo é 100% white-label:
- Nome do bot personalizável
- Foto do bot personalizável
- Prefixo de comandos personalizável
- Textos de menu, boas-vindas, etc. personalizáveis
- Donos e VIPs por empresa

## 📝 TODO

- [ ] Integrar API de música para `/play`
- [ ] Integrar API de imagens para `/pinterest`
- [ ] Adicionar API de clima funcional
- [ ] Sistema de monetização para VIPs
- [ ] Dashboard de analytics
- [ ] Logs de comandos
- [ ] Sistema de backup/restauração

## 🤝 Contribuindo

Este módulo segue os padrões do KRYPTON SaaS. Ao adicionar novos comandos:
1. Adicionar em `comandos.js` na categoria correta
2. Documentar no README
3. Testar permissões
4. Preservar white-label

## 📄 Licença

Parte do sistema KRYPTON SaaS.
