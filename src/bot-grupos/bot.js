/**
 * BOT ANIME GRUPOS - KRYPTON SaaS
 * WhatsApp Bot Multi-Tenant com White-Label
 * Baseado em @whiskeysockets/baileys
 */

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, makeInMemoryStore } = require('@whiskeysockets/baileys')
const pino = require('pino')
const fs = require('fs')
const path = require('path')

// ========================
// CONFIGURAÇÃO POR EMPRESA
// ========================

class BotInstance {
  constructor(companyId) {
    this.companyId = companyId
    this.config = this.loadConfig()
    this.store = makeInMemoryStore({ logger: pino().child({ level: 'silent', stream: 'store' }) })
    this.sock = null
    this.groupsData = this.loadGroupsConfig()
    this.userData = this.loadUserData()
    this.gamesData = this.loadGamesData()
  }

  // Carregar configuração do bot
  loadConfig() {
    const configPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'config.json')
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8'))
    }
    return {
      botName: 'Bot Krypton',
      botImage: '',
      prefix: '/',
      owners: [],
      premiumUsers: [],
      status: false,
      customMessages: {
        menuHeader: '🤖 *MENU DO BOT*',
        menuFooter: '© 2026 Bot Krypton - Powered by KRYPTON SaaS',
        welcomeMessage: '👋 Bem-vindo ao grupo, {user}!',
        goodbyeMessage: '👋 Até logo, {user}!',
        onlyAdminMsg: '⚠️ Este comando é apenas para administradores!',
        onlyOwnerMsg: '⚠️ Este comando é apenas para donos do bot!',
        onlyPremiumMsg: '⚠️ Este comando é apenas para usuários VIP!'
      }
    }
  }

  // Carregar configuração dos grupos
  loadGroupsConfig() {
    const configPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'groups_config.json')
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8'))
    }
    return {}
  }

  // Carregar dados dos usuários (XP, nível, etc)
  loadUserData() {
    const dataPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'users_data.json')
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf8'))
    }
    return {}
  }

  // Carregar dados dos jogos
  loadGamesData() {
    const dataPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'games_data.json')
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf8'))
    }
    return {}
  }

  // Salvar dados dos usuários
  saveUserData() {
    const dataPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'users_data.json')
    fs.writeFileSync(dataPath, JSON.stringify(this.userData, null, 2))
  }

  // Salvar dados dos jogos
  saveGamesData() {
    const dataPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'games_data.json')
    fs.writeFileSync(dataPath, JSON.stringify(this.gamesData, null, 2))
  }

  // Inicializar bot
  async start() {
    if (!this.config.status) {
      console.log(`[${this.companyId}] Bot desativado na configuração`)
      return
    }

    const authPath = path.join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'auth')
    const { state, saveCreds } = await useMultiFileAuthState(authPath)

    this.sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
      logger: pino({ level: 'silent' }),
      browser: ['Krypton Bot', 'Chrome', '1.0.0']
    })

    this.store.bind(this.sock.ev)

    this.sock.ev.on('creds.update', saveCreds)
    this.sock.ev.on('connection.update', this.handleConnectionUpdate.bind(this))
    this.sock.ev.on('messages.upsert', this.handleMessage.bind(this))
    this.sock.ev.on('group-participants.update', this.handleGroupParticipants.bind(this))
  }

  // Gerenciar atualizações de conexão
  async handleConnectionUpdate(update) {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log(`[${this.companyId}] QR Code gerado. Escaneie para conectar.`)
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      console.log(`[${this.companyId}] Conexão fechada. Reconectando: ${shouldReconnect}`)
      if (shouldReconnect) {
        setTimeout(() => this.start(), 5000)
      }
    } else if (connection === 'open') {
      console.log(`[${this.companyId}] Bot conectado com sucesso!`)
    }
  }

  // ========================
  // HANDLER DE MENSAGENS
  // ========================
  async handleMessage({ messages, type }) {
    for (const msg of messages) {
      if (!msg.message) continue

      // Extrair contexto da mensagem
      const context = this.extractContext(msg)

      // Verificar se é comando
      if (context.body.startsWith(this.config.prefix)) {
        const commandName = context.body.slice(this.config.prefix.length).toLowerCase().split(' ')[0]
        const command = this.commands[commandName]

        if (command) {
          try {
            await command.call(this, context)
          } catch (error) {
            console.error(`[${this.companyId}] Erro no comando ${commandName}:`, error)
            context.reply('❌ Ocorreu um erro ao executar o comando.')
          }
        }
      }

      // Antifake, Antilink, Antiaudio, etc
      await this.handleAntiFeatures(context)
    }
  }

  // ========================
  // EXTRAÇÃO DE CONTEXTO
  // ========================
  extractContext(msg) {
    const from = msg.key.remoteJid
    const sender = msg.key.participant || msg.key.remoteJid
    const senderNumber = sender.split('@')[0]
    const pushName = msg.pushName || 'Usuário'
    const isGroup = from.endsWith('@g.us')

    let groupMetadata = null
    let groupName = ''
    let groupDesc = ''
    let groupMembers = []
    let groupAdmins = []

    if (isGroup) {
      groupMetadata = this.store.groupMetadata[from] || {}
      groupName = groupMetadata.subject || ''
      groupDesc = groupMetadata.desc || ''
      groupMembers = groupMetadata.participants || []
      groupAdmins = groupMembers.filter(p => p.admin).map(p => p.id)
    }

    // Permissões
    const isOwner = this.config.owners.includes(sender)
    const isGroupAdmin = groupAdmins.includes(sender)
    const isBotGroupAdmin = groupAdmins.includes(this.sock.user.id)
    const isPremium = this.config.premiumUsers.includes(sender)

    // Mensagem
    const message = msg.message
    const body = message.conversation || 
                 message.extendedTextMessage?.text || 
                 message.imageMessage?.caption || 
                 message.videoMessage?.caption || ''

    const command = body.slice(this.config.prefix.length).toLowerCase().split(' ')[0]
    const args = body.slice(this.config.prefix.length).trim().split(' ').slice(1)
    const q = args.join(' ')

    // Mensagem respondida
    const quoted = msg.message.extendedTextMessage?.contextInfo?.quotedMessage
    const quotedKey = msg.message.extendedTextMessage?.contextInfo?.stanzaId

    // Menções
    const mentionedJid = message.extendedTextMessage?.contextInfo?.mentionedJid || []
    const targetUser = mentionedJid[0] || (quoted ? quotedKey?.split('_')[0] : null)

    // Data/Hora Brasil
    const now = new Date()
    const date = now.toLocaleDateString('pt-BR')
    const time = now.toLocaleTimeString('pt-BR')
    const day = now.toLocaleDateString('pt-BR', { weekday: 'long' })
    const hour = now.getHours()
    let greeting = ''
    if (hour < 12) greeting = 'Bom dia'
    else if (hour < 18) greeting = 'Boa tarde'
    else greeting = 'Boa noite'

    // Helpers de envio
    const reply = async (text) => {
      await this.sock.sendMessage(from, { text }, { quoted: msg })
    }

    const sendText = async (text) => {
      await this.sock.sendMessage(from, { text })
    }

    const sendTextWithQuote = async (text, fakeQuote = null) => {
      await this.sock.sendMessage(from, {
        text,
        contextInfo: {
          mentionedJid: [sender],
          externalAdReply: {
            title: fakeQuote?.title || this.config.botName,
            body: fakeQuote?.body || 'Bot Krypton',
            thumbnailUrl: this.config.botImage,
            sourceUrl: 'https://krypton.saas',
            mediaType: 1
          }
        }
      }, { quoted: msg })
    }

    const sendImage = async (urlOrBuffer, caption = '') => {
      await this.sock.sendMessage(from, {
        image: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer,
        caption
      }, { quoted: msg })
    }

    const sendVideo = async (urlOrBuffer, caption = '') => {
      await this.sock.sendMessage(from, {
        video: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer,
        caption
      }, { quoted: msg })
    }

    const sendAudio = async (urlOrBuffer, isVoiceNote = true) => {
      await this.sock.sendMessage(from, {
        audio: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer,
        mimetype: 'audio/mpeg',
        ptt: isVoiceNote
      }, { quoted: msg })
    }

    const sendDocument = async (urlOrBuffer, fileName, mimetype, caption = '') => {
      await this.sock.sendMessage(from, {
        document: typeof urlOrBuffer === 'string' ? { url: urlOrBuffer } : urlOrBuffer,
        fileName,
        mimetype,
        caption
      }, { quoted: msg })
    }

    const sendSticker = async (buffer) => {
      await this.sock.sendMessage(from, {
        sticker: buffer
      }, { quoted: msg })
    }

    const react = async (emoji) => {
      await this.sock.sendMessage(from, {
        react: { text: emoji, key: msg.key }
      })
    }

    return {
      from, sender, senderNumber, pushName, isGroup,
      groupMetadata, groupName, groupDesc, groupMembers, groupAdmins,
      isOwner, isGroupAdmin, isBotGroupAdmin, isPremium,
      body, command, args, q, quoted, quotedKey, mentionedJid, targetUser,
      date, time, day, greeting,
      reply, sendText, sendTextWithQuote, sendImage, sendVideo,
      sendAudio, sendDocument, sendSticker, react,
      msg
    }
  }

  // ========================
  // SISTEMA DE ANTI-FEATURES
  // ========================
  async handleAntiFeatures(ctx) {
    if (!ctx.isGroup) return

    const groupConfig = this.groupsData[ctx.from] || {}

    // Antilink
    if (groupConfig.antilink && ctx.body.includes('chat.whatsapp.com')) {
      if (!ctx.isGroupAdmin) {
        await ctx.reply('⚠️ Links de outros grupos são proibidos!')
        await this.sock.sendMessage(ctx.from, { delete: ctx.msg.key })
        if (groupConfig.antilinkBan) {
          await this.sock.groupParticipantsUpdate(ctx.from, [ctx.sender], 'remove')
        }
      }
    }

    // Antiaudio
    if (groupConfig.antiaudio && ctx.msg.message?.audioMessage) {
      if (!ctx.isGroupAdmin) {
        await ctx.reply('⚠️ Áudios são proibidos neste grupo!')
        await this.sock.sendMessage(ctx.from, { delete: ctx.msg.key })
      }
    }

    // Antifake
    if (groupConfig.antifake && !ctx.senderNumber.startsWith('55')) {
      await ctx.reply('⚠️ Números estrangeiros não são permitidos neste grupo!')
      await this.sock.groupParticipantsUpdate(ctx.from, [ctx.sender], 'remove')
    }
  }

  // ========================
  // PARTICIPANTES DO GRUPO
  // ========================
  async handleGroupParticipants(update) {
    const { id, participants, action } = update
    const groupConfig = this.groupsData[id] || {}

    for (const participant of participants) {
      const participantNumber = participant.split('@')[0]

      // Bem-vindo
      if (action === 'add' && groupConfig.welcome) {
        const message = this.config.customMessages.welcomeMessage
          .replace('{user}', `@${participantNumber}`)
        await this.sock.sendMessage(id, {
          text: message,
          mentions: [participant]
        })
      }

      // Tchau
      if (action === 'remove' && groupConfig.goodbye) {
        const message = this.config.customMessages.goodbyeMessage
          .replace('{user}', `@${participantNumber}`)
        await this.sock.sendMessage(id, {
          text: message,
          mentions: [participant]
        })
      }
    }
  }

  // ========================
  // COMANDOS DO BOT
  // ========================
  commands = require('./comandos')
}

module.exports = BotInstance
