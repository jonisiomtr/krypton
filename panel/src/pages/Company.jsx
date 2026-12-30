import { useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import io from 'socket.io-client'
import api from '../services/api'
import '../styles/company-modulos.css'
import '../App.css'

const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4177')

const MODULE_ICONS = {
  assistant: '🤖',
  delivery: '🚚',
  scheduling: '📅',
  catalog: '🛍️',
  pdv_caixa: '🖥️',
  qrcode: '📱',
  pix: '💳',
  website: '🌐',
  webagendamento: '🗓️'
}

export default function Company() {
  const companyId = localStorage.getItem('selectedCompany')
  const navigate = useNavigate()

  const [company, setCompany] = useState(null)
  const [qr, setQr] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showTrialModal, setShowTrialModal] = useState(false)
  const [selectedModule, setSelectedModule] = useState(null)
  const [trialDays, setTrialDays] = useState(7)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  const allModules = [
    { key: 'assistant', label: 'Assistente IA', price: 50.0 },
    { key: 'delivery', label: 'Delivery', price: 60.0 },
    { key: 'scheduling', label: 'Agendamentos', price: 0.5 },
    { key: 'catalog', label: 'Catálogo', price: 50.0 },
    { key: 'pdv_caixa', label: 'PDV Frente de Caixa', price: 160.0 },
    { key: 'qrcode', label: 'WhatsApp', price: 20.0 },
    { key: 'pix', label: 'PIX Automático', price: 50.0 },
    { key: 'webagendamento', label: 'Website de Agendamento', price: 60.0 },
    { key: 'website', label: 'Website', price: 60.0 }
  ]

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setIsAdmin(payload.type === 'admin')
      } catch (e) {
        console.log('Erro ao decodificar token:', e)
      }
    }

    loadCompany()
    loadQr()

    socket.on('connection-update', (data) => {
      if (data.clientId !== companyId) return
      setQr(data)
    })

    return () => {
      socket.off('connection-update')
    }
  }, [companyId])

  async function loadCompany() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/companies/${companyId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setCompany(response.data)
    } catch (error) {
      console.log(error)
    }
  }

  async function loadQr() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/companies/${companyId}/qr`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setQr(response.data)
    } catch (error) {
      console.log(error)
    }
  }

  async function toggleModule(moduleName) {
    try {
      const token = localStorage.getItem('token')
      const isActive = company.modules.includes(moduleName)

      await api.post(
        `/companies/${companyId}/modules`,
        {
          moduleName,
          action: isActive ? 'disable' : 'enable'
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      await loadCompany()

      if (moduleName === 'website' && !isActive) {
        alert('✅ Módulo Website ativado! Link do site gerado automaticamente.')
      }
    } catch (error) {
      console.log(error)
      alert('Erro ao alterar módulo')
    }
  }

  async function activateModuleTrial(moduleName, days) {
    try {
      const token = localStorage.getItem('token')

      await api.post(
        `/companies/${companyId}/modules/trial`,
        {
          moduleName,
          trialDays: days
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      await loadCompany()
      setShowTrialModal(false)
      alert(`✅ Teste grátis de ${days} dias ativado para o módulo!`)
    } catch (error) {
      console.log(error)
      alert('Erro ao ativar teste grátis')
    }
  }

  const activeModulesCount = useMemo(() => {
    if (!company?.modules) return 0
    return allModules.filter((m) => company.modules.includes(m.key)).length
  }, [company])

  const monthlyTotal = useMemo(() => {
    if (!company?.modules) return 0
    return allModules
      .filter((m) => company.modules.includes(m.key))
      .reduce((acc, item) => acc + item.price, 0)
  }, [company])

  const filteredModules = useMemo(() => {
    if (!company?.modules) return []
    return allModules.filter((mod) => {
      const isActive = company.modules.includes(mod.key)
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && isActive) ||
        (statusFilter === 'locked' && !isActive)

      const matchesSearch = mod.label
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase())

      return matchesStatus && matchesSearch
    })
  }, [company, statusFilter, searchTerm])

  if (!company) {
    return <div className="company-loading-screen">Carregando painel...</div>
  }

  const companyInitial = company.name ? company.name.charAt(0).toUpperCase() : 'E'

  return (
    <div className="company-shell">
      <aside className="company-sidebar">
        <div>
          <div className="company-brand">
            <div className="company-brand-badge">{companyInitial}</div>
            <div>
              <h1 className="company-brand-title">{company.name}</h1>
              <div className="company-brand-subtitle">Workspace Corporativo</div>
            </div>
          </div>

          <div className="sidebar-meta-card">
            <div className="sidebar-meta-label">Canal WhatsApp</div>
            <div className="sidebar-meta-value">
              <span
                className={`status-dot-inline ${qr?.connected ? 'online' : 'offline'}`}
              />
              <span>{qr?.connected ? 'Conectado e ativo' : 'Aguardando conexão'}</span>
            </div>
          </div>
        </div>

        <div className="sidebar-meta-card">
          <div className="sidebar-meta-label">Perfil de acesso</div>
          <div className="sidebar-meta-value">
            {isAdmin ? 'SuperAdmin (Teste Grátis habilitado)' : 'Gestão da Empresa'}
          </div>
        </div>
      </aside>

      <main className="company-main">
        <header className="company-topbar">
          <div className="company-topbar-left">
            <button
              type="button"
              className="btn-back"
              onClick={() => navigate('/dashboard')}
            >
              ← Voltar
            </button>

            <div className="company-heading">
              <h1>{company.name}</h1>
              <p>Painel da empresa — gestão de conexão e módulos</p>
            </div>
          </div>

          <div className="company-kpis">
            <div className="kpi-box">
              <div className="kpi-label">Módulos Ativos</div>
              <div className="kpi-value accent-green">
                {activeModulesCount} / {allModules.length}
              </div>
            </div>

            <div className="kpi-box">
              <div className="kpi-label">Investimento Mensal</div>
              <div className="kpi-value accent-blue">
                R$ {monthlyTotal.toFixed(2).replace('.', ',')}
              </div>
            </div>

            <div className="kpi-box">
              <div className="kpi-label">Status WhatsApp</div>
              <div
                className={`kpi-value ${qr?.connected ? 'accent-green' : ''}`}
                style={{ fontSize: '16px', marginTop: '9px' }}
              >
                {qr?.connected ? '● Conectado' : '◐ Pendente'}
              </div>
            </div>
          </div>
        </header>

        {/* WHATSAPP */}
        <section className="panel-section">
          <div className="section-header-row">
            <div className="section-title-group">
              <h2>WhatsApp</h2>
              <p>Acompanhe a sessão ativa ou escaneie o QR Code para conectar</p>
            </div>

            <button
              type="button"
              className="btn-whatsapp-config"
              onClick={() => navigate('/whatsapp-settings')}
            >
              ⚙️ Configurar WhatsApp
            </button>
          </div>

          <div className="whatsapp-card">
            {qr?.connected ? (
              <div className="whatsapp-state-connected">
                <div className="whatsapp-icon-ring">✅</div>
                <h3>WhatsApp Conectado</h3>
                <p>Sua conexão está ativa e pronta para operar.</p>
              </div>
            ) : (
              <div className="whatsapp-qr-box">
                <h3>QR Code de Conexão</h3>

                {qr?.qr ? (
                  <div className="qr-frame">
                    <img
                      src={qr.qr}
                      alt="QR Code do WhatsApp"
                      className="qr-image-large"
                    />
                  </div>
                ) : (
                  <div className="qr-loading-large">
                    <span className="pulse-dot-large" />
                    <p>Gerando QR Code...</p>
                  </div>
                )}

                {qr?.qr && (
                  <div className="qr-status-pill">
                    <span className="pulse-dot" />
                    <span>Aguardando leitura do QR Code...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* MÓDULOS */}
        <section className="panel-section">
          <div className="section-header-row">
            <div className="section-title-group">
              <h2>Módulos da Empresa</h2>
              <p>Gerencie os acessos liberados e recursos contratados</p>
            </div>

            <div className="modules-toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filtrar módulos">
                <button
                  type="button"
                  className={`filter-tab ${statusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  Todos ({allModules.length})
                </button>
                <button
                  type="button"
                  className={`filter-tab ${statusFilter === 'active' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('active')}
                >
                  Ativos ({activeModulesCount})
                </button>
                <button
                  type="button"
                  className={`filter-tab ${statusFilter === 'locked' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('locked')}
                >
                  Bloqueados ({allModules.length - activeModulesCount})
                </button>
              </div>

              <input
                type="text"
                className="modules-search"
                placeholder="Buscar módulo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="modules-grid">
            {filteredModules.map((moduleData) => {
              const active = company.modules.includes(moduleData.key)
              const icon = MODULE_ICONS[moduleData.key] || '⚙️'

              const primaryButtonLabel = active
                ? isAdmin
                  ? '✅ Ativado'
                  : '✅ Liberado'
                : isAdmin
                ? 'Ativar'
                : '💎 Liberar'

              return (
                <article
                  key={moduleData.key}
                  className={`module-card ${active ? 'active' : 'locked'}`}
                >
                  <div>
                    <div className="module-top">
                      <div className="module-icon" aria-hidden="true">
                        {icon}
                      </div>

                      <span className={`module-status ${active ? 'on' : 'off'}`}>
                        {active ? 'ATIVO' : 'BLOQUEADO'}
                      </span>
                    </div>

                    <div className="module-body" style={{ marginTop: '18px' }}>
                      <h3>{moduleData.label}</h3>

                      <div className="module-price-row">
                        <span
                          className={`module-price ${active ? 'is-active' : 'is-locked'}`}
                        >
                          R$ {moduleData.price.toFixed(2).replace('.', ',')}
                        </span>
                        <span className="module-price-period">/ mês</span>
                      </div>
                    </div>
                  </div>

                  <div className="module-buttons">
                    <button
                      type="button"
                      onClick={() => toggleModule(moduleData.key)}
                      className={`module-btn-primary ${active ? 'is-on' : 'is-off'}`}
                    >
                      {primaryButtonLabel}
                    </button>

                    {isAdmin && !active && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedModule(moduleData.key)
                          setShowTrialModal(true)
                        }}
                        className="module-button-trial"
                      >
                        🎁 Teste Grátis
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      {/* Modal de Teste Grátis */}
      {showTrialModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>🎁 Ativar Teste Grátis</h2>
            <p>Selecione a duração do teste grátis para este módulo:</p>

            <div className="trial-days-options">
              {[1, 2, 3, 4, 5, 6, 7].map((days) => (
                <button
                  key={days}
                  type="button"
                  className={`trial-day-button ${trialDays === days ? 'selected' : ''}`}
                  onClick={() => setTrialDays(days)}
                >
                  {days} {days === 1 ? 'dia' : 'dias'}
                </button>
              ))}
            </div>

            <div className="modal-buttons">
              <button
                type="button"
                className="modal-button-cancel"
                onClick={() => setShowTrialModal(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-button-confirm"
                onClick={() => activateModuleTrial(selectedModule, trialDays)}
              >
                Ativar Teste
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}