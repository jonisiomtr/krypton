const express = require('express')
const fs = require('fs')
const path = require('path')

const router = express.Router()

// ========================
// MÓDULO BOT ANIME GRUPOS
// ========================

// Middleware para obter companyId do token
const getCompanyId = (req) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (token) {
    try {
      const jwt = require('jsonwebtoken')
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'krypton-secret-key')
      return decoded.companyId
    } catch (error) {
      console.error('Erro ao decodificar token:', error)
    }
  }
  return req.params.companyId
}

// OBTER CONFIGURAÇÃO DO BOT
router.get('/:companyId', async (req, res) => {
  try {
    const companyId = getCompanyId(req)
    const tenantsDir = path.join(__dirname, '../../tenants')
    const companyDir = path.join(tenantsDir, companyId)

    // Verificar se a empresa existe
    if (!fs.existsSync(companyDir)) {
      return res.status(404).json({ error: 'Empresa não encontrada' })
    }

    // Criar pasta do bot se não existir
    const botDir = path.join(companyDir, 'bot-grupos')
    if (!fs.existsSync(botDir)) {
      fs.mkdirSync(botDir, { recursive: true })
    }

    // Carregar configuração do bot
    const configPath = path.join(botDir, 'config.json')
    let config = {}

    if (fs.existsSync(configPath)) {
      config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
    } else {
      // Configuração padrão
      config = {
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
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2))
    }

    // Carregar configuração dos grupos
    const groupsConfigPath = path.join(botDir, 'groups_config.json')
    let groupsConfig = {}

    if (fs.existsSync(groupsConfigPath)) {
      groupsConfig = JSON.parse(fs.readFileSync(groupsConfigPath, 'utf8'))
    }

    res.json({
      config,
      groupsConfig,
      connected: false // Será atualizado pelo bot
    })
  } catch (error) {
    console.error('Erro ao carregar configuração do bot:', error)
    res.status(500).json({ error: 'Erro ao carregar configuração do bot' })
  }
})

// SALVAR CONFIGURAÇÃO DO BOT
router.post('/:companyId', async (req, res) => {
  try {
    const companyId = getCompanyId(req)
    const config = req.body
    const tenantsDir = path.join(__dirname, '../../tenants')
    const companyDir = path.join(tenantsDir, companyId)

    if (!fs.existsSync(companyDir)) {
      return res.status(404).json({ error: 'Empresa não encontrada' })
    }

    const botDir = path.join(companyDir, 'bot-grupos')
    if (!fs.existsSync(botDir)) {
      fs.mkdirSync(botDir, { recursive: true })
    }

    const configPath = path.join(botDir, 'config.json')
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2))

    res.json({ success: true, config })
  } catch (error) {
    console.error('Erro ao salvar configuração do bot:', error)
    res.status(500).json({ error: 'Erro ao salvar configuração do bot' })
  }
})

// ATIVAR/DESATIVAR BOT
router.post('/:companyId/toggle', async (req, res) => {
  try {
    const companyId = getCompanyId(req)
    const { status } = req.body
    const tenantsDir = path.join(__dirname, '../../tenants')
    const companyDir = path.join(tenantsDir, companyId)

    if (!fs.existsSync(companyDir)) {
      return res.status(404).json({ error: 'Empresa não encontrada' })
    }

    const botDir = path.join(companyDir, 'bot-grupos')
    const configPath = path.join(botDir, 'config.json')

    let config = {}
    if (fs.existsSync(configPath)) {
      config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
    }

    config.status = status
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2))

    // Aqui seria chamado o gerenciador do bot para iniciar/parar
    // TODO: Integrar com o WhatsApp Bot Manager

    res.json({ success: true, status })
  } catch (error) {
    console.error('Erro ao alternar status do bot:', error)
    res.status(500).json({ error: 'Erro ao alternar status do bot' })
  }
})

// ATUALIZAR CONFIGURAÇÃO DE UM GRUPO ESPECÍFICO
router.post('/:companyId/group/:groupId', async (req, res) => {
  try {
    const companyId = getCompanyId(req)
    const { groupId } = req.params
    const groupConfig = req.body
    const tenantsDir = path.join(__dirname, '../../tenants')
    const companyDir = path.join(tenantsDir, companyId)

    if (!fs.existsSync(companyDir)) {
      return res.status(404).json({ error: 'Empresa não encontrada' })
    }

    const botDir = path.join(companyDir, 'bot-grupos')
    const groupsConfigPath = path.join(botDir, 'groups_config.json')

    let groupsConfig = {}
    if (fs.existsSync(groupsConfigPath)) {
      groupsConfig = JSON.parse(fs.readFileSync(groupsConfigPath, 'utf8'))
    }

    groupsConfig[groupId] = groupConfig
    fs.writeFileSync(groupsConfigPath, JSON.stringify(groupsConfig, null, 2))

    res.json({ success: true, groupConfig })
  } catch (error) {
    console.error('Erro ao atualizar configuração do grupo:', error)
    res.status(500).json({ error: 'Erro ao atualizar configuração do grupo' })
  }
})

// OBTER ESTATÍSTICAS DO BOT
router.get('/:companyId/stats', async (req, res) => {
  try {
    const companyId = getCompanyId(req)
    const botDir = path.join(__dirname, '../../tenants', companyId, 'bot-grupos')
    const groupsConfigPath = path.join(botDir, 'groups_config.json')

    let stats = {
      totalGroups: 0,
      activeGroups: 0,
      totalMembers: 0,
      uptime: 0,
      ping: 0
    }

    if (fs.existsSync(groupsConfigPath)) {
      const groupsConfig = JSON.parse(fs.readFileSync(groupsConfigPath, 'utf8'))
      stats.totalGroups = Object.keys(groupsConfig).length
      stats.activeGroups = Object.values(groupsConfig).filter(g => g.botAtivo !== false).length
    }

    // TODO: Integrar com stats reais do bot WhatsApp

    res.json(stats)
  } catch (error) {
    console.error('Erro ao obter estatísticas do bot:', error)
    res.status(500).json({ error: 'Erro ao obter estatísticas do bot' })
  }
})

module.exports = router
