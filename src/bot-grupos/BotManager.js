/**
 * BOT MANAGER - KRYPTON SaaS
 * Gerencia múltiplas instâncias do bot (uma por empresa)
 */

const fs = require('fs')
const path = require('path')
const BotInstance = require('./bot')

class BotManager {
  constructor() {
    this.bots = new Map() // companyId -> BotInstance
    this.loadEnabledBots()
  }

  // Carregar empresas que têm o módulo ativado
  loadEnabledBots() {
    const tenantsDir = path.join(__dirname, '../../tenants')
    if (!fs.existsSync(tenantsDir)) return

    const companies = fs.readdirSync(tenantsDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name)

    for (const companyId of companies) {
      const configPath = path.join(tenantsDir, companyId, 'config.json')
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
        if (config.modules?.botGrupos === true) {
          this.startBot(companyId)
        }
      }
    }
  }

  // Iniciar bot de uma empresa
  startBot(companyId) {
    if (this.bots.has(companyId)) {
      console.log(`[${companyId}] Bot já está rodando.`)
      return
    }

    console.log(`[${companyId}] Iniciando bot...`)
    const bot = new BotInstance(companyId)
    bot.start()
    this.bots.set(companyId, bot)
  }

  // Parar bot de uma empresa
  stopBot(companyId) {
    const bot = this.bots.get(companyId)
    if (bot) {
      bot.sock?.end()
      this.bots.delete(companyId)
      console.log(`[${companyId}] Bot parado.`)
    }
  }

  // Reiniciar bot de uma empresa
  restartBot(companyId) {
    this.stopBot(companyId)
    setTimeout(() => this.startBot(companyId), 2000)
  }

  // Obter instância do bot
  getBot(companyId) {
    return this.bots.get(companyId)
  }

  // Verificar se bot está rodando
  isBotRunning(companyId) {
    return this.bots.has(companyId)
  }

  // Obter todos os bots ativos
  getAllBots() {
    return Array.from(this.bots.keys())
  }
}

// Singleton
const botManager = new BotManager()

module.exports = botManager
