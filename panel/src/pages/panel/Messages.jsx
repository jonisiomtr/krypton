import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../../services/api'
import '../../styles/painelEmpresas/messages.css'
import io from 'socket.io-client'

export default function Messages({ companyId }) {
  const [conversations, setConversations] = useState([])
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [newMessage, setNewMessage] = useState('')
  const [chatMessages, setChatMessages] = useState([])
  const [registeredCustomers, setRegisteredCustomers] = useState([])
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false)
  const [activeTab, setActiveTab] = useState('customers') // 'customers' ou 'admin'
  const [adminMessages, setAdminMessages] = useState([])
  const [adminSearch, setAdminSearch] = useState('')
  const [sending, setSending] = useState(false)

  const selectedCustomerRef = useRef(selectedCustomer)
  const chatEndRef = useRef(null)

  useEffect(() => {
    selectedCustomerRef.current = selectedCustomer
  }, [selectedCustomer])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, activeTab])

  useEffect(() => {
    if (!companyId) return

    loadConversations()
    loadRegisteredCustomers()
    loadAdminMessages()

    const socketUrl = import.meta.env.VITE_API_URL || undefined
    const socket = socketUrl ? io(socketUrl) : io()

    socket.on('new_message', (message) => {
      loadConversations()
      if (selectedCustomerRef.current && selectedCustomerRef.current === message.customerId) {
        loadCustomerMessages(selectedCustomerRef.current)
      }
    })

    socket.on('admin-message', () => {
      loadAdminMessages()
    })

    const interval = setInterval(() => {
      loadConversations()
      loadAdminMessages()
      if (selectedCustomerRef.current) {
        loadCustomerMessages(selectedCustomerRef.current)
      }
    }, 10000)

    return () => {
      clearInterval(interval)
      socket.disconnect()
    }
  }, [companyId])

  useEffect(() => {
    function handleClickOutside(event) {
      if (showCustomerDropdown && !event.target.closest('.krypton-msg-select-wrapper')) {
        setShowCustomerDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showCustomerDropdown])

  async function loadConversations() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/api/messages/${companyId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setConversations(response.data.conversations || [])
    } catch (err) {
      console.log('Erro ao carregar conversas:', err)
      setConversations([])
    }
  }

  async function loadRegisteredCustomers() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/api/customers/${companyId}/customers`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setRegisteredCustomers(response.data.customers || [])
    } catch (err) {
      console.log('Erro ao carregar clientes cadastrados:', err)
      setRegisteredCustomers([])
    }
  }

  async function loadAdminMessages() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/companies/admin/messages/${companyId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setAdminMessages(response.data || [])
    } catch (err) {
      console.log('Erro ao carregar mensagens do admin:', err)
      setAdminMessages([])
    }
  }

  async function loadCustomerMessages(customerId) {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(
        `/api/messages/${companyId}/customer/${customerId}/messages`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
      const msgs = response.data.messages || []
      setChatMessages(msgs)

      const unreadMessages = msgs.filter((msg) => !msg.read && msg.from === 'customer')
      unreadMessages.forEach((msg) => {
        markAsRead(msg.id)
      })

      loadConversations()
    } catch (err) {
      console.log('Erro ao carregar mensagens do cliente:', err)
      setChatMessages([])
    }
  }

  async function markAsRead(messageId) {
    try {
      const token = localStorage.getItem('token')
      await api.put(
        `/api/messages/${companyId}/message/${messageId}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
    } catch (err) {
      console.log('Erro ao marcar como lida:', err)
    }
  }

  async function sendMessage() {
    const text = newMessage.trim()
    if (!text || !selectedCustomer || sending) return

    try {
      setSending(true)
      const token = localStorage.getItem('token')
      const response = await api.post(
        `/api/messages/${companyId}/message`,
        {
          customerId: selectedCustomer,
          message: text,
          type: 'company'
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      if (response.data.success) {
        setNewMessage('')
        await loadCustomerMessages(selectedCustomer)
      }
    } catch (err) {
      console.log('Erro ao enviar mensagem:', err)
      alert('Erro ao enviar mensagem')
    } finally {
      setSending(false)
    }
  }

  async function deleteConversation(customerId) {
    if (!confirm('Tem certeza que deseja deletar esta conversa?')) return

    try {
      const token = localStorage.getItem('token')
      await api.delete(`/api/messages/${companyId}/conversation/${customerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (selectedCustomer === customerId) {
        setSelectedCustomer(null)
        setChatMessages([])
      }

      loadConversations()
    } catch (err) {
      console.log('Erro ao deletar conversa:', err)
      alert('Erro ao deletar conversa')
    }
  }

  function selectCustomer(customerId) {
    setSelectedCustomer(customerId)
    loadCustomerMessages(customerId)
  }

  function startNewConversation(customerPhone) {
    const normalizedPhone = customerPhone.replace(/\D/g, '')
    selectCustomer(normalizedPhone)
  }

  function getAvatar(name) {
    if (!name) return '👤'
    return String(name).charAt(0).toUpperCase()
  }

  function formatTime(timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime())) return ''
    const now = new Date()

    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }

    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem'
    }

    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  }

  function formatMessage(text = '') {
    const lines = String(text).split('\n')
    return lines.map((line, lineIdx) => {
      const parts = line.split(/(\*[^*]+\*)/g)
      return (
        <span key={lineIdx}>
          {parts.map((part, partIdx) => {
            if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
              return <strong key={partIdx}>{part.slice(1, -1)}</strong>
            }
            return <span key={partIdx}>{part}</span>
          })}
          {lineIdx < lines.length - 1 && <br />}
        </span>
      )
    })
  }

  function isOrderMessage(text = '') {
    return /pedido/i.test(text)
  }

  function formatOrderMessageForCompany(text = '') {
    if (text.includes('PEDIDO REALIZADO')) {
      const blocks = text.split('\n\n')
      return blocks.slice(0, 2).join('\n\n')
    }
    return text
  }

  const filteredAdminMessages = useMemo(() => {
    const q = adminSearch.trim().toLowerCase()
    if (!q) return adminMessages
    return adminMessages.filter((m) => String(m.message || '').toLowerCase().includes(q))
  }, [adminMessages, adminSearch])

  const activeConversation = useMemo(
    () => conversations.find((c) => c.customerId === selectedCustomer) || null,
    [conversations, selectedCustomer]
  )

  return (
    <div className="krypton-msg-page">
      {/* Header */}
      <div className="krypton-msg-header">
        <div className="krypton-msg-header-left">
          <div className="krypton-msg-header-icon">💬</div>
          <div>
            <h1>Mensagens</h1>
            <p>Comunique-se com seus clientes e receba avisos do admin</p>
          </div>
        </div>
        <div className="krypton-msg-header-right">
          <span className="krypton-msg-count-pill">
            {conversations.length} {conversations.length === 1 ? 'conversa' : 'conversas'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="krypton-msg-tabs">
        <button
          type="button"
          className={`krypton-msg-tab ${activeTab === 'customers' ? 'active' : ''}`}
          onClick={() => setActiveTab('customers')}
        >
          <span>👥</span>
          <span>Clientes</span>
        </button>
        <button
          type="button"
          className={`krypton-msg-tab ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => setActiveTab('admin')}
        >
          <span>🛡️</span>
          <span>Admin</span>
          <span className="krypton-msg-tab-badge">{adminMessages.length}</span>
        </button>
      </div>

      {activeTab === 'customers' ? (
        <>
          {conversations.length === 0 ? (
            <div className="krypton-msg-empty">
              <div className="krypton-msg-empty-icon">💬</div>
              <h2>Nenhuma mensagem ainda</h2>
              <p>As mensagens enviadas pelos clientes aparecerão aqui.</p>
              <div className="krypton-msg-select-wrapper">
                <button
                  type="button"
                  className="krypton-msg-select-btn"
                  onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                >
                  <span>👤</span>
                  <span>Iniciar conversa com cliente</span>
                </button>
                {showCustomerDropdown && (
                  <div className="krypton-msg-dropdown">
                    {registeredCustomers.length === 0 ? (
                      <div className="krypton-msg-dropdown-empty">Nenhum cliente cadastrado</div>
                    ) : (
                      registeredCustomers.map((customer) => (
                        <button
                          key={customer.id}
                          type="button"
                          className="krypton-msg-dropdown-item"
                          onClick={() => {
                            startNewConversation(customer.phone)
                            setShowCustomerDropdown(false)
                          }}
                        >
                          <div className="krypton-msg-dropdown-avatar">
                            {getAvatar(customer.name)}
                          </div>
                          <div className="krypton-msg-dropdown-info">
                            <div className="krypton-msg-dropdown-name">{customer.name}</div>
                            <div className="krypton-msg-dropdown-phone">{customer.phone}</div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="krypton-msg-container">
              <div className="krypton-msg-sidebar">
                <div className="krypton-msg-sidebar-header">
                  <h3>Clientes</h3>
                  <div className="krypton-msg-select-wrapper">
                    <button
                      type="button"
                      className="krypton-msg-select-btn"
                      onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                    >
                      <span>👤</span>
                      <span>Selecionar Cliente</span>
                    </button>
                    {showCustomerDropdown && (
                      <div className="krypton-msg-dropdown">
                        {registeredCustomers.length === 0 ? (
                          <div className="krypton-msg-dropdown-empty">Nenhum cliente cadastrado</div>
                        ) : (
                          registeredCustomers.map((customer) => (
                            <button
                              key={customer.id}
                              type="button"
                              className="krypton-msg-dropdown-item"
                              onClick={() => {
                                startNewConversation(customer.phone)
                                setShowCustomerDropdown(false)
                              }}
                            >
                              <div className="krypton-msg-dropdown-avatar">
                                {getAvatar(customer.name)}
                              </div>
                              <div className="krypton-msg-dropdown-info">
                                <div className="krypton-msg-dropdown-name">{customer.name}</div>
                                <div className="krypton-msg-dropdown-phone">{customer.phone}</div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="krypton-msg-conv-list">
                  {conversations.map((conv, index) => {
                    const isActive = selectedCustomer === conv.customerId
                    const snippet = String(conv.lastMessage || '').slice(0, 42)
                    return (
                      <div
                        key={conv.customerId || index}
                        role="button"
                        tabIndex={0}
                        className={`krypton-msg-conv-item ${isActive ? 'active' : ''}`}
                        onClick={() => selectCustomer(conv.customerId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            selectCustomer(conv.customerId)
                          }
                        }}
                      >
                        <div className="krypton-msg-avatar">{getAvatar(conv.customerName)}</div>
                        <div className="krypton-msg-conv-info">
                          <div className="krypton-msg-conv-top">
                            <span className="krypton-msg-conv-name">{conv.customerName}</span>
                            <span className="krypton-msg-conv-time">
                              {formatTime(conv.lastMessageAt || conv.updatedAt)}
                            </span>
                          </div>
                          <div className="krypton-msg-conv-phone">{conv.customerPhone}</div>
                          <div className="krypton-msg-conv-preview">
                            {isOrderMessage(conv.lastMessage) ? '🛒 ' : ''}
                            {snippet}
                            {String(conv.lastMessage || '').length > 42 ? '…' : ''}
                          </div>
                        </div>
                        <div className="krypton-msg-conv-actions">
                          {conv.unreadCount > 0 && (
                            <span className="krypton-msg-unread-badge">{conv.unreadCount}</span>
                          )}
                          <button
                            type="button"
                            className="krypton-msg-delete-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteConversation(conv.customerId)
                            }}
                            title="Deletar conversa"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="krypton-msg-chat-area">
                {selectedCustomer ? (
                  <>
                    <div className="krypton-msg-chat-header">
                      <div className="krypton-msg-chat-header-left">
                        <div className="krypton-msg-avatar">
                          {getAvatar(activeConversation?.customerName)}
                        </div>
                        <div className="krypton-msg-chat-header-info">
                          <h3>{activeConversation?.customerName || selectedCustomer}</h3>
                          <span>{activeConversation?.customerPhone || ''}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="krypton-msg-close-chat"
                        onClick={() => setSelectedCustomer(null)}
                        title="Fechar conversa"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="krypton-msg-chat-messages">
                      {chatMessages.length === 0 ? (
                        <div className="krypton-msg-no-msgs">Nenhuma mensagem nesta conversa</div>
                      ) : (
                        chatMessages.map((msg, index) => (
                          <div
                            key={msg.id || index}
                            className={`krypton-msg-bubble-row ${msg.from} ${
                              isOrderMessage(msg.message) ? 'order-message' : ''
                            }`}
                          >
                            <div className="krypton-msg-bubble">
                              {isOrderMessage(msg.message) && (
                                <div className="krypton-msg-order-tag">🛒 Pedido</div>
                              )}
                              <div className="krypton-msg-bubble-text">
                                {isOrderMessage(msg.message)
                                  ? formatMessage(formatOrderMessageForCompany(msg.message))
                                  : formatMessage(msg.message)}
                              </div>
                              <div className="krypton-msg-bubble-meta">
                                <span>{formatTime(msg.createdAt)}</span>
                                {msg.from === 'company' && (
                                  <span
                                    className={`krypton-msg-receipt ${msg.read ? 'read' : 'pending'}`}
                                  >
                                    {msg.read ? '✓✓' : '✓'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <div className="krypton-msg-input-area">
                      <input
                        type="text"
                        className="krypton-msg-input"
                        placeholder="Digite sua mensagem..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            sendMessage()
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="krypton-msg-send-btn"
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || sending}
                      >
                        <span>📤</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="krypton-msg-no-chat">
                    <div className="krypton-msg-no-chat-icon">💬</div>
                    <h3>Selecione um cliente</h3>
                    <p>Escolha uma conversa da lista para começar</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        /* Aba Admin — Mensagens Recebidas / Avisos */
        <div className="krypton-msg-admin-box">
          <div className="krypton-msg-admin-toolbar">
            <div className="krypton-msg-admin-summary">
              <h3>Avisos e mensagens do Admin</h3>
              <span>{filteredAdminMessages.length} exibidas</span>
            </div>
            <input
              type="text"
              className="krypton-msg-admin-search"
              placeholder="Filtrar mensagens do admin..."
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
            />
          </div>

          {filteredAdminMessages.length === 0 ? (
            <div className="krypton-msg-empty">
              <div className="krypton-msg-empty-icon">🛡️</div>
              <h2>Nenhuma mensagem do admin</h2>
              <p>Mensagens importantes do sistema aparecerão aqui.</p>
            </div>
          ) : (
            <div className="krypton-msg-admin-list">
              {filteredAdminMessages.map((msg, index) => {
                const isFromAdmin = msg.sender === 'admin'
                const timeLabel = formatTime(msg.timestamp || msg.createdAt)

                return (
                  <article
                    key={msg.id || index}
                    className={`krypton-msg-admin-card ${isFromAdmin ? 'from-admin' : 'from-company'}`}
                  >
                    <div className="krypton-msg-admin-card-top">
                      <div className="krypton-msg-admin-avatar">
                        {isFromAdmin ? '🛡️' : '🏢'}
                      </div>
                      <div className="krypton-msg-admin-meta">
                        <div className="krypton-msg-admin-title-row">
                          <span className="krypton-msg-admin-sender">
                            {isFromAdmin ? 'Admin' : 'Você'}
                          </span>
                          {msg.isGlobal && (
                            <span className="krypton-msg-global-pill">📢 Global</span>
                          )}
                        </div>
                        {timeLabel && (
                          <span className="krypton-msg-admin-time">{timeLabel}</span>
                        )}
                      </div>
                    </div>
                    <div className="krypton-msg-admin-body">
                      {formatMessage(msg.message)}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}