/**
 * COMANDOS DO BOT ANIME GRUPOS
 * 100+ comandos organizados por categoria
 */

const axios = require('axios')

module.exports = {

  // ==================== COMANDOS DO DONO ====================

  async addbotgp(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    const link = ctx.q
    if (!link) return ctx.reply('Use: /addbotgp [link do grupo]')

    try {
      const code = link.split('chat.whatsapp.com/')[1]
      await this.sock.groupAcceptInvite(code)
      ctx.reply('✅ Bot entrou no grupo com sucesso!')
    } catch (error) {
      ctx.reply('❌ Erro ao entrar no grupo. Verifique o link.')
    }
  },

  async sairgp(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.isGroup) return ctx.reply('Este comando só funciona em grupos.')

    await this.sock.groupLeave(ctx.from)
  },

  async botoff(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.isGroup) return ctx.reply('Este comando só funciona em grupos.')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].botAtivo = false
    ctx.reply('🔴 Bot desativado neste grupo.')
  },

  async boton(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.isGroup) return ctx.reply('Este comando só funciona em grupos.')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].botAtivo = true
    ctx.reply('🟢 Bot ativado neste grupo.')
  },

  async setnomebot(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    const nome = ctx.q
    if (!nome) return ctx.reply('Use: /setnomebot [novo nome]')

    this.config.botName = nome
    const configPath = require('path').join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'config.json')
    require('fs').writeFileSync(configPath, JSON.stringify(this.config, null, 2))
    ctx.reply(`✅ Nome do bot alterado para: ${nome}`)
  },

  async setfotobot(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.msg.message?.imageMessage) return ctx.reply('Marque uma imagem para usar como foto do bot.')

    try {
      const buffer = await this.sock.downloadMediaMessage(ctx.msg)
      await this.sock.updateProfilePicture(this.sock.user.id, buffer)
      ctx.reply('✅ Foto do bot alterada com sucesso!')
    } catch (error) {
      ctx.reply('❌ Erro ao alterar foto do bot.')
    }
  },

  async setprefixo(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    const prefixo = ctx.q
    if (!prefixo) return ctx.reply('Use: /setprefixo [símbolo]')

    this.config.prefix = prefixo
    const configPath = require('path').join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'config.json')
    require('fs').writeFileSync(configPath, JSON.stringify(this.config, null, 2))
    ctx.reply(`✅ Prefixo alterado para: ${prefixo}`)
  },

  async addpremium(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.targetUser) return ctx.reply('Marque um usuário para adicionar como VIP.')

    this.config.premiumUsers.push(ctx.targetUser)
    const configPath = require('path').join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'config.json')
    require('fs').writeFileSync(configPath, JSON.stringify(this.config, null, 2))
    ctx.reply('✅ Usuário adicionado como VIP!')
  },

  async delpremium(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.targetUser) return ctx.reply('Marque um usuário para remover do VIP.')

    this.config.premiumUsers = this.config.premiumUsers.filter(u => u !== ctx.targetUser)
    const configPath = require('path').join(__dirname, '../../tenants', this.companyId, 'bot-grupos', 'config.json')
    require('fs').writeFileSync(configPath, JSON.stringify(this.config, null, 2))
    ctx.reply('✅ Usuário removido do VIP!')
  },

  async listagp(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)

    const groups = Object.keys(this.groupsData)
    if (groups.length === 0) return ctx.reply('O bot não está em nenhum grupo.')

    let text = '📋 *GRUPOS DO BOT*\n\n'
    groups.forEach((group, i) => {
      const meta = this.store.groupMetadata[group]
      text += `${i + 1}. ${meta?.subject || group}\n`
    })
    ctx.reply(text)
  },

  async transmitir(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    const texto = ctx.q
    if (!texto) return ctx.reply('Use: /transmitir [mensagem]')

    const groups = Object.keys(this.groupsData)
    let count = 0
    for (const group of groups) {
      if (this.groupsData[group].botAtivo !== false) {
        await this.sock.sendMessage(group, { text: texto })
        count++
      }
    }
    ctx.reply(`✅ Mensagem enviada para ${count} grupos.`)
  },

  async statusbot(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)

    const used = process.memoryUsage()
    const uptime = process.uptime()
    const hours = Math.floor(uptime / 3600)
    const minutes = Math.floor((uptime % 3600) / 60)
    const seconds = Math.floor(uptime % 60)

    const text = `📊 *STATUS DO BOT*\n\n` +
      `🏢 Empresa: ${this.companyId}\n` +
      `🤖 Nome: ${this.config.botName}\n` +
      `⏱️ Uptime: ${hours}h ${minutes}m ${seconds}s\n` +
      `💾 RAM: ${(used.heapUsed / 1024 / 1024).toFixed(2)} MB\n` +
      `📊 Grupos: ${Object.keys(this.groupsData).length}\n` +
      `👥 Donos: ${this.config.owners.length}\n` +
      `⭐ VIPs: ${this.config.premiumUsers.length}`

    ctx.reply(text)
  },

  async reiniciar(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    ctx.reply('🔄 Reiniciando o bot...')
    process.exit(1)
  },

  async eval(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    try {
      const result = eval(ctx.q)
      ctx.reply(JSON.stringify(result, null, 2))
    } catch (error) {
      ctx.reply(`Erro: ${error.message}`)
    }
  },

  async block(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.targetUser) return ctx.reply('Marque um usuário para bloquear.')

    await this.sock.updateBlockStatus(ctx.targetUser, 'block')
    ctx.reply('✅ Usuário bloqueado.')
  },

  async unblock(ctx) {
    if (!ctx.isOwner) return ctx.reply(this.config.customMessages.onlyOwnerMsg)
    if (!ctx.targetUser) return ctx.reply('Marque um usuário para desbloquear.')

    await this.sock.updateBlockStatus(ctx.targetUser, 'unblock')
    ctx.reply('✅ Usuário desbloqueado.')
  },

  // ==================== COMANDOS DE ADMINISTRADOR ====================

  async abrirgrupo(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')

    await this.sock.groupSettingUpdate(ctx.from, 'not_announcement')
    ctx.reply('✅ Grupo aberto para todos enviarem mensagens.')
  },

  async fechargrupo(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')

    await this.sock.groupSettingUpdate(ctx.from, 'announcement')
    ctx.reply('✅ Grupo fechado. Apenas admins podem enviar mensagens.')
  },

  async ban(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')
    if (!ctx.targetUser) return ctx.reply('Marque alguém para banir.')

    await this.sock.groupParticipantsUpdate(ctx.from, [ctx.targetUser], 'remove')
    ctx.reply('🚫 Usuário removido do grupo.')
  },

  async banir(ctx) {
    return this.ban.call(this, ctx)
  },

  async add(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')

    const numero = ctx.q
    if (!numero) return ctx.reply('Use: /add [número com código do país]')

    try {
      await this.sock.groupParticipantsUpdate(ctx.from, [`${numero}@s.whatsapp.net`], 'add')
      ctx.reply('✅ Usuário adicionado ao grupo.')
    } catch (error) {
      ctx.reply('❌ Erro ao adicionar usuário. Verifique o número.')
    }
  },

  async promover(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')
    if (!ctx.targetUser) return ctx.reply('Marque alguém para promover.')

    await this.sock.groupParticipantsUpdate(ctx.from, [ctx.targetUser], 'promote')
    ctx.reply('👑 Usuário promovido a admin.')
  },

  async promoveradmin(ctx) {
    return this.promover.call(this, ctx)
  },

  async rebaixar(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.isBotGroupAdmin) return ctx.reply('O bot precisa ser admin para este comando.')
    if (!ctx.targetUser) return ctx.reply('Marque alguém para rebaixar.')

    await this.sock.groupParticipantsUpdate(ctx.from, [ctx.targetUser], 'demote')
    ctx.reply('📉 Usuário rebaixado de admin.')
  },

  async mutar(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.targetUser) return ctx.reply('Marque alguém para mutar.')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    if (!this.groupsData[ctx.from].mutados) this.groupsData[ctx.from].mutados = []
    this.groupsData[ctx.from].mutados.push(ctx.targetUser)
    ctx.reply('🔇 Usuário mutado. Mensagens serão apagadas automaticamente.')
  },

  async desmutar(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.targetUser) return ctx.reply('Marque alguém para desmutar.')

    if (this.groupsData[ctx.from]?.mutados) {
      this.groupsData[ctx.from].mutados = this.groupsData[ctx.from].mutados.filter(u => u !== ctx.targetUser)
    }
    ctx.reply('🔊 Usuário desmutado.')
  },

  async antilink(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const estado = ctx.q.toLowerCase()
    if (!['on', 'off'].includes(estado)) return ctx.reply('Use: /antilink [on/off]')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].antilink = estado === 'on'
    ctx.reply(`✅ Antilink ${estado === 'on' ? 'ativado' : 'desativado'}.`)
  },

  async antiaudio(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const estado = ctx.q.toLowerCase()
    if (!['on', 'off'].includes(estado)) return ctx.reply('Use: /antiaudio [on/off]')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].antiaudio = estado === 'on'
    ctx.reply(`✅ Antiaudio ${estado === 'on' ? 'ativado' : 'desativado'}.`)
  },

  async antifake(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const estado = ctx.q.toLowerCase()
    if (!['on', 'off'].includes(estado)) return ctx.reply('Use: /antifake [on/off]')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].antifake = estado === 'on'
    ctx.reply(`✅ Antifake ${estado === 'on' ? 'ativado' : 'desativado'}.`)
  },

  async antipalavrao(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const estado = ctx.q.toLowerCase()
    if (!['on', 'off'].includes(estado)) return ctx.reply('Use: /antipalavrao [on/off]')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].antipalavrao = estado === 'on'
    ctx.reply(`✅ Antipalavrão ${estado === 'on' ? 'ativado' : 'desativado'}.`)
  },

  async bemvindo(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const estado = ctx.q.toLowerCase()
    if (!['on', 'off'].includes(estado)) return ctx.reply('Use: /bemvindo [on/off]')

    if (!this.groupsData[ctx.from]) this.groupsData[ctx.from] = {}
    this.groupsData[ctx.from].welcome = estado === 'on'
    ctx.reply(`✅ Bem-vindo ${estado === 'on' ? 'ativado' : 'desativado'}.`)
  },

  async marcar(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const texto = ctx.q || 'Todos'
    const members = ctx.groupMembers.map(m => m.id)

    await this.sock.sendMessage(ctx.from, {
      text: texto,
      mentions: members
    })
  },

  async hidetag(ctx) {
    return this.marcar.call(this, ctx)
  },

  async marcartodos(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const texto = ctx.q || '📢 *AVISO PARA TODOS*'

    let text = texto + '\n\n'
    ctx.groupMembers.forEach((m, i) => {
      text += `@${m.id.split('@')[0]}${i < ctx.groupMembers.length - 1 ? '' : ''} `
    })

    await this.sock.sendMessage(ctx.from, {
      text,
      mentions: ctx.groupMembers.map(m => m.id)
    })
  },

  async apagar(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.quotedKey) return ctx.reply('Marque a mensagem que deseja apagar.')

    await this.sock.sendMessage(ctx.from, { delete: { remoteJid: ctx.from, fromMe: true, id: ctx.quotedKey } })
    ctx.reply('✅ Mensagem apagada.')
  },

  async del(ctx) {
    return this.apagar.call(this, ctx)
  },

  async linkgrupo(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)

    try {
      const code = await this.sock.groupInviteCode(ctx.from)
      const link = `https://chat.whatsapp.com/${code}`
      ctx.reply(`🔗 Link do grupo:\n${link}`)
    } catch (error) {
      ctx.reply('❌ Erro ao gerar link do grupo.')
    }
  },

  async redefinirlink(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)

    try {
      await this.sock.groupRevokeInvite(ctx.from)
      const code = await this.sock.groupInviteCode(ctx.from)
      const link = `https://chat.whatsapp.com/${code}`
      ctx.reply(`✅ Link redefinido:\n${link}`)
    } catch (error) {
      ctx.reply('❌ Erro ao redefinir link.')
    }
  },

  async mudarnomegp(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const nome = ctx.q
    if (!nome) return ctx.reply('Use: /mudarnomegp [novo nome]')

    await this.sock.groupUpdateSubject(ctx.from, nome)
    ctx.reply('✅ Nome do grupo alterado.')
  },

  async mudardescgp(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const desc = ctx.q
    if (!desc) return ctx.reply('Use: /mudardescgp [nova descrição]')

    await this.sock.groupUpdateDescription(ctx.from, desc)
    ctx.reply('✅ Descrição do grupo alterada.')
  },

  async mudarfotogp(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.msg.message?.imageMessage) return ctx.reply('Marque uma imagem para usar como foto do grupo.')

    try {
      const buffer = await this.sock.downloadMediaMessage(ctx.msg)
      await this.sock.groupUpdatePicture(ctx.from, buffer)
      ctx.reply('✅ Foto do grupo alterada!')
    } catch (error) {
      ctx.reply('❌ Erro ao alterar foto do grupo.')
    }
  },

  async advertir(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    if (!ctx.targetUser) return ctx.reply('Marque alguém para advertir.')

    if (!this.userData[ctx.targetUser]) this.userData[ctx.targetUser] = { warns: 0 }
    this.userData[ctx.targetUser].warns = (this.userData[ctx.targetUser].warns || 0) + 1
    this.saveUserData()

    const warns = this.userData[ctx.targetUser].warns
    ctx.reply(`⚠️ Usuário advertido (${warns}/3). Na 3ª advertência será banido.`)

    if (warns >= 3) {
      await this.sock.groupParticipantsUpdate(ctx.from, [ctx.targetUser], 'remove')
      ctx.reply('🚫 Usuário banido por acumular 3 advertências.')
    }
  },

  async limparchat(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)

    const longText = '꧁══════════════════════════꧂\n'.repeat(50)
    await this.sock.sendMessage(ctx.from, { text: longText })
    ctx.reply('✅ Chat limpo.')
  },

  async sorteio(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const premio = ctx.q || 'Um prêmio misterioso'

    const randomMember = ctx.groupMembers[Math.floor(Math.random() * ctx.groupMembers.length)]
    const winner = randomMember.id.split('@')[0]

    ctx.reply(`🎉 *SORTEIO*\n\n🏆 Vencedor: @${winner}\n🎁 Prêmio: ${premio}`, { mentions: [randomMember.id] })
  },

  async enquete(ctx) {
    if (!ctx.isGroupAdmin) return ctx.reply(this.config.customMessages.onlyAdminMsg)
    const args = ctx.args
    if (args.length < 4) return ctx.reply('Use: /enquete [pergunta | op1 | op2 | op3]')

    const pergunta = args.join(' ').split('|')[0].trim()
    const opcoes = args.join(' ').split('|').slice(1).map(o => o.trim())

    await this.sock.sendMessage(ctx.from, {
      poll: {
        name: pergunta,
        values: opcoes,
        selectableCount: 1
      }
    })
  },

  // ==================== COMANDOS DE PERFIL E UTILIDADES ====================

  async menu(ctx) {
    let text = `${this.config.customMessages.menuHeader}\n\n`
    text += `📅 ${ctx.date} - ${ctx.time}\n`
    text += `🌙 ${ctx.day}\n\n`
    text += `👑 *Comandos do Dono*\n`
    text += `/addbotgp, /sairgp, /botoff, /boton\n`
    text += `/setnomebot, /setfotobot, /setprefixo\n`
    text += `/addpremium, /delpremium, /listagp\n`
    text += `/transmitir, /statusbot, /reiniciar\n\n`
    text += `🛡️ *Comandos de Admin*\n`
    text += `/abrirgrupo, /fechargrupo, /ban, /add\n`
    text += `/promover, /rebaixar, /mutar, /desmutar\n`
    text += `/antilink, /antiaudio, /antifake, /bemvindo\n`
    text += `/marcar, /apagar, /linkgrupo, /enquete\n\n`
    text += `👤 *Comandos de Perfil*\n`
    text += `/perfil, /rankativo, /menu, /regras\n`
    text += `/infogp, /ping, /dono, /clima\n\n`
    text += `🎮 *Jogos*\n`
    text += `/velha, /forca, /ppt, /caraoucoroa\n`
    text += `/dado, /roletarussa, /cassino, /pescar\n\n`
    text += `🎉 *Diversão*\n`
    text += `/bebado, /beijo, /tapa, /ship\n`
    text += `/gado, /corno, /gay, /ship\n`
    text += `/feio, /bonito, /qi, /sorte\n\n`
    text += `${this.config.customMessages.menuFooter}`

    if (this.config.botImage) {
      await ctx.sendImage(this.config.botImage, text)
    } else {
      ctx.reply(text)
    }
  },

  async ajuda(ctx) {
    return this.menu.call(this, ctx)
  },

  async perfil(ctx) {
    const target = ctx.targetUser || ctx.sender
    const targetNumber = target.split('@')[0]

    let profilePic = ''
    try {
      profilePic = await this.sock.profilePictureUrl(target, 'image')
    } catch (error) {
      profilePic = 'https://i.imgur.com/7pX0C8R.png'
    }

    const userData = this.userData[target] || { level: 1, xp: 0, warns: 0 }
    const isAdmin = ctx.groupAdmins.includes(target)
    const isPremium = this.config.premiumUsers.includes(target)
    const isOwner = this.config.owners.includes(target)

    const role = isOwner ? '👑 Dono do Bot' : isAdmin ? '🛡️ Admin' : isPremium ? '⭐ VIP' : '👤 Membro'

    const text = `👤 *PERFIL*\n\n` +
      `📱 Número: ${targetNumber}\n` +
      `👤 Nome: ${ctx.pushName}\n` +
      `🎭 Cargo: ${role}\n` +
      `⭐ Nível: ${userData.level}\n` +
      `💎 XP: ${userData.xp}\n` +
      `⚠️ Advertências: ${userData.warns || 0}\n` +
      `🎨 Beleza: ${Math.floor(Math.random() * 100)}%\n` +
      `🍀 Sorte: ${Math.floor(Math.random() * 100)}%\n` +
      `💕 Status: ${Math.random() > 0.5 ? 'Solteiro(a)' : 'Namorando'}`

    await ctx.sendImage(profilePic, text)
  },

  async rankativo(ctx) {
    const rankings = Object.entries(this.userData)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => (b.xp || 0) - (a.xp || 0))
      .slice(0, 10)

    let text = '🏆 *RANKING DE ATIVIDADE*\n\n'
    rankings.forEach((user, i) => {
      const emoji = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`
      text += `${emoji} @${user.id.split('@')[0]} - ${user.xp || 0} XP\n`
    })

    ctx.reply(text, { mentions: rankings.map(u => u.id) })
  },

  async sticker(ctx) {
    if (!ctx.msg.message?.imageMessage && !ctx.msg.message?.videoMessage) {
      return ctx.reply('Marque uma imagem ou vídeo para transformar em figurinha.')
    }

    try {
      const buffer = await this.sock.downloadMediaMessage(ctx.msg)
      await ctx.sendSticker(buffer)
      ctx.react('✅')
    } catch (error) {
      ctx.reply('❌ Erro ao criar figurinha.')
    }
  },

  async fig(ctx) {
    return this.sticker.call(this, ctx)
  },

  async toimg(ctx) {
    if (!ctx.msg.message?.stickerMessage) return ctx.reply('Marque uma figurinha.')

    try {
      const buffer = await this.sock.downloadMediaMessage(ctx.msg)
      await ctx.sendImage(buffer, '✅ Figurinha convertida em imagem!')
    } catch (error) {
      ctx.reply('❌ Erro ao converter figurinha.')
    }
  },

  async attp(ctx) {
    const texto = ctx.q
    if (!texto) return ctx.reply('Use: /attp [texto]')

    try {
      const url = `https://some-external-api.com/attp?text=${encodeURIComponent(texto)}`
      await ctx.sendImage(url, '✅ Figurinha de texto criada!')
    } catch (error) {
      ctx.reply('❌ Erro ao criar figurinha de texto.')
    }
  },

  async ping(ctx) {
    const start = Date.now()
    await ctx.reply('🏓 Ping...')
    const end = Date.now()
    ctx.reply(`🏓 Pong! ${end - start}ms`)
  },

  async dono(ctx) {
    let text = '👑 *DONOS DO BOT*\n\n'
    this.config.owners.forEach(owner => {
      text += `@${owner.split('@')[0]}\n`
    })
    ctx.reply(text, { mentions: this.config.owners })
  },

  async regras(ctx) {
    if (!ctx.groupDesc) return ctx.reply('Este grupo não tem descrição/regras.')
    ctx.reply(`📜 *REGRAS DO GRUPO*\n\n${ctx.groupDesc}`)
  },

  async infogp(ctx) {
    const text = `📊 *INFORMAÇÕES DO GRUPO*\n\n` +
      `📛 Nome: ${ctx.groupName}\n` +
      `👥 Membros: ${ctx.groupMembers.length}\n` +
      `🛡️ Admins: ${ctx.groupAdmins.length}\n` +
      `📝 Descrição: ${ctx.groupDesc ? 'Sim' : 'Não'}\n` +
      `🤖 Bot Ativo: ${this.groupsData[ctx.from]?.botAtivo !== false ? 'Sim' : 'Não'}\n` +
      `🔗 Antilink: ${this.groupsData[ctx.from]?.antilink ? 'Sim' : 'Não'}\n` +
      `🎵 Antiaudio: ${this.groupsData[ctx.from]?.antiaudio ? 'Sim' : 'Não'}`

    ctx.reply(text)
  },

  async clima(ctx) {
    const cidade = ctx.q
    if (!cidade) return ctx.reply('Use: /clima [nome da cidade]')

    try {
      const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather?q=${cidade}&appid=SUA_API_KEY&units=metric&lang=pt_br`)
      const data = response.data

      const text = `🌤️ *CLIMA EM ${data.name}*\n\n` +
        `🌡️ Temperatura: ${data.main.temp}°C\n` +
        `🌡️ Sensação: ${data.main.feels_like}°C\n` +
        `💧 Umidade: ${data.main.humidity}%\n` +
        `💨 Vento: ${data.wind.speed} m/s\n` +
        `☁️ Condição: ${data.weather[0].description}`

      ctx.reply(text)
    } catch (error) {
      ctx.reply('❌ Cidade não encontrada.')
    }
  },

  async cep(ctx) {
    const cep = ctx.q.replace(/\D/g, '')
    if (cep.length !== 8) return ctx.reply('Use: /cep [8 dígitos do CEP]')

    try {
      const response = await axios.get(`https://viacep.com.br/ws/${cep}/json/`)
      const data = response.data

      const text = `📍 *ENDEREÇO*\n\n` +
        `🏠 Logradouro: ${data.logradouro}\n` +
        `🏘️ Bairro: ${data.bairro}\n` +
        `🏙️ Cidade: ${data.localidade}\n` +
        `🗺️ UF: ${data.uf}\n` +
        `📮 CEP: ${data.cep}`

      ctx.reply(text)
    } catch (error) {
      ctx.reply('❌ CEP não encontrado.')
    }
  },

  async traduzir(ctx) {
    const idioma = ctx.args[0]
    const texto = ctx.args.slice(1).join(' ')
    if (!idioma || !texto) return ctx.reply('Use: /traduzir [idioma] [texto]')

    try {
      const response = await axios.get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=pt|${idioma}`)
      ctx.reply(`🌐 *TRADUÇÃO*\n\n${response.data.responseData.translatedText}`)
    } catch (error) {
      ctx.reply('❌ Erro ao traduzir.')
    }
  },

  async calcular(ctx) {
    const expressao = ctx.q
    if (!expressao) return ctx.reply('Use: /calcular [expressão matemática]')

    try {
      const resultado = eval(expressao)
      ctx.reply(`🧮 *CÁLCULO*\n\n${expressao} = ${resultado}`)
    } catch (error) {
      ctx.reply('❌ Expressão inválida.')
    }
  },

  async encurtar(ctx) {
    const url = ctx.q
    if (!url) return ctx.reply('Use: /encurtar [URL]')

    try {
      const response = await axios.post('https://tinyurl.com/api-create.php', { url })
      ctx.reply(`🔗 *LINK ENCURTADO*\n\n${response.data}`)
    } catch (error) {
      ctx.reply('❌ Erro ao encurtar link.')
    }
  },

  async tts(ctx) {
    const texto = ctx.q
    if (!texto) return ctx.reply('Use: /tts [texto]')

    try {
      const response = await axios.get(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(texto)}&tl=pt&client=tw-ob`, { responseType: 'arraybuffer' })
      await ctx.sendAudio(response.data, true)
    } catch (error) {
      ctx.reply('❌ Erro ao gerar áudio.')
    }
  },

  async play(ctx) {
    const musica = ctx.q
    if (!musica) return ctx.reply('Use: /play [nome da música]')

    // Estrutura pronta para integração com API de música
    ctx.reply('🎵 *BUSCANDO MÚSICA...*\n\nEste comando requer integração com API de música (YouTube, Spotify, etc.)')
  },

  async pinterest(ctx) {
    const busca = ctx.q
    if (!busca) return ctx.reply('Use: /pinterest [termo de busca]')

    try {
      const response = await axios.get(`https://some-external-api.com/pinterest?q=${encodeURIComponent(busca)}`)
      const images = response.data.images || []
      if (images.length > 0) {
        await ctx.sendImage(images[0], `📸 *PINTEREST: ${busca}*`)
      } else {
        ctx.reply('❌ Nenhuma imagem encontrada.')
      }
    } catch (error) {
      ctx.reply('❌ Erro ao buscar imagem.')
    }
  },

  async afk(ctx) {
    const motivo = ctx.q || 'Ausente'
    if (!this.userData[ctx.sender]) this.userData[ctx.sender] = {}
    this.userData[ctx.sender].afk = true
    this.userData[ctx.sender].afkReason = motivo
    this.userData[ctx.sender].afkTime = Date.now()
    this.saveUserData()

    ctx.reply(`😴 *AFK ATIVADO*\n\nMotivo: ${motivo}`)
  },

  async level(ctx) {
    const userData = this.userData[ctx.sender] || { level: 1, xp: 0 }
    const nextLevel = userData.level * 100
    const progress = (userData.xp / nextLevel) * 100

    const text = `⭐ *NÍVEL: ${userData.level}*\n\n` +
      `💎 XP: ${userData.xp}/${nextLevel}\n` +
      `📊 Progresso: ${progress.toFixed(1)}%\n` +
      `[${'█'.repeat(Math.floor(progress / 10))}${'░'.repeat(10 - Math.floor(progress / 10))}]`

    ctx.reply(text)
  },

  // ==================== JOGOS E MINI-GAMES ====================

  async velha(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para jogar da velha.')

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].velha = {
      player1: ctx.sender,
      player2: ctx.targetUser,
      board: ['', '', '', '', '', '', '', '', ''],
      turn: ctx.sender,
      active: true
    }

    const board = '1️⃣|2️⃣|3️⃣\n-+-+--+-\n4️⃣|5️⃣|6️⃣\n-+-+--+-\n7️⃣|8️⃣|9️⃣'
    ctx.reply(`🎮 *JOGO DA VELHA*\n\n${board}\n\n@${ctx.sender.split('@')[0]} vs @${ctx.targetUser.split('@')[0]}\n\nUse /jogar [1-9] para jogar.`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async jogar(ctx) {
    const jogo = this.gamesData[ctx.from]?.velha
    if (!jogo || !jogo.active) return ctx.reply('Não há jogo da velha ativo.')

    const pos = parseInt(ctx.q) - 1
    if (isNaN(pos) || pos < 0 || pos > 8) return ctx.reply('Use: /jogar [1-9]')

    if (jogo.turn !== ctx.sender) return ctx.reply('Não é sua vez!')
    if (jogo.board[pos] !== '') return ctx.reply('Posição já ocupada!')

    const symbol = jogo.turn === jogo.player1 ? '❌' : '⭕'
    jogo.board[pos] = symbol
    jogo.turn = jogo.turn === jogo.player1 ? jogo.player2 : jogo.player1

    // Verificar vitória
    const winPatterns = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ]

    for (const pattern of winPatterns) {
      if (jogo.board[pattern[0]] && jogo.board[pattern[0]] === jogo.board[pattern[1]] && jogo.board[pattern[1]] === jogo.board[pattern[2]) {
        jogo.active = false
        const winner = jogo.board[pattern[0]] === '❌' ? jogo.player1 : jogo.player2
        ctx.reply(`🎉 *VITÓRIA!*\n\n@${winner.split('@')[0]} ganhou!`, { mentions: [winner] })
        return
      }
    }

    // Verificar empate
    if (!jogo.board.includes('')) {
      jogo.active = false
      ctx.reply('🤝 *EMPATE!*')
      return
    }

    // Mostrar tabuleiro atualizado
    const displayBoard = jogo.board.map((cell, i) => cell || ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'][i]).join('|')
    const formatted = displayBoard.replace(/\|/g, '|').replace(/1️⃣2️⃣3️⃣/g, '1️⃣|2️⃣|3️⃣').replace(/4️⃣5️⃣6️⃣/g, '4️⃣|5️⃣|6️⃣').replace(/7️⃣8️⃣9️⃣/g, '7️⃣|8️⃣|9️⃣')
    ctx.reply(`🎮 *JOGO DA VELHA*\n\n${formatted}\n\nVez de @${jogo.turn.split('@')[0]}`, { mentions: [jogo.turn] })
  },

  async forca(ctx) {
    const palavras = ['javascript', 'programacao', 'computador', 'desenvolvimento', 'bot', 'whatsapp', 'krypton']
    const palavra = palavras[Math.floor(Math.random() * palavras.length)]

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].forca = {
      word: palavra,
      guessed: [],
      wrong: 0,
      maxWrong: 6,
      active: true
    }

    const display = palavra.split('').map(l => this.gamesData[ctx.from].forca.guessed.includes(l) ? l : '_').join(' ')
    ctx.reply(`🎮 *JOGO DA FORCA*\n\n${display}\n\nErros: ${this.gamesData[ctx.from].forca.wrong}/${this.gamesData[ctx.from].forca.maxWrong}\n\nUse /letra [x] para tentar.`)
  },

  async letra(ctx) {
    const jogo = this.gamesData[ctx.from]?.forca
    if (!jogo || !jogo.active) return ctx.reply('Não há jogo da forca ativo.')

    const letra = ctx.q.toLowerCase()
    if (!letra || letra.length !== 1) return ctx.reply('Use: /letra [x]')

    if (jogo.guessed.includes(letra)) return ctx.reply('Você já tentou essa letra!')

    jogo.guessed.push(letra)

    if (!jogo.word.includes(letra)) {
      jogo.wrong++
      if (jogo.wrong >= jogo.maxWrong) {
        jogo.active = false
        ctx.reply(`💀 *GAME OVER!*\n\nA palavra era: ${jogo.word}`)
        return
      }
    }

    const display = jogo.word.split('').map(l => jogo.guessed.includes(l) ? l : '_').join(' ')

    if (!display.includes('_')) {
      jogo.active = false
      ctx.reply(`🎉 *VITÓRIA!*\n\nA palavra era: ${jogo.word}`)
      return
    }

    ctx.reply(`🎮 *JOGO DA FORCA*\n\n${display}\n\nErros: ${jogo.wrong}/${jogo.maxWrong}`)
  },

  async ppt(ctx) {
    const opcoes = ['pedra', 'papel', 'tesoura']
    const escolha = ctx.q.toLowerCase()
    if (!opcoes.includes(escolha)) return ctx.reply('Use: /ppt [pedra/papel/tesoura]')

    const botChoice = opcoes[Math.floor(Math.random() * 3)]

    if (escolha === botChoice) {
      ctx.reply(`🤝 *EMPATE!*\n\nVocê: ${escolha}\nBot: ${botChoice}`)
    } else if (
      (escolha === 'pedra' && botChoice === 'tesoura') ||
      (escolha === 'papel' && botChoice === 'pedra') ||
      (escolha === 'tesoura && botChoice === 'papel')
    ) {
      ctx.reply(`🎉 *VOCÊ GANHOU!*\n\nVocê: ${escolha}\nBot: ${botChoice}`)
    } else {
      ctx.reply(`😢 *VOCÊ PERDEU!*\n\nVocê: ${escolha}\nBot: ${botChoice}`)
    }
  },

  async caraoucoroa(ctx) {
    const resultado = Math.random() > 0.5 ? '🪙 Cara' : '🪙 Coroa'
    ctx.reply(`🎲 *CARA OU COROA*\n\nResultado: ${resultado}`)
  },

  async dado(ctx) {
    const resultado = Math.floor(Math.random() * 6) + 1
    const emojis = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']
    ctx.reply(`🎲 *DADO*\n\nResultado: ${emojis[resultado - 1]} (${resultado})`)
  },

  async roletarussa(ctx) {
    const resultado = Math.random() < 0.1667 // 1/6 de chance

    if (resultado) {
      ctx.reply('💥 *BANG!* Você perdeu!\n\n🎭 Isso foi apenas uma brincadeira. Nada aconteceu!')
    } else {
      ctx.reply('🎰 *SAFE!* Você sobreviveu desta vez.')
    }
  },

  async akinator(ctx) {
    return this.adivinhe.call(this, ctx)
  },

  async adivinhe(ctx) {
    const numero = Math.floor(Math.random() * 100) + 1

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].adivinhe = {
      number: numero,
      attempts: 0,
      maxAttempts: 10,
      active: true
    }

    ctx.reply('🎮 *ADIVINHE O NÚMERO*\n\nPensei em um número de 1 a 100.\nVocê tem 10 tentativas!\n\nUse /adivinhe [número] para tentar.')
  },

  async anagrama(ctx) {
    const palavras = ['bot', 'krypton', 'grupo', 'jogo', 'tempo']
    const palavra = palavras[Math.floor(Math.random() * palavras.length)]
    const embaralhada = palavra.split('').sort(() => Math.random() - 0.5).join('')

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].anagrama = {
      word: palavra,
      scrambled: embaralhada,
      active: true
    }

    ctx.reply(`🎮 *ANAGRAMA*\n\nEmbaralhe: ${embaralhada.toUpperCase()}\n\nResponda com a palavra correta!`)
  },

  async matematica(ctx) {
    const a = Math.floor(Math.random() * 10) + 1
    const b = Math.floor(Math.random() * 10) + 1
    const operacoes = ['+', '-', '*']
    const op = operacoes[Math.floor(Math.random() * 3)]

    let resposta
    if (op === '+') resposta = a + b
    else if (op === '-') resposta = a - b
    else resposta = a * b

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].matematica = {
      answer: resposta,
      active: true
    }

    ctx.reply(`🧮 *DESAFIO MATEMÁTICO*\n\nQuanto é ${a} ${op === '*' ? '×' : op} ${b}?\n\nResponda com o resultado!`)
  },

  async quiz(ctx) {
    const perguntas = [
      { q: 'Qual é a capital do Brasil?', a: 'brasília' },
      { q: 'Quanto é 2 + 2?', a: '4' },
      { q: 'Qual é o maior planeta do sistema solar?', a: 'júpiter' },
      { q: 'Quem descobriu o Brasil?', a: 'pedro álvares cabral' },
      { q: 'Qual é o símbolo químico da água?', a: 'h2o' }
    ]

    const pergunta = perguntas[Math.floor(Math.random() * perguntas.length)]

    if (!this.gamesData[ctx.from]) this.gamesData[ctx.from] = {}
    this.gamesData[ctx.from].quiz = {
      answer: pergunta.a,
      active: true
    }

    ctx.reply(`❓ *QUIZ*\n\n${pergunta.q}`)
  },

  async cassino(ctx) {
    return this.slot.call(this, ctx)
  },

  async slot(ctx) {
    const emojis = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣']
    const r1 = emojis[Math.floor(Math.random() * emojis.length)]
    const r2 = emojis[Math.floor(Math.random() * emojis.length)]
    const r3 = emojis[Math.floor(Math.random() * emojis.length)]

    if (r1 === r2 && r2 === r3) {
      ctx.reply(`🎰 *CAÇA-NÍQUEL*\n\n${r1}|${r2}|${r3}\n\n🎉 *JACKPOT!* Você ganhou!`)
    } else if (r1 === r2 || r2 === r3 || r1 === r3) {
      ctx.reply(`🎰 *CAÇA-NÍQUEL*\n\n${r1}|${r2}|${r3}\n\n✅ Quase! Você ganhou um prêmio menor.`)
    } else {
      ctx.reply(`🎰 *CAÇA-NÍQUEL*\n\n${r1}|${r2}|${r3}\n\n❌ Tente novamente!`)
    }
  },

  async duelo(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para duelar.')

    const hp1 = 100
    const hp2 = 100
    const damage1 = Math.floor(Math.random() * 20) + 5
    const damage2 = Math.floor(Math.random() * 20) + 5

    ctx.reply(`⚔️ *DUELO*\n\n@${ctx.sender.split('@')[0]} vs @${ctx.targetUser.split('@')[0]}\n\n⚔️ ${ctx.pushName} causou ${damage1} de dano!\n⚔️ @${ctx.targetUser.split('@')[0]} causou ${damage2} de dano!\n\nHP: ${hp1 - damage2} vs ${hp2 - damage1}`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async pescar(ctx) {
    const itens = ['🐟 Peixe comum', '🐠 Peixe raro', '🦐 Camarão', '🦀 Caranguejo', '🐡 Peixe-balão', '🦈 Tubarão', '🐋 Baleia', '👢 Bota velha']
    const item = itens[Math.floor(Math.random() * itens.length)]

    if (!this.userData[ctx.sender]) this.userData[ctx.sender] = { coins: 0 }
    this.userData[ctx.sender].coins = (this.userData[ctx.sender].coins || 0) + Math.floor(Math.random() * 10) + 1
    this.saveUserData()

    ctx.reply(`🎣 *PESCA*\n\nVocê pescou: ${item}\n💰 +${Math.floor(Math.random() * 10) + 1} moedas`)
  },

  async minerar(ctx) {
    const recursos = ['⛏️ Pedra', '💎 Diamante', '🪨 Ferro', '🥇 Ouro', '⚫ Carvão', '🔩 Metal', '💎 Rubi', '📀 Ouro raro']
    const recurso = recursos[Math.floor(Math.random() * recursos.length)]

    if (!this.userData[ctx.sender]) this.userData[ctx.sender] = { coins: 0 }
    this.userData[ctx.sender].coins = (this.userData[ctx.sender].coins || 0) + Math.floor(Math.random() * 15) + 1
    this.saveUserData()

    ctx.reply(`⛏️ *MINERAÇÃO*\n\nVocê encontrou: ${recurso}\n💰 +${Math.floor(Math.random() * 15) + 1} moedas`)
  },

  async saldo(ctx) {
    const coins = this.userData[ctx.sender]?.coins || 0
    ctx.reply(`💰 *SALDO*\n\n@${ctx.sender.split('@')[0]} tem ${coins} moedas.`)
  },

  async rankricos(ctx) {
    const rankings = Object.entries(this.userData)
      .map(([id, data]) => ({ id, coins: data.coins || 0 }))
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 10)

    let text = '💰 *RANKING DE RICOS*\n\n'
    rankings.forEach((user, i) => {
      const emoji = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`
      text += `${emoji} @${user.id.split('@')[0]} - ${user.coins} moedas\n`
    })

    ctx.reply(text, { mentions: rankings.map(u => u.id) })
  },

  // ==================== COMANDOS DE INTERAÇÃO E DIVERSÃO ====================

  async bebado(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    const frases = [
      'Ta dando ruim ai né?',
      'Vai pra casa dormir!',
      'Só uma cervejinha...',
      'Já bebeu demais!',
      'Chama o Uber!',
      'Pegando no pé!'
    ]
    const frase = frases[Math.floor(Math.random() * frases.length)]

    ctx.reply(`🍺 *MEDIDOR DE EMBRIAGUEZ*\n\n@${target.split('@')[0]} está ${nivel}% bêbado!\n\n"${frase}"`, { mentions: [target] })
  },

  async beijo(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para beijar.')
    ctx.reply(`💋 *BEIJO*\n\n@${ctx.sender.split('@')[0]} deu um beijo em @${ctx.targetUser.split('@')[0]} 💕`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async tapa(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para dar um tapa.')
    ctx.reply(`👋 *TAPA*\n\n@${ctx.sender.split('@')[0]} deu um tapa em @${ctx.targetUser.split('@')[0]}! 💥`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async abraco(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para abraçar.')
    ctx.reply(`🤗 *ABRAÇO*\n\n@${ctx.sender.split('@')[0]} deu um abraço em @${ctx.targetUser.split('@')[0]}! 💕`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async chute(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para chutar.')
    ctx.reply(`🦵 *CHUTE*\n\n@${ctx.sender.split('@')[0]} chutou @${ctx.targetUser.split('@')[0]}! 💥`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async soco(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para socar.')
    ctx.reply(`👊 *SOCO*\n\n@${ctx.sender.split('@')[0]} socou @${ctx.targetUser.split('@')[0]}! 💥`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async ship(ctx) {
    const args = ctx.mentionedJid
    if (args.length < 2) return ctx.reply('Marque duas pessoas para shippar.')

    const compatibilidade = Math.floor(Math.random() * 100) + 1
    let resultado = ''
    if (compatibilidade > 80) resultado = '💕 Perfeito para casar!'
    else if (compatibilidade > 60) resultado = '😍 Muito bom!'
    else if (compatibilidade > 40) resultado = '😐 Pode dar certo...'
    else resultado = '💔 Não é o par ideal.'

    ctx.reply(`💘 *SHIP*\n\n@${args[0].split('@')[0]} + @${args[1].split('@')[0]}\n\nCompatibilidade: ${compatibilidade}%\n${resultado}`, { mentions: args })
  },

  async casar(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para casar.')

    if (!this.userData[ctx.sender]) this.userData[ctx.sender] = {}
    if (!this.userData[ctx.targetUser]) this.userData[ctx.targetUser] = {}

    this.userData[ctx.sender].married = ctx.targetUser
    this.userData[ctx.targetUser].married = ctx.sender
    this.saveUserData()

    ctx.reply(`💍 *CASAMENTO*\n\n@${ctx.sender.split('@')[0]} casou-se com @${ctx.targetUser.split('@')[0]}! 💕`, { mentions: [ctx.sender, ctx.targetUser] })
  },

  async divorciar(ctx) {
    if (!this.userData[ctx.sender]?.married) return ctx.reply('Você não está casado.')

    const partner = this.userData[ctx.sender].married
    delete this.userData[ctx.sender].married
    if (this.userData[partner]) delete this.userData[partner].married
    this.saveUserData()

    ctx.reply(`💔 *DIVÓRCIO*\n\n@${ctx.sender.split('@')[0]} divorciou-se de @${partner.split('@')[0]}.`, { mentions: [ctx.sender, partner] })
  },

  async gado(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🐂 *MEDIDOR DE GADO*\n\n@${target.split('@')[0]} é ${nivel}% gado! 🐮`, { mentions: [target] })
  },

  async corno(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🦌 *MEDIDOR DE CORNO*\n\n@${target.split('@')[0]} é ${nivel}% corno! 🦌`, { mentions: [target] })
  },

  async gay(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🏳️‍🌈 *MEDIDOR GAY*\n\n@${target.split('@')[0]} é ${nivel}% gay! 🌈`, { mentions: [target] })
  },

  async feio(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🤢 *MEDIDOR DE FEIURA*\n\n@${target.split('@')[0]} é ${nivel}% feio! 😱`, { mentions: [target] })
  },

  async bonito(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`😍 *MEDIDOR DE BELEZA*\n\n@${target.split('@')[0]} é ${nivel}% bonito! 💕`, { mentions: [target] })
  },

  async qi(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🧠 *MEDIDOR DE QI*\n\n@${target.split('@')[0]} tem QI de ${nivel}! 🧠`, { mentions: [target] })
  },

  async sorte(ctx) {
    const target = ctx.targetUser || ctx.sender
    const nivel = Math.floor(Math.random() * 100)
    ctx.reply(`🍀 *SORTE DO DIA*\n\n@${target.split('@')[0]} tem ${nivel}% de sorte hoje! 🍀`, { mentions: [target] })
  },

  async programa(ctx) {
    const target = ctx.targetUser || ctx.sender
    const valor = Math.floor(Math.random() * 1000000) + 1000
    const frases = [
      'Ta programado para',
      'Já ta rodando o programa há',
      'Faltam',
      'Programa iniciado há'
    ]
    const frase = frases[Math.floor(Math.random() * frases.length)]

    ctx.reply(`📺 *PROGRAMA*\n\n@${target.split('@')[0]} ${frase} ${valor} reais! 💰`, { mentions: [target] })
  },

  async fbi(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para alertar o FBI.')

    ctx.reply(`🚨 *ALERTA FBI*\n\n@${ctx.targetUser.split('@')[0]} foi localizado pelo FBI! 🚔`, { mentions: [ctx.targetUser] })
  },

  async prisao(ctx) {
    if (!ctx.targetUser) return ctx.reply('Marque alguém para prender.')

    const motivos = ['roubar banco', 'cometer crime cibernético', 'furtar candies', 'ser muito bonito', 'existir', 'ser meme', 'floodar o grupo']
    const motivo = motivos[Math.floor(Math.random() * motivos.length)]
    const tempo = Math.floor(Math.random() * 100) + 1

    ctx.reply(`🚔 *PRISÃO*\n\n@${ctx.targetUser.split('@')[0]} foi preso por ${motivo}!\n\nPena: ${tempo} anos! 🏢`, { mentions: [ctx.targetUser] })
  },

  async verdade(ctx) {
    const perguntas = [
      'Qual é o seu segredo mais vergonhoso?',
      'Quem é o seu crush no grupo?',
      'Já mentiu para alguém que ama?',
      'Qual é a coisa mais estranha que você já fez?',
      'Qual é o seu maior medo?',
      'Já traiu alguém?',
      'Qual é a sua fantasia mais secreta?'
    ]
    const pergunta = perguntas[Math.floor(Math.random() * perguntas.length)]

    ctx.reply(`🔴 *VERDADE*\n\n${pergunta}`)
  },

  async desafio(ctx) {
    const desafios = [
      'Envie uma foto do seu pé.',
      'Cante uma música no áudio.',
      'Faça 10 flexões.',
      'Envie uma foto engraçada sua.',
      'Imite um animal no áudio.',
      'Diga algo engraçado.',
      'Faça uma pose engraçada e envie foto.'
    ]
    const desafio = desafios[Math.floor(Math.random() * desafios.length)]

    ctx.reply(`🟢 *DESAFIO*\n\n${desafio}`)
  },

  async cantada(ctx) {
    const cantadas = [
      'Você sabia que seu nome parece no dicionário? Fica ao lado de "linda".',
      'Se beleza fosse crime, você estaria cumprindo prisão perpétua.',
      'Seus pais devem ser padeiros, porque você é um pão!',
      'Você tem um mapa? Me perdi no teus olhos.',
      'Seu nome deve ser Wi-Fi, porque estou sentindo uma conexão.',
      'Você acredita em amor à primeira vista ou preciso passar de novo?',
      'Se fosse um café, você seria descafeinado, porque é muito forte!',
      'Você tem um Band-Aid? Me cortei ao cair por você.'
    ]
    const cantada = cantadas[Math.floor(Math.random() * cantadas.length)]

    ctx.reply(`💕 *CANTADA*\n\n${cantada}`)
  },

  async piada(ctx) {
    const piadas = [
      'Por que o robô foi ao psicólogo? Porque estava com parafuso solto!',
      'O que o zero disse pro oito? Belo cinto!',
      'Por que o computador foi ao médico? Porque estava com vírus!',
      'O que o pato disse para a pata? Vamos quack quack!',
      'Por que a estrela não vai para a praia? Porque ela não quer se queimar.',
      'O que o zero disse pro oito? Belo cinto!',
      'Por que o cavalo não usa óculos? Porque já tem esmo-lo!'
    ]
    const piada = piadas[Math.floor(Math.random() * piadas.length)]

    ctx.reply(`😂 *PIADA*\n\n${piada}`)
  },

  async conselho(ctx) {
    const conselhos = [
      'Acredite em você mesmo e você será inestimável.',
      'Nunca desista dos seus sonhos.',
      'O sucesso vem da persistência.',
      'Seja gentil sempre.',
      'Aprenda com seus erros.',
      'Valorize quem te ama.',
      'Não leve a vida tão a sério.'
    ]
    const conselho = conselhos[Math.floor(Math.random() * conselhos.length)]

    ctx.reply(`💡 *CONSELHO*\n\n${conselho}`)
  },

  async fraseanime(ctx) {
    const frases = [
      'Aquele que não quer esforçar não deve surpreender-se quando não obtiver resultados.',
      'Se você não tem coragem de começar, você já está derrotado.',
      'Não é sobre o quão forte você bate, é sobre o quão forte você pode ser atingido e continuar avançando.',
      'As pessoas mudam quando percebem que são importantes para alguém.',
      'A felicidade não é algo pronto. Ela vem das suas próprias ações.'
    ]
    const frase = frases[Math.floor(Math.random() * frases.length)]

    ctx.reply(`🎬 *FRASE DE ANIME*\n\n"${frase}"`)
  },

  async top5(ctx) {
    const tema = ctx.q || 'mais aleatório'
    const membros = ctx.groupMembers
    const selecionados = []

    for (let i = 0; i < 5 && membros.length > 0; i++) {
      const index = Math.floor(Math.random() * membros.length)
      selecionados.push(membros.splice(index, 1)[0])
    }

    let text = `🏆 *TOP 5: ${tema.toUpperCase()}*\n\n`
    selecionados.forEach((m, i) => {
      text += `${i + 1}. @${m.id.split('@')[0]}\n`
    })

    ctx.reply(text, { mentions: selecionados.map(m => m.id) })
  },

  async chance(ctx) {
    const pergunta = ctx.q
    if (!pergunta) return ctx.reply('Use: /chance [pergunta]')

    const chance = Math.floor(Math.random() * 100) + 1
    ctx.reply(`🎲 *CHANCE*\n\n${pergunta}\n\nChance: ${chance}%`)
  },

  async sn(ctx) {
    const pergunta = ctx.q
    if (!pergunta) return ctx.reply('Use: /sn [pergunta]')

    const respostas = ['Sim', 'Não', 'Talvez', 'Com certeza', 'Jamais', 'Provavelmente', 'Depende', 'Claro que não!']
    const resposta = respostas[Math.floor(Math.random() * respostas.length)]

    ctx.reply(`🎱 *SIM OU NÃO*\n\n${pergunta}\n\n${resposta}`)
  }
}
