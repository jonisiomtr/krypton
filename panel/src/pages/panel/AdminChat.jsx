/**
 * @fileoverview Admin Chat Component
 * @description Chat system for Super Admin to communicate with companies
 * @author CTO/CPO Senior Team
 * @version 2.0.0
 */

import { useState, useEffect, useMemo, useRef } from 'react'
import api from '../../services/api'
import '../../styles/painelEmpresas/admin-chat.css'

const QUICK_PROMPTS = [
  'Olá! Como está o atendimento por aí hoje?',
  'Sua sessão do WhatsApp precisa de atenção?',
  'Novidade liberada no painel da sua empresa 🚀'
]

export default function AdminChat() {
  const [companies, setCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isGlobal, setIsGlobal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadCompanies()
  }, [])

  useEffect(() => {
    if (selectedCompanyId && !isGlobal) {
      loadMessages(selectedCompanyId)
    }
  }, [selectedCompanyId, isGlobal])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const normalizedCompanies = useMemo(() => {
    return (companies || []).map((company) => {
      if (typeof company === 'object' && company !== null) {
        const id = company.id ?? company._id ?? String(company.name)
        const name = company.name || String(id)
        return { id, name }
      }
      return { id: String(company), name: String(company) }
    })
  }, [companies])

  const filteredCompanies = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return normalizedCompanies
    return normalizedCompanies.filter(
      (c) =>
        String(c.name).toLowerCase().includes(query) ||
        String(c.id).toLowerCase().includes(query)
    )
  }, [normalizedCompanies, searchTerm])

  const selectedCompanyObj = useMemo(() => {
    return normalizedCompanies.find((c) => c.id === selectedCompanyId) || null
  }, [normalizedCompanies, selectedCompanyId])

  const loadCompanies = async () => {
    try {
      const response = await api.get('/companies')
      setCompanies(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      console.error('Erro ao carregar empresas:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMessages = async (companyId) => {
    try {
      const response = await api.get(`/companies/admin/messages/${companyId}`)
      setMessages(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
    }
  }

  const sendMessage = async () => {
    const text = newMessage.trim()
    if (!text || sending) return

    try {
      setSending(true)
      if (isGlobal) {
        await api.post('/companies/admin/messages/global', {
          message: text,
          sender: 'admin'
        })
        alert('Mensagem global enviada com sucesso!')
      } else if (selectedCompanyId) {
        await api.post(`/companies/admin/messages/${selectedCompanyId}`, {
          message: text,
          sender: 'admin'
        })
        setMessages((prev) => [
          ...prev,
          {
            message: text,
            sender: 'admin',
            timestamp: new Date().toISOString()
          }
        ])
      }
      setNewMessage('')
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
      alert('Erro ao enviar mensagem')
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  if (loading) {
    return <div className="admin-chat-loading">Carregando conversas...</div>
  }

  return (
    <div className="admin-chat-container">
      <header className="admin-chat-header">
        <div>
          <h1>💬 Chat Admin</h1>
          <p>Comunique-se com as empresas cadastradas em tempo real</p>
        </div>

        <div className="admin-chat-header-badge">
          <span className="status-dot-live" />
          <span>{normalizedCompanies.length} empresas na base</span>
        </div>
      </header>

      <div className="admin-chat-content">
        {/* Coluna Esquerda - Lista de Empresas */}
        <aside className="admin-chat-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title-row">
              <h2>Empresas</h2>
              <span className="sidebar-count">{filteredCompanies.length}</span>
            </div>

            <button
              type="button"
              className={`global-chat-btn ${isGlobal ? 'active' : ''}`}
              onClick={() => {
                setIsGlobal(true)
                setSelectedCompanyId(null)
                setMessages([])
              }}
            >
              📢 Mensagem Global
            </button>

            <input
              type="text"
              className="sidebar-search-input"
              placeholder="Buscar empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="companies-list">
            {filteredCompanies.length === 0 ? (
              <div className="sidebar-empty-list">Nenhuma empresa encontrada.</div>
            ) : (
              filteredCompanies.map((company) => {
                const isSelected = !isGlobal && selectedCompanyId === company.id
                const initial = String(company.name).charAt(0).toUpperCase() || 'E'

                return (
                  <button
                    key={company.id}
                    type="button"
                    className={`company-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setIsGlobal(false)
                      setSelectedCompanyId(company.id)
                    }}
                  >
                    <div className="company-info">
                      <div className="company-avatar">{initial}</div>
                      <div className="company-details">
                        <h3>{company.name}</h3>
                        <p>Empresa ativa</p>
                      </div>
                    </div>
                    <span className="company-status online" title="Online" />
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Área Principal de Chat */}
        <main className="admin-chat-main">
          {isGlobal ? (
            <div className="global-message-container">
              <div className="global-message-header">
                <div className="global-badge-pill">Transmissão para a rede</div>
                <h2>📢 Mensagem Global</h2>
                <p>Envie um aviso direto para todas as empresas cadastradas</p>
              </div>

              <div className="global-message-info">
                <div className="info-card">
                  <span>Total de empresas</span>
                  <strong>{normalizedCompanies.length}</strong>
                </div>
                <div className="info-card">
                  <span>Empresas online</span>
                  <strong>{normalizedCompanies.length}</strong>
                </div>
              </div>

              <div className="quick-prompts-row">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="quick-prompt-chip"
                    onClick={() => setNewMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="message-input-area">
                <textarea
                  placeholder="Digite sua mensagem global aqui..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  type="button"
                  className="send-btn"
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sending}
                >
                  {sending ? 'Enviando...' : '📤 Enviar para Todas'}
                </button>
              </div>
            </div>
          ) : selectedCompanyObj ? (
            <>
              <div className="chat-header">
                <div className="chat-company-info">
                  <div className="company-avatar large">
                    {String(selectedCompanyObj.name).charAt(0).toUpperCase() || 'E'}
                  </div>
                  <div>
                    <h2>{selectedCompanyObj.name}</h2>
                    <p>
                      <span className="status-dot-inline" /> Conversa ativa
                    </p>
                  </div>
                </div>
              </div>

              <div className="messages-container">
                {messages.length === 0 ? (
                  <div className="empty-chat">
                    <div className="empty-icon">💬</div>
                    <h3>Nenhuma mensagem ainda</h3>
                    <p>Inicie uma conversa com {selectedCompanyObj.name}</p>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, index) => {
                      const isSent = msg.sender === 'admin'
                      const formattedTime = msg.timestamp
                        ? new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : ''

                      return (
                        <div
                          key={msg.id || index}
                          className={`message ${isSent ? 'sent' : 'received'}`}
                        >
                          <div className="message-content">
                            <p>{msg.message}</p>
                            {formattedTime && (
                              <span className="message-time">{formattedTime}</span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              <div className="quick-prompts-row compact">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="quick-prompt-chip"
                    onClick={() => setNewMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="message-input-area">
                <textarea
                  placeholder={`Mensagem para ${selectedCompanyObj.name}...`}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  type="button"
                  className="send-btn"
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sending}
                >
                  {sending ? 'Enviando...' : '📤 Enviar'}
                </button>
              </div>
            </>
          ) : (
            <div className="no-chat-selected">
              <div className="no-chat-icon">💬</div>
              <h2>Selecione uma empresa</h2>
              <p>Escolha uma empresa na lista ao lado para iniciar uma conversa</p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}