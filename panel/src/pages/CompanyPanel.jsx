import React, { useState, useEffect } from 'react'
import api from '../services/api'
import { FaBell, FaComments } from 'react-icons/fa'

import '../App.css'
// import '../styles/painelEmpresas/company-panel.css' // Desativado em favor do redesign v2
import '../styles/painelEmpresas/company-panel-redesign-v2.css'
import '../styles/painelEmpresas/suporte.css'
import '../styles/painelEmpresas/dashboard.css'
import '../styles/painelEmpresas/whatsapp-chat.css'
import '../styles/painelEmpresas/bot-grupos.css'

import CompanyQRCode from './panel/CompanyQRCode'
import Modules from './panel/Modules'
import ModulesPurchase from './panel/Modules'

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:4177'

import {
  OverviewIcon,
  ShoppingBagIcon,
  ClipboardIcon,
  BoxIcon,
  CreditCardIcon,
  ScissorsIcon,
  LayersIcon,
  GlobeIcon,
  MessageIcon,
  ChartIcon,
  SettingsIcon,
  SupportIcon,
  WhatsAppIcon,
  CalendarIcon,
  TicketIcon,
  BuildingIcon
} from '../components/Icons'

// PÁGINAS
import Dashboard from './panel/Dashboard'
import Orders from './panel/Orders'
import Appointments from './panel/Appointments'
import Products from './panel/Products'
import Services from './panel/Services'
import Settings from './panel/Settings'
import Support from './panel/Support'
import Website from './panel/Website'
import Messages from './panel/Messages'
import WhatsAppChat from './panel/WhatsAppChat'
import OnlineBooking from './panel/OnlineBooking'
import MercadoPago from './panel/MercadoPago'
import PDVConfig from './panel/PDVConfig'
import WhatsAppSettings from './WhatsAppSettings'
import Coupons from './panel/Coupons'
import BotGrupos from './panel/BotGrupos'
import AgentConfig from '../components/company/AgentConfig'

// Error Boundary
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #0f172a, #1e293b)',
          color: 'white',
          fontSize: '18px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>❌</div>
            <p>Ocorreu um erro ao carregar o painel</p>
            <p style={{ fontSize: '14px', color: '#ef4444', marginTop: '10px' }}>
              {this.state.error?.message || 'Erro desconhecido'}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                marginTop: '20px',
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Recarregar Página
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default function CompanyPanel() {

  const [companyId, setCompanyId] = useState(null)

  const [page, setPage] = useState('dashboard')

  const [companyData, setCompanyData] = useState({
    displayName: '',
    logo: '',
    phone: '',
    email: '',
    address: '',
    description: ''
  })

  const [pendingOrders, setPendingOrders] = useState(0)
  const [pendingAppointments, setPendingAppointments] = useState(0)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [showNotificationsModal, setShowNotificationsModal] = useState(false)
  const [showMessagesModal, setShowMessagesModal] = useState(false)
  const [notificationModalPosition, setNotificationModalPosition] = useState({ x: null, y: null })
  const [isDraggingNotification, setIsDraggingNotification] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Resetar posição quando modal fecha
  useEffect(() => {
    if (!showNotificationsModal) {
      setNotificationModalPosition({ x: null, y: null })
    }
  }, [showNotificationsModal])

  const [removedNotifications, setRemovedNotifications] = useState(() => {
    const saved = localStorage.getItem(`removedNotifications_${companyId}`)
    return saved ? new Set(JSON.parse(saved)) : new Set()
  })
  const [notifiedRatings, setNotifiedRatings] = useState(() => {
    const saved = localStorage.getItem(`notifiedRatings_${companyId}`)
    return saved ? new Set(JSON.parse(saved)) : new Set()
  })
  const [modules, setModules] = useState([])
  const [hasWebsiteModule, setHasWebsiteModule] = useState(false)
  const [hasOnlineBookingModule, setHasOnlineBookingModule] = useState(false)
  const [hasBotAgendamentoModule, setHasBotAgendamentoModule] = useState(false)
  const [hasCatalogModule, setHasCatalogModule] = useState(false)
  const [hasPDVModule, setHasPDVModule] = useState(false)
  const [hasPixModule, setHasPixModule] = useState(false)
  const [hasWhatsAppModule, setHasWhatsAppModule] = useState(false)
  const [manualMode, setManualMode] = useState(false)
  const [subscriptionStatus, setSubscriptionStatus] = useState(null)
  const [showAgentConfig, setShowAgentConfig] = useState(false)

  // Função helper para navegar e fechar o menu mobile automaticamente
  function handleNavigate(targetPage) {
    setPage(targetPage)
    setIsSidebarOpen(false)
  }

  // pega companyId do localStorage (seguro)
  useEffect(() => {
    const id = localStorage.getItem('companyId')
    setCompanyId(id)
  }, [])

  // carrega dados somente quando companyId existir
  useEffect(() => {
    if (!companyId) return

    loadPendingOrders()
    loadUnreadNotifications()
    loadRatings() // Carregar avaliações na inicialização (do JSON local)
    loadCompanyData()
    loadModules()
    loadSubscriptionStatus()

    // Atualizar contadores a cada 5 segundos (sem avaliações)
    const interval = setInterval(() => {
      loadPendingOrders()
      loadUnreadNotifications()
    }, 5000)

    return () => {
      clearInterval(interval)
    }

  }, [companyId])

  // Atualizar contador quando notifications mudar
  useEffect(() => {
    const unreadCount = notifications.filter(n => !n.read).length
    setUnreadNotifications(unreadCount)
  }, [notifications])

  // Salvar removedNotifications no localStorage
  useEffect(() => {
    if (companyId) {
      localStorage.setItem(`removedNotifications_${companyId}`, JSON.stringify([...removedNotifications]))
    }
  }, [removedNotifications, companyId])

  // Salvar notifiedRatings no localStorage
  useEffect(() => {
    if (companyId) {
      localStorage.setItem(`notifiedRatings_${companyId}`, JSON.stringify([...notifiedRatings]))
    }
  }, [notifiedRatings, companyId])

  // =========================
  // API CALLS
  // =========================

  async function loadCompanyData() {
    try {
      const response = await api.get(`/company/${companyId}`)

      setCompanyData({
        displayName: response.data.displayName || '',
        logo: response.data.logo
          ? `${API_BASE_URL}${response.data.logo}?t=${Date.now()}`
          : 'https://placehold.co/100x100',
        phone: response.data.phone || '',
        email: response.data.email || '',
        address: response.data.address || '',
        description: response.data.description || ''
      })

    } catch (err) {
      console.log(err)
    }
  }

  async function loadPendingOrders() {
    try {
      const token = localStorage.getItem('token')

      const response = await api.get(
        `/pedidos/listar/orders/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const pending = response.data.orders.filter(
        order => order.status === 'pending'
      )

      setPendingOrders(pending.length)

    } catch (err) {
      // Ignora erros silenciosamente durante o polling
    }
  }

  async function loadUnreadNotifications() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get(`/api/messages/${companyId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const conversations = response.data.conversations || []
      const totalUnread = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0)
      setUnreadMessages(totalUnread)
    } catch (err) {
      // Ignora erros silenciosamente durante o polling
    }
  }

  async function loadRatings() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get('/api/orders/ratings', {
        headers: { Authorization: `Bearer ${token}` }
      })

      const ratings = response.data || []

      ratings.forEach(rating => {
        const ratingKey = `rating_${rating.id}`

        if (!notifiedRatings.has(ratingKey) && !removedNotifications.has(ratingKey)) {
          const starText = rating.rating === 1 ? 'estrela' : 'estrelas'
          const message = rating.comment
            ? `${rating.customerName} avaliou com ${rating.rating} ${starText}: "${rating.comment}"`
            : `${rating.customerName} avaliou com ${rating.rating} ${starText}`

          addNotification('rating', 'Nova avaliação recebida', message, {
            orderId: rating.orderId,
            ratingId: rating.id,
            ratedAt: rating.ratedAt
          })

          setNotifiedRatings(prev => new Set([...prev, ratingKey]))
        }
      })
    } catch (err) {
      console.log('Erro ao carregar avaliações:', err)
    }
  }

  function addNotification(type, title, message, metadata = {}) {
    const newNotification = {
      id: Date.now(),
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      ...metadata
    }
    setNotifications(prev => [newNotification, ...prev])
    setUnreadNotifications(prev => prev + 1)
  }

  async function removeNotification(id) {
    const notification = notifications.find(n => n.id === id)

    if (notification && notification.type === 'rating' && notification.ratingId) {
      try {
        const token = localStorage.getItem('token')
        await api.delete(`/api/orders/ratings/${notification.ratingId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } catch (err) {
        console.log('Erro ao remover avaliação do JSON local:', err)
      }
    }

    if (notification && notification.type === 'rating') {
      const notificationKey = notification.ratingId
        ? `rating_${notification.ratingId}`
        : notification.orderId
        ? `rating_order_${notification.orderId}`
        : `${notification.title}_${notification.message}`
      setRemovedNotifications(prev => new Set([...prev, notificationKey]))
    }

    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  function markNotificationAsRead(id) {
    setNotifications(prev => prev.map(n =>
      n.id === id ? { ...n, read: true } : n
    ))
    setUnreadNotifications(prev => Math.max(0, prev - 1))
  }

  function handleNotificationMouseDown(e) {
    if (e.target.closest('.modal-close') || e.target.closest('button')) return

    const modal = document.querySelector('.notifications-modal')
    if (!modal) return

    const rect = modal.getBoundingClientRect()

    if (notificationModalPosition.x === null && notificationModalPosition.y === null) {
      setNotificationModalPosition({
        x: rect.left,
        y: rect.top
      })
    }

    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    })
    setIsDraggingNotification(true)
  }

  function handleNotificationMouseMove(e) {
    if (!isDraggingNotification) return

    const newX = e.clientX - dragOffset.x
    const newY = e.clientY - dragOffset.y

    const maxX = window.innerWidth - 400
    const maxY = window.innerHeight - 300

    setNotificationModalPosition({
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    })
  }

  function handleNotificationMouseUp() {
    setIsDraggingNotification(false)
  }

  useEffect(() => {
    if (isDraggingNotification) {
      document.addEventListener('mousemove', handleNotificationMouseMove)
      document.addEventListener('mouseup', handleNotificationMouseUp)
      return () => {
        document.removeEventListener('mousemove', handleNotificationMouseMove)
        document.removeEventListener('mouseup', handleNotificationMouseUp)
      }
    }
  }, [isDraggingNotification, dragOffset])

  function markAllNotificationsAsRead() {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadNotifications(0)
  }

  async function loadModules() {
    try {
      const token = localStorage.getItem('token')

      const response = await api.get(
        `/companies/modules/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const loadedModules = response.data.modules || []
      setModules(loadedModules)

      setHasWebsiteModule(loadedModules.includes('website'))
      setHasOnlineBookingModule(loadedModules.includes('webagendamento'))
      setHasBotAgendamentoModule(loadedModules.includes("scheduling"))
      setHasCatalogModule(loadedModules.includes('catalog'))
      setHasPDVModule(loadedModules.includes('pdv_caixa'))
      setHasPixModule(loadedModules.includes('pix') || loadedModules.includes('pixAutomatico'))
      setHasWhatsAppModule(loadedModules.includes('qrcode'))

    } catch (err) {
      console.log(err)
    }
  }

  async function loadSubscriptionStatus() {
    try {
      const token = localStorage.getItem('token')
      const response = await api.get('/auth/subscription-status', {
        headers: { Authorization: `Bearer ${token}` }
      })
      setSubscriptionStatus(response.data)
    } catch (err) {
      console.error('Erro ao carregar status da assinatura:', err)
    }
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('companyId')
    window.location.href = '/'
  }

  // loading seguro (evita tela preta)
  if (!companyId) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'linear-gradient(135deg, #0f172a, #1e293b)',
        color: 'white',
        fontSize: '18px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
          <p>Empresa não selecionada</p>
          <p style={{ fontSize: '14px', color: '#94a3b8', marginTop: '10px' }}>
            Por favor, selecione uma empresa no Dashboard
          </p>
          <button
            onClick={() => window.location.href = '/dashboard'}
            style={{
              marginTop: '20px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Ir para Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className='dashboard'>

        {/* Backdrop para mobile */}
        {isSidebarOpen && (
          <div
            className='sidebar-backdrop active'
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>

          {/* Brand Header */}
          <div className='sidebar-brand-header'>
            <div className='sidebar-brand-left'>
              <div className='sidebar-brand-logo'>
                <div className='sidebar-brand-k'>K</div>
              </div>
              <div className='sidebar-brand-info'>
                <span className='sidebar-brand-name'>KRYPTON</span>
                <span className='sidebar-brand-badge'>OS</span>
              </div>
            </div>
            <button
              className='sidebar-close-button'
              onClick={() => setIsSidebarOpen(false)}
              aria-label='Fechar menu'
            >
              <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                <line x1='18' y1='6' x2='6' y2='18'></line>
                <line x1='6' y1='6' x2='18' y2='18'></line>
              </svg>
            </button>
          </div>

          {/* Card do Perfil da Loja */}
          <div className='sidebar-profile-card' onClick={() => handleNavigate('settings')}>
            <div className='sidebar-profile-avatar'>
              {companyData.logo ? (
                <img
                  src={companyData.logo}
                  alt='logo'
                  className='sidebar-profile-img'
                />
              ) : (
                <div className='sidebar-profile-placeholder'>
                  <span className='sidebar-profile-placeholder-top'>Loja</span>
                  <span className='sidebar-profile-placeholder-bottom'>Premium</span>
                </div>
              )}
              <div className='sidebar-profile-dot'></div>
            </div>
            <div className='sidebar-profile-info'>
              <p className='sidebar-profile-name'>{companyData.displayName || 'Empresa'}</p>
              <div className='sidebar-profile-meta'>
                <span className='sidebar-profile-username'>@{companyId}</span>
                <span className='sidebar-profile-separator'>•</span>
                <span className={`sidebar-profile-badge ${subscriptionStatus?.isInTrial ? 'trial' : 'pro'}`}>
                  {subscriptionStatus?.isInTrial ? 'Trial' : 'Pro'}
                </span>
              </div>
            </div>
            <div className='sidebar-profile-chevron'>
              <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                <path d='m7 15 5 5 5-5'/>
                <path d='m7 9 5-5 5 5'/>
              </svg>
            </div>
          </div>

          {/* Navegação Principal */}
          <nav className='sidebar-nav'>

            {/* Seção: Gestão & Operação */}
            <div className='sidebar-section'>
              <p className='sidebar-section-title'>Gestão & Operação</p>

              <button
                className={`sidebar-nav-item ${page === 'dashboard' ? 'active' : ''}`}
                onClick={() => handleNavigate('dashboard')}
              >
                <span className='sidebar-nav-indicator'></span>
                <span className='sidebar-nav-icon'><OverviewIcon size={18} /></span>
                <span className='sidebar-nav-text'>Visão Geral</span>
              </button>

              <button
                className={`sidebar-nav-item ${page === 'orders' ? 'active' : ''}`}
                onClick={() => handleNavigate('orders')}
              >
                <span className='sidebar-nav-indicator'></span>
                <span className='sidebar-nav-icon'><ShoppingBagIcon size={18} /></span>
                <span className='sidebar-nav-text'>Pedidos</span>
                {pendingOrders > 0 && (
                  <span className='sidebar-nav-badge'>{pendingOrders}</span>
                )}
              </button>

              <button
                className={`sidebar-nav-item ${page === 'appointments' ? 'active' : ''}`}
                onClick={() => handleNavigate('appointments')}
              >
                <span className='sidebar-nav-indicator'></span>
                <span className='sidebar-nav-icon'><ClipboardIcon size={18} /></span>
                <span className='sidebar-nav-text'>Agendamentos</span>
                {pendingAppointments > 0 && (
                  <span className='sidebar-nav-badge'>{pendingAppointments}</span>
                )}
              </button>

              {hasCatalogModule && (
                <button
                  className={`sidebar-nav-item ${page === 'products' ? 'active' : ''}`}
                  onClick={() => handleNavigate('products')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><BoxIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Produtos</span>
                </button>
              )}

              {hasPDVModule && (
                <button
                  className={`sidebar-nav-item ${page === 'pdv' ? 'active' : ''}`}
                  onClick={() => handleNavigate('pdv')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><CreditCardIcon size={18} /></span>
                  <span className='sidebar-nav-text'>PDV Caixa</span>
                </button>
              )}

              {hasBotAgendamentoModule && (
                <button
                  className={`sidebar-nav-item ${page === 'services' ? 'active' : ''}`}
                  onClick={() => handleNavigate('services')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><ScissorsIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Serviços</span>
                </button>
              )}
            </div>

            {/* Seção: Canais & Assinatura */}
            <div className='sidebar-section'>
              <p className='sidebar-section-title'>Canais & Assinatura</p>

              {hasWebsiteModule && (
                <button
                  className={`sidebar-nav-item ${page === 'website' ? 'active' : ''}`}
                  onClick={() => handleNavigate('website')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><GlobeIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Web Site</span>
                  <span className='sidebar-nav-dot' title='Site publicado'></span>
                </button>
              )}

              {hasWebsiteModule && (
                <button
                  className={`sidebar-nav-item ${page === 'coupons' ? 'active' : ''}`}
                  onClick={() => handleNavigate('coupons')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><ClipboardIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Cupons</span>
                </button>
              )}

              {hasWebsiteModule && (
                <button
                  className={`sidebar-nav-item ${page === 'messages' ? 'active' : ''}`}
                  onClick={() => handleNavigate('messages')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><MessageIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Mensagens</span>
                  {unreadMessages > 0 && (
                    <span className='sidebar-nav-badge'>{unreadMessages}</span>
                  )}
                </button>
              )}

              {hasWebsiteModule && (
                <button
                  className={`sidebar-nav-item ${page === 'whatsapp-chat' ? 'active' : ''}`}
                  onClick={() => handleNavigate('whatsapp-chat')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><WhatsAppIcon size={18} /></span>
                  <span className='sidebar-nav-text'>WhatsApp Web</span>
                </button>
              )}

              {hasWebsiteModule && (
                <button
                  className={`sidebar-nav-item ${page === 'bot-grupos' ? 'active' : ''}`}
                  onClick={() => handleNavigate('bot-grupos')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'>🤖</span>
                  <span className='sidebar-nav-text'>Bot Grupos</span>
                </button>
              )}

              <button
                className={`sidebar-nav-item ${page === 'modules' ? 'active' : ''}`}
                onClick={() => handleNavigate('modules')}
              >
                <span className='sidebar-nav-indicator'></span>
                <span className='sidebar-nav-icon'><LayersIcon size={18} /></span>
                <span className='sidebar-nav-text'>Planos</span>
                {subscriptionStatus?.isInTrial && (
                  <span className='sidebar-nav-upgrade'>Upgrade</span>
                )}
              </button>

              {hasOnlineBookingModule && (
                <button
                  className={`sidebar-nav-item ${page === 'online-booking' ? 'active' : ''}`}
                  onClick={() => handleNavigate('online-booking')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><CalendarIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Web Agendamentos</span>
                </button>
              )}

              {hasPixModule && (
                <button
                  className={`sidebar-nav-item ${page === 'mercadopago' ? 'active' : ''}`}
                  onClick={() => handleNavigate('mercadopago')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><CreditCardIcon size={18} /></span>
                  <span className='sidebar-nav-text'>Mercado Pago</span>
                </button>
              )}

              {hasWhatsAppModule && (
                <button
                  className={`sidebar-nav-item ${page === 'whatsapp-settings' ? 'active' : ''}`}
                  onClick={() => handleNavigate('whatsapp-settings')}
                >
                  <span className='sidebar-nav-indicator'></span>
                  <span className='sidebar-nav-icon'><WhatsAppIcon size={18} /></span>
                  <span className='sidebar-nav-text'>WhatsApp</span>
                </button>
              )}
            </div>

          </nav>

          {/* Rodapé da Sidebar */}
          <div className='sidebar-footer'>
            <button
              className={`sidebar-footer-item ${page === 'settings' ? 'active' : ''}`}
              onClick={() => handleNavigate('settings')}
            >
              <span className='sidebar-footer-icon'><SettingsIcon size={18} /></span>
              <span className='sidebar-footer-text'>Configurações</span>
            </button>

            <button
              className={`sidebar-footer-item ${page === 'support' ? 'active' : ''}`}
              onClick={() => handleNavigate('support')}
            >
              <span className='sidebar-footer-icon'><SupportIcon size={18} /></span>
              <span className='sidebar-footer-text'>Suporte</span>
            </button>

            <button
              className='sidebar-footer-item sidebar-footer-logout'
              onClick={logout}
            >
              <span className='sidebar-footer-icon'>
                <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                  <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'/>
                  <polyline points='16 17 21 12 16 7'/>
                  <line x1='21' x2='9' y1='12' y2='12'/>
                </svg>
              </span>
              <span className='sidebar-footer-text'>Sair</span>
            </button>
          </div>

        </aside>

        <main className='content'>

          {/* Header simples da empresa - aparece em todas as páginas */}
          <div className='company-header-simple'>
            <div className='company-header-left'>
              <button
                className='mobile-menu-button'
                onClick={() => setIsSidebarOpen(true)}
                aria-label='Abrir menu'
              >
                <svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                  <line x1='3' y1='12' x2='21' y2='12'></line>
                  <line x1='3' y1='6' x2='21' y2='6'></line>
                  <line x1='3' y1='18' x2='21' y2='18'></line>
                </svg>
              </button>
              <img
                src={companyData.logo || 'https://placehold.co/80'}
                alt='logo'
                className='company-header-logo'
              />
              <div className='company-header-info'>
                <h1>{companyData.displayName}</h1>
                <p>@{companyId}</p>
              </div>
            </div>

            <div className='company-header-actions'>
              <div className='company-header-status'>
                <div className='status-dot'></div>
                Online
              </div>

              {/* Notification Bell Icon */}
              <div
                className='header-icon-button'
                onClick={() => setShowNotificationsModal(true)}
                title='Notificações'
              >
                <FaBell size={18} color='#64748b' />
                {unreadNotifications > 0 && (
                  <div className='notification-badge'>
                    {unreadNotifications}
                  </div>
                )}
              </div>

              {/* Global Chat Icon */}
              {hasWebsiteModule && (
                <div
                  className='header-icon-button'
                  onClick={() => setShowMessagesModal(true)}
                  title='Mensagens Globais'
                >
                  <FaComments size={18} color='#64748b' />
                  {unreadMessages > 0 && (
                    <div className='notification-badge'>
                      {unreadMessages}
                    </div>
                  )}
                </div>
              )}

              <button
                className={`manual-mode-toggle ${manualMode ? 'active' : ''}`}
                onClick={() => {
                  setManualMode(!manualMode)
                }}
              >
                {manualMode ? '🤖 Ativar Bot' : '👤 Atender Manualmente'}
              </button>

              <button
                className="agent-config-button"
                onClick={() => setShowAgentConfig(true)}
                title="Configurar Agente de IA"
              >
                🤖 Configurar IA
              </button>
            </div>
          </div>

          {/* Barra Rápida Mobile (acesso ao Bot/Manual e Configurar IA no celular) */}
          <div className='mobile-quick-bar'>
            <button
              className={`mobile-quick-btn ${manualMode ? 'active' : ''}`}
              onClick={() => setManualMode(!manualMode)}
            >
              {manualMode ? '🤖 Ativar Bot' : '👤 Manual'}
            </button>
            <button
              className='mobile-quick-btn primary'
              onClick={() => setShowAgentConfig(true)}
            >
              🤖 Configurar IA
            </button>
          </div>

          {/* Subscription Banner */}
          {subscriptionStatus && subscriptionStatus.isInTrial && (
            <div className='subscription-banner trial'>
              <div className='subscription-banner-left'>
                <span className='subscription-banner-icon'>🎁</span>
                <div>
                  <h3>Período de Teste Grátis</h3>
                  <p>
                    Você tem {subscriptionStatus.trialDaysRemaining} dias restantes para testar todos os módulos!
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleNavigate('modules')}
                className='subscription-banner-btn trial'
              >
                Ver Planos
              </button>
            </div>
          )}

          {!subscriptionStatus?.hasSubscription && !subscriptionStatus?.isInTrial && (
            <div className='subscription-banner expired'>
              <div className='subscription-banner-left'>
                <span className='subscription-banner-icon'>⚠️</span>
                <div>
                  <h3>Período de Teste Encerrado</h3>
                  <p>
                    Assine um plano para continuar usando o KRYPTON
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleNavigate('modules')}
                className='subscription-banner-btn expired'
              >
                Assinar Agora
              </button>
            </div>
          )}

          {page === 'dashboard' && <Dashboard companyId={companyId} pendingOrders={pendingOrders} />}
          {page === 'orders' && <Orders companyId={companyId} onNotification={addNotification} />}
          {page === 'appointments' && <Appointments companyId={companyId} onNotification={addNotification} onPendingCountChange={setPendingAppointments} />}
          {page === 'products' && <Products />}
          {page === 'services' && <Services />}
          {page === 'settings' && <Settings onUpdate={loadCompanyData} onNotification={addNotification} />}
          {page === 'support' && <Support />}
          {page === 'modules' && <Modules companyId={companyId} onUpdate={loadModules} isReadOnly={false} />}
          {page === 'website' && <Website />}
          {page === 'coupons' && <Coupons />}
          {page === 'messages' && <Messages companyId={companyId} />}
          {page === 'whatsapp-chat' && <WhatsAppChat companyId={companyId} />}
          {page === 'bot-grupos' && <BotGrupos />}
          {page === 'online-booking' && <OnlineBooking />}
          {page === 'mercadopago' && <MercadoPago companyId={companyId} />}
          {page === 'pdv' && <PDVConfig />}
          {page === 'qrcode' && <CompanyQRCode companyId={companyId} />}
          {page === 'whatsapp-settings' && <WhatsAppSettings />}

        </main>

        {/* Notifications Modal */}
        {/* Notifications Modal */}
{/* Notifications Modal */}
{showNotificationsModal && (
  <div className='modal-overlay' onClick={() => setShowNotificationsModal(false)}>
    <div
      className='modal-content notifications-modal krypton-notif-modal'
      onClick={e => e.stopPropagation()}
      style={{
        position: notificationModalPosition.x === null && notificationModalPosition.y === null ? 'relative' : 'absolute',
        left: notificationModalPosition.x !== null ? `${notificationModalPosition.x}px` : 'auto',
        top: notificationModalPosition.y !== null ? `${notificationModalPosition.y}px` : 'auto',
        cursor: isDraggingNotification ? 'grabbing' : 'default'
      }}
    >
      <div
        className='modal-header krypton-notif-header'
        style={{
          cursor: isDraggingNotification ? 'grabbing' : 'grab',
          userSelect: 'none'
        }}
        onMouseDown={handleNotificationMouseDown}
      >
        <div className='modal-header-title-wrap krypton-notif-title-wrap'>
          <h2>Notificações</h2>
          {unreadNotifications > 0 && (
            <span className='notifications-count-pill krypton-notif-pill'>
              {unreadNotifications}
            </span>
          )}
        </div>

        <div className='modal-header-actions krypton-notif-header-actions'>
          {notifications.filter(n => !n.read).length > 0 && (
            <button
              type='button'
              className='mark-all-read-btn krypton-notif-mark-all'
              onClick={markAllNotificationsAsRead}
            >
              ✓ Marcar todas
            </button>
          )}
          <button
            type='button'
            className='modal-close krypton-notif-close'
            onClick={() => setShowNotificationsModal(false)}
            aria-label='Fechar notificações'
          >
            ✕
          </button>
        </div>
      </div>

      <div className='modal-body krypton-notif-body'>
        {notifications.length === 0 ? (
          <div className='empty-state krypton-notif-empty'>
            <div className='empty-state-icon krypton-notif-empty-icon'>🔔</div>
            <p>Tudo em dia por aqui!</p>
            <span>Nenhuma notificação nova no momento.</span>
          </div>
        ) : (
          notifications.map(notification => (
            <div
              key={notification.id}
              className={`notification-item krypton-notif-item ${notification.read ? 'read' : 'unread'}`}
              onClick={() => markNotificationAsRead(notification.id)}
            >
              <div className={`notification-icon krypton-notif-icon type-${notification.type || 'default'}`}>
                {notification.type === 'order' && '🛒'}
                {notification.type === 'appointment' && '📅'}
                {notification.type === 'profile' && '👤'}
                {notification.type === 'message' && '💬'}
                {notification.type === 'rating' && '⭐'}
                {!notification.type && '📢'}
              </div>

              <div className='notification-content krypton-notif-content'>
                <div className='notification-title-row krypton-notif-title-row'>
                  <span className='notification-title krypton-notif-title'>{notification.title}</span>
                  {!notification.read && <span className='notification-unread-dot krypton-notif-dot' />}
                </div>
                <div className='notification-message krypton-notif-message'>{notification.message}</div>
                <div className='notification-time krypton-notif-time'>
                  {new Date(notification.timestamp).toLocaleString('pt-BR')}
                </div>
              </div>

              <button
                type='button'
                className='notification-remove krypton-notif-remove'
                title='Remover notificação'
                onClick={(e) => {
                  e.stopPropagation()
                  removeNotification(notification.id)
                }}
              >
                <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                  <polyline points='3 6 5 6 21 6'></polyline>
                  <path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'></path>
                </svg>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
)}

        {/* Global Messages Modal */}
        {showMessagesModal && (
          <div className='modal-overlay' onClick={() => setShowMessagesModal(false)}>
            <div className='modal-content messages-global-modal' onClick={e => e.stopPropagation()}>
              <div className='modal-header'>
                <h2>💬 Mensagens Globais</h2>
                <button className='modal-close' onClick={() => setShowMessagesModal(false)}>×</button>
              </div>
              <div className='modal-body'>
                <Messages companyId={companyId} />
              </div>
            </div>
          </div>
        )}

        {/* Agent Config Modal */}
        {showAgentConfig && (
          <AgentConfig
            companyId={companyId}
            onClose={() => setShowAgentConfig(false)}
          />
        )}

      </div>
    </ErrorBoundary>
  )
}