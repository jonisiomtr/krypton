import React, { useState, useEffect } from 'react'
import axios from 'axios'

const BotGrupos = () => {
  const [config, setConfig] = useState({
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
  })
  const [stats, setStats] = useState({ totalGroups: 0, activeGroups: 0, totalMembers: 0, uptime: 0, ping: 0 })
  const [loading, setLoading] = useState(true)
  const [newOwner, setNewOwner] = useState('')
  const [newPremium, setNewPremium] = useState('')

  const companyId = localStorage.getItem('companyId')

  useEffect(() => {
    loadConfig()
    loadStats()
  }, [])

  const loadConfig = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/bot-grupos/${companyId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setConfig(response.data.config)
    } catch (error) {
      console.error('Erro ao carregar configuração:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`/api/bot-grupos/${companyId}/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setStats(response.data)
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error)
    }
  }

  const saveConfig = async () => {
    try {
      const token = localStorage.getItem('token')
      await axios.post(`/api/bot-grupos/${companyId}`, config, {
        headers: { Authorization: `Bearer ${token}` }
      })
      alert('Configuração salva com sucesso!')
    } catch (error) {
      console.error('Erro ao salvar configuração:', error)
      alert('Erro ao salvar configuração.')
    }
  }

  const toggleBot = async () => {
    try {
      const token = localStorage.getItem('token')
      await axios.post(`/api/bot-grupos/${companyId}/toggle`, { status: !config.status }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setConfig({ ...config, status: !config.status })
    } catch (error) {
      console.error('Erro ao alternar bot:', error)
      alert('Erro ao alternar bot.')
    }
  }

  const addOwner = () => {
    if (!newOwner) return
    const ownerNumber = newOwner.includes('@') ? newOwner : `${newOwner}@s.whatsapp.net`
    setConfig({ ...config, owners: [...config.owners, ownerNumber] })
    setNewOwner('')
  }

  const removeOwner = (owner) => {
    setConfig({ ...config, owners: config.owners.filter(o => o !== owner) })
  }

  const addPremium = () => {
    if (!newPremium) return
    const premiumNumber = newPremium.includes('@') ? newPremium : `${newPremium}@s.whatsapp.net`
    setConfig({ ...config, premiumUsers: [...config.premiumUsers, premiumNumber] })
    setNewPremium('')
  }

  const removePremium = (premium) => {
    setConfig({ ...config, premiumUsers: config.premiumUsers.filter(p => p !== premium) })
  }

  if (loading) {
    return <div className="loading-spinner">Carregando...</div>
  }

  return (
    <div className="bot-grupos-page">
      <div className="page-header">
        <h2>🤖 Bot Anime Grupos</h2>
        <p>Configure seu bot de WhatsApp personalizado</p>
      </div>

      {/* Status Card */}
      <div className="status-card">
        <div className="status-left">
          <div className={`status-badge ${config.status ? 'active' : 'inactive'}`}>
            <span className="status-dot"></span>
            <span id="status-text">{config.status ? 'Bot Ativo' : 'Bot Inativo'}</span>
          </div>
        </div>
        <div className="status-right">
          <button className={`toggle-button ${config.status ? 'active' : 'inactive'}`} onClick={toggleBot}>
            {config.status ? '🔴 Desativar' : '🟢 Ativar'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>📊 Grupos</h3>
          <p>{stats.totalGroups}</p>
        </div>
        <div className="stat-card">
          <h3>🟢 Ativos</h3>
          <p>{stats.activeGroups}</p>
        </div>
        <div className="stat-card">
          <h3>👥 Membros</h3>
          <p>{stats.totalMembers}</p>
        </div>
        <div className="stat-card">
          <h3>⏱️ Uptime</h3>
          <p>{Math.floor(stats.uptime / 60)}m</p>
        </div>
      </div>

      {/* Config Form */}
      <div className="config-section">
        <h3>⚙️ Configurações Gerais</h3>

        <div className="form-group">
          <label>Nome do Bot</label>
          <input
            type="text"
            value={config.botName}
            onChange={(e) => setConfig({ ...config, botName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>URL da Imagem do Bot</label>
          <input
            type="text"
            value={config.botImage}
            onChange={(e) => setConfig({ ...config, botImage: e.target.value })}
            placeholder="https://..."
          />
        </div>

        <div className="form-group">
          <label>Prefixo dos Comandos</label>
          <input
            type="text"
            value={config.prefix}
            onChange={(e) => setConfig({ ...config, prefix: e.target.value })}
            maxLength={1}
          />
        </div>
      </div>

      {/* Owners */}
      <div className="config-section">
        <h3>👑 Donos do Bot</h3>

        <div className="add-user-form">
          <input
            type="text"
            value={newOwner}
            onChange={(e) => setNewOwner(e.target.value)}
            placeholder="Número (ex: 5511999999999)"
          />
          <button onClick={addOwner}>Adicionar</button>
        </div>

        <div className="users-list">
          {config.owners.map((owner, index) => (
            <div key={index} className="user-item">
              <span>{owner}</span>
              <button onClick={() => removeOwner(owner)}>Remover</button>
            </div>
          ))}
        </div>
      </div>

      {/* Premium Users */}
      <div className="config-section">
        <h3>⭐ Usuários VIP</h3>

        <div className="add-user-form">
          <input
            type="text"
            value={newPremium}
            onChange={(e) => setNewPremium(e.target.value)}
            placeholder="Número (ex: 5511999999999)"
          />
          <button onClick={addPremium}>Adicionar</button>
        </div>

        <div className="users-list">
          {config.premiumUsers.map((premium, index) => (
            <div key={index} className="user-item">
              <span>{premium}</span>
              <button onClick={() => removePremium(premium)}>Remover</button>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Messages */}
      <div className="config-section">
        <h3>💬 Mensagens Personalizadas</h3>

        <div className="form-group">
          <label>Cabeçalho do Menu</label>
          <textarea
            value={config.customMessages.menuHeader}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, menuHeader: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Rodapé do Menu</label>
          <textarea
            value={config.customMessages.menuFooter}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, menuFooter: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Mensagem de Boas-vindas</label>
          <textarea
            value={config.customMessages.welcomeMessage}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, welcomeMessage: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Mensagem de Despedida</label>
          <textarea
            value={config.customMessages.goodbyeMessage}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, goodbyeMessage: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Mensagem "Apenas Admin"</label>
          <textarea
            value={config.customMessages.onlyAdminMsg}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, onlyAdminMsg: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Mensagem "Apenas Dono"</label>
          <textarea
            value={config.customMessages.onlyOwnerMsg}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, onlyOwnerMsg: e.target.value }
            })}
          />
        </div>

        <div className="form-group">
          <label>Mensagem "Apenas VIP"</label>
          <textarea
            value={config.customMessages.onlyPremiumMsg}
            onChange={(e) => setConfig({
              ...config,
              customMessages: { ...config.customMessages, onlyPremiumMsg: e.target.value }
            })}
          />
        </div>
      </div>

      {/* Save Button */}
      <div className="save-section">
        <button className="save-button" onClick={saveConfig}>
          💾 Salvar Configuração
        </button>
      </div>
    </div>
  )
}

export default BotGrupos
