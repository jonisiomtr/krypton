import { useState, useEffect } from 'react'
import api from '../../services/api'

import '../../styles/painelEmpresas/website.css'

export default function Website() {
  const [companyId, setCompanyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [previewTheme, setPreviewTheme] = useState('light')
  const [toast, setToast] = useState({ show: false, message: '' })
  const [config, setConfig] = useState({
    storeName: '',
    tagline: '',
    description: '',
    address: '',
    logo: '',
    bannerImage: '',
    primaryColor: '#FF8000',
    hasDelivery: true,
    deliveryTime: '50 a 60 min',
    deliveryFeeMin: 6,
    deliveryFeeMax: 15,
    pickupTime: '30 min',
    whatsapp: '',
    rating: '0,0',
    minimumOrder: 10,
    email: '',
    phone: '',
    theme: 'light',
    active: true,
    paymentMethods: {
      cash: true,
      creditCard: true,
      pix: true
    },
    hours: {
      domingo: { open: null, close: null },
      segunda: { open: '09:00', close: '22:00' },
      terca: { open: '09:00', close: '22:00' },
      quarta: { open: '09:00', close: '22:00' },
      quinta: { open: '09:00', close: '22:00' },
      sexta: { open: '09:00', close: '22:00' },
      sabado: { open: '09:00', close: '20:00' }
    }
  })

  const [previewUrl, setPreviewUrl] = useState('')
  const [initialConfig, setInitialConfig] = useState(null)

  useEffect(() => {
    const cid = localStorage.getItem('companyId')
    console.log('CompanyId from localStorage:', cid)
    setCompanyId(cid)
    
    // Set preview URL imediatamente para não ter href vazio
    if (cid) {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4177'
      const baseUrl = apiBaseUrl.startsWith('http') ? apiBaseUrl : window.location.origin
      const url = `${baseUrl}/site/${cid}`
      console.log('Preview URL set immediately:', url)
      setPreviewUrl(url)
    }
    
    loadConfig(cid)
  }, [])

  useEffect(() => {
    if (config.storeName) {
      setInitialConfig(config)
    }
  }, [config])

  const showToast = (message) => {
    setToast({ show: true, message })
    setTimeout(() => setToast({ show: false, message: '' }), 3000)
  }

  const handleReset = () => {
    if (initialConfig) {
      setConfig(initialConfig)
      showToast('Alterações descartadas')
    }
  }

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(previewUrl)
    showToast('Link copiado para a área de transferência!')
  }

  const handleColorSelect = (color, name) => {
    setConfig({ ...config, primaryColor: color })
  }

  async function loadConfig(cid) {
    console.log('loadConfig called with companyId:', cid)
    try {
      const response = await api.get('/api/site/config/me')
      if (response.data) {
        setConfig({
          ...config,
          ...response.data,
          hours: response.data.hours || config.hours
        })
      }
      // Usa a mesma lógica do OnlineBooking
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4177'
      const baseUrl = apiBaseUrl.startsWith('http') ? apiBaseUrl : window.location.origin
      const url = `${baseUrl}/site/${cid}`
      console.log('Preview URL set to:', url)
      setPreviewUrl(url)
    } catch (err) {
      console.log('Erro ao carregar configuração:', err)
      // Não mostra alert se não tiver config ainda (primeiro acesso)
    } finally {
      setLoading(false)
    }
  }

  async function saveConfig() {
    try {
      setSaving(true)
      await api.post('/api/site/config/me', config)
      alert('Configurações salvas com sucesso!')
    } catch (err) {
      console.log('Erro ao salvar:', err)
      alert('Erro ao salvar configurações')
    } finally {
      setSaving(false)
    }
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('image', file)

    try {
      const response = await api.post('/api/upload', formData)
      setConfig({ ...config, logo: response.data.url })
    } catch (error) {
      console.error('Erro ao fazer upload:', error)
      alert('Erro ao fazer upload da logo')
    }
  }

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('image', file)

    try {
      const response = await api.post('/api/upload', formData)
      setConfig({ ...config, bannerImage: response.data.url })
    } catch (error) {
      console.error('Erro ao fazer upload:', error)
      alert('Erro ao fazer upload da capa')
    }
  }

  if (loading) {
    return (
      <div className='website-loading'>
        <div className='loading-spinner'></div>
        <p>Carregando configurações...</p>
      </div>
    )
  }

  return (
    <div className='website-page'>
      <div className='website-header'>
        <h2>🌐 Configurações do Site</h2>
        <p>Personalize o site da sua empresa</p>
      </div>

      {/* STATUS CARD COM TOGGLE E COPIAR */}
      <div className='status-card'>
        <div className='status-left'>
          <label className='toggle-switch'>
            <input
              type='checkbox'
              checked={config.active}
              onChange={(e) => setConfig({ ...config, active: e.target.checked })}
            />
            <span className='toggle-slider'></span>
          </label>
          <div className={`status-badge ${config.active ? 'active' : 'inactive'}`}>
            <span className='status-dot'></span>
            <span className='status-text'>{config.active ? 'Site Ativo' : 'Site Pausado'}</span>
          </div>
          <span className='status-subtext'>
            {config.active ? 'Visível para seus clientes na web' : 'Oculto temporariamente para visitantes'}
          </span>
        </div>
        <div className='status-right'>
          <div className='url-display'>
            <span className='url-icon'>🔗</span>
            <span className='url-text'>{previewUrl}</span>
          </div>
          <button className='copy-button' onClick={handleCopyUrl}>
            📋 Copiar
          </button>
          <a href={previewUrl} target='_blank' className='preview-button'>
            👁️ Abrir Preview
          </a>
        </div>
      </div>

      


      {/* COLUNA ESQUERDA: FORMULÁRIOS */}
      <div className='config-forms-column'>

      {/* INFORMAÇÕES BÁSICAS */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>🧶</span>
          Informações Básicas
        </h3>
        <div className='inputesDeco'>
          <label>Nome da Loja</label>
          <input 
            type='text'
            value={config.storeName}
            onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
            placeholder='Nome da sua loja'
          />
        </div>
        <div className='form-group'>
          <label>Tagline</label>
          <input
            type='text'
            value={config.tagline}
            onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
            placeholder='Ex: Peixaria · Delivery'
          />
        </div>
        <div className='form-group'>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <label>Descrição</label>
            <span className='char-counter'>{config.description?.length || 0} / 160</span>
          </div>
          <textarea
            value={config.description}
            onChange={(e) => setConfig({ ...config, description: e.target.value })}
            placeholder='Descrição da loja que aparecerá no site'
            rows={3}
            maxLength={160}
          />
          <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            Dica: Uma descrição objetiva aumenta a conversão de pedidos pelo celular.
          </p>
        </div>
        <div className='form-group'>
          <label>Endereço</label>
          <input
            type="text"
            value={config.address}
            onChange={(e) => setConfig({ ...config, address: e.target.value })}
            placeholder='Ex: Rua das Flores, 123 - Centro'
          />
        </div>
        <div className='form-group' style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <input
            type="checkbox"
            id="hasDelivery"
            checked={config.hasDelivery}
            onChange={(e) => setConfig({ ...config, hasDelivery: e.target.checked })}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <label htmlFor="hasDelivery" style={{ cursor: 'pointer', margin: 0, fontWeight: '500' }}>
            Faz entrega?
          </label>
        </div>
        <div className='form-group'>
          <label>Logo</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {config.logo && (
              <img src={config.logo} alt="Logo" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }} />
            )}
            <label style={{ padding: '12px 24px', background: '#FF8000', color: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}>
              📷 Alterar Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
        <div className='form-group'>
          <label>Imagem de Capa (Banner)</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {config.bannerImage && (
              <img src={config.bannerImage} alt="Capa" style={{ width: '200px', height: '100px', objectFit: 'cover', borderRadius: '8px' }} />
            )}
            <label style={{ padding: '12px 24px', background: '#FF8000', color: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}>
              📷 Alterar Capa
              <input type="file" accept="image/*" onChange={handleBannerUpload} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>

      {/* FORMAS DE PAGAMENTO */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>💳</span>
          Formas de Pagamento
        </h3>
        <p style={{ color: '#64748b', marginBottom: '16px', fontSize: '14px' }}>
          Selecione as formas de pagamento disponíveis para seus clientes.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="checkbox"
              id="paymentCash"
              checked={config.paymentMethods?.cash}
              onChange={(e) => setConfig({
                ...config,
                paymentMethods: {
                  ...config.paymentMethods,
                  cash: e.target.checked
                }
              })}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
            <label htmlFor="paymentCash" style={{ cursor: 'pointer', margin: 0, fontWeight: '500', color: '#000000' }}>
              💵 Dinheiro
            </label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="checkbox"
              id="paymentCreditCard"
              checked={config.paymentMethods?.creditCard}
              onChange={(e) => setConfig({
                ...config,
                paymentMethods: {
                  ...config.paymentMethods,
                  creditCard: e.target.checked
                }
              })}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
            <label htmlFor="paymentCreditCard" style={{ cursor: 'pointer', margin: 0, fontWeight: '500', color: '#000000' }}>
              💳 Cartão de Crédito
            </label>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="checkbox"
              id="paymentPix"
              checked={config.paymentMethods?.pix}
              onChange={(e) => setConfig({
                ...config,
                paymentMethods: {
                  ...config.paymentMethods,
                  pix: e.target.checked
                }
              })}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
            <label htmlFor="paymentPix" style={{ cursor: 'pointer', margin: 0, fontWeight: '500', color: '#000000' }}>
              🟣 Pix
            </label>
          </div>
        </div>
      </div>

      {/* CORES */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>🎨</span>
          Cores e Estilo
        </h3>
        <div className='form-group'>
          <label>Cor Principal</label>
          <div className='color-swatches'>
            <button 
              type='button'
              className={`color-swatch ${config.primaryColor === '#4F46E5' ? 'active' : ''}`}
              style={{ backgroundColor: '#4F46E5' }}
              onClick={() => handleColorSelect('#4F46E5', 'Índigo')}
              title='Índigo'
            />
            <button 
              type='button'
              className={`color-swatch ${config.primaryColor === '#059669' ? 'active' : ''}`}
              style={{ backgroundColor: '#059669' }}
              onClick={() => handleColorSelect('#059669', 'Esmeralda')}
              title='Esmeralda'
            />
            <button 
              type='button'
              className={`color-swatch ${config.primaryColor === '#0284C7' ? 'active' : ''}`}
              style={{ backgroundColor: '#0284C7' }}
              onClick={() => handleColorSelect('#0284C7', 'Azul Oceano')}
              title='Azul Oceano'
            />
            <button 
              type='button'
              className={`color-swatch ${config.primaryColor === '#EA580C' ? 'active' : ''}`}
              style={{ backgroundColor: '#EA580C' }}
              onClick={() => handleColorSelect('#EA580C', 'Laranja')}
              title='Laranja'
            />
            <button 
              type='button'
              className={`color-swatch ${config.primaryColor === '#0F172A' ? 'active' : ''}`}
              style={{ backgroundColor: '#0F172A' }}
              onClick={() => handleColorSelect('#0F172A', 'Grafite')}
              title='Grafite'
            />
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '12px' }}>
            <input
              type='color'
              value={config.primaryColor}
              onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
              style={{ width: '60px', height: '40px', padding: '4px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
            <input
              type='text'
              value={config.primaryColor}
              onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
              style={{ flex: 1, padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
            />
          </div>
        </div>
        <div style={{ padding: '16px', background: config.primaryColor, borderRadius: '8px', color: 'white', textAlign: 'center', fontWeight: '600' }}>
          Preview da cor principal
        </div>
        <div className='form-group'>
          <label>Tema</label>
          <div className='theme-toggle'>
            <button 
              type='button'
              className={`theme-btn ${config.theme === 'light' ? 'active' : ''}`}
              onClick={() => {
                setPreviewTheme('light');
                setConfig({ ...config, theme: 'light' });
              }}
            >
              ☀️ Claro
            </button>
            <button 
              type='button'
              className={`theme-btn ${config.theme === 'dark' ? 'active' : ''}`}
              onClick={() => {
                setPreviewTheme('dark');
                setConfig({ ...config, theme: 'dark' });
              }}
            >
              🌙 Escuro
            </button>
          </div>
        </div>
      </div>

      {/* ENTREGA */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>🚚</span>
          Entrega
        </h3>
        <div className='form-group'>
          <label>Tempo de Delivery</label>
          <input
            type='text'
            value={config.deliveryTime}
            onChange={(e) => setConfig({ ...config, deliveryTime: e.target.value })}
            placeholder='Ex: 50 a 60 min'
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className='form-group'>
            <label>Taxa Mínima (R$)</label>
            <input
              type='number'
              value={config.deliveryFeeMin}
              onChange={(e) => setConfig({ ...config, deliveryFeeMin: Number(e.target.value) })}
            />
          </div>
          <div className='form-group'>
            <label>Taxa Máxima (R$)</label>
            <input
              type='number'
              value={config.deliveryFeeMax}
              onChange={(e) => setConfig({ ...config, deliveryFeeMax: Number(e.target.value) })}
            />
          </div>
        </div>
        <div className='form-group'>
          <label>Tempo de Retirada</label>
          <input
            type='text'
            value={config.pickupTime}
            onChange={(e) => setConfig({ ...config, pickupTime: e.target.value })}
            placeholder='Ex: 30 min'
          />
        </div>
        <div className='form-group'>
          <label>Pedido Mínimo (R$)</label>
          <input
            type='number'
            value={config.minimumOrder}
            onChange={(e) => setConfig({ ...config, minimumOrder: Number(e.target.value) })}
          />
        </div>
      </div>

      {/* CONTATO */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>📱</span>
          Contato
        </h3>
        <div className='form-group'>
          <label>WhatsApp</label>
          <input
            type='text'
            value={config.whatsapp}
            onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
            placeholder='Ex: (11) 99999-0000'
          />
        </div>
        <div className='form-group'>
          <label>Email</label>
          <input
            type='email'
            value={config.email}
            onChange={(e) => setConfig({ ...config, email: e.target.value })}
            placeholder='Ex: contato@loja.com'
          />
        </div>
        <div className='form-group'>
          <label>Telefone</label>
          <input
            type='tel'
            value={config.phone}
            onChange={(e) => setConfig({ ...config, phone: e.target.value })}
            placeholder='Ex: (11) 99999-0000'
          />
        </div>
      </div>

      {/* HORÁRIOS DE FUNCIONAMENTO */}
      <div className='config-section'>
        <h3>
          <span className='section-icon'>🕐</span>
          Horários de Funcionamento
        </h3>
        <p style={{ color: '#64748b', marginBottom: '16px', fontSize: '14px' }}>
          Configure os horários de abertura e fechamento para cada dia da semana.
          Deixe em branco para indicar que a loja está fechada.
        </p>
        {Object.entries(config.hours || {}).map(([day, times]) => (
          <div key={day} style={{ color: 'black', marginBottom: '16px', padding: '16px', background: '#f8fafc', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <label style={{ color: 'black', fontWeight: '600', textTransform: 'capitalize' }}>{day}</label>
              <label style={{ color: 'black', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                <input
                  type='checkbox'
                  checked={times.open !== null && times.close !== null}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setConfig({
                        ...config,
                        hours: {
                          ...config.hours,
                          [day]: { open: '09:00', close: '22:00' }
                        }
                      })
                    } else {
                      setConfig({
                        ...config,
                        hours: {
                          ...config.hours,
                          [day]: { open: null, close: null }
                        }
                      })
                    }
                  }}
                />
                Aberto
              </label>
            </div>
            {times.open !== null && times.close !== null && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '13px', color: '#64748b' }}>Abertura</label>
                  <input
                    type='time'
                    value={times.open || ''}
                    onChange={(e) => setConfig({
                      ...config,
                      hours: {
                        ...config.hours,
                        [day]: { ...times, open: e.target.value }
                      }
                    })}
                    style={{ width: '100%', padding: '8px', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', color: '#64748b' }}>Fechamento</label>
                  <input
                    type='time'
                    value={times.close || ''}
                    onChange={(e) => setConfig({
                      ...config,
                      hours: {
                        ...config.hours,
                        [day]: { ...times, close: e.target.value }
                      }
                    })}
                    style={{ width: '100%', padding: '8px', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* SAVE BUTTON */}
      <div className='save-section'>
        
        <button
          className='save-button'
          onClick={saveConfig}
          disabled={saving}
        >
          {saving ? 'Salvando...' : '💾 Salvar Configurações'}
        </button>
      </div>
      </div>

      {/* COLUNA DIREITA: MOBILE PREVIEW */}
      <div className='mobile-preview-section'>
        <div className='preview-header'>
          <span className='preview-indicator'></span>
          <span className='preview-title'>Preview ao Vivo</span>
          <span className='preview-subtitle'>Atualiza enquanto você digita</span>
        </div>
        <div className='phone-frame'>
          <div className='phone-notch'></div>
          <div className={`phone-screen ${previewTheme}`}>
            <div className='phone-browser-bar'>
              <span className='browser-url'>{previewUrl}</span>
            </div>
            {!config.active && (
              <div className='offline-overlay'>
                <div className='offline-icon'>⚠️</div>
                <h4>Site Temporariamente Pausado</h4>
                <p>Ative a chave "Site Ativo" no painel ao lado para voltar a receber visitantes.</p>
              </div>
            )}
            <div className='phone-content'>
              {/* Header App */}
              <div className='preview-app-header'>
                <div className='preview-brand'>
                  {config.logo ? (
                    <img src={config.logo} alt="Logo" className='preview-header-logo' />
                  ) : (
                    <div className='preview-header-logo-placeholder' style={{ backgroundColor: config.primaryColor }}>
                      {config.storeName?.charAt(0)?.toUpperCase() || 'L'}
                    </div>
                  )}
                  <div className='preview-brand-text'>
                    <span className='preview-brand-name'>{config.storeName || 'Nome da Loja'}</span>
                    <span className='preview-brand-tag'>{config.tagline || 'Tagline'}</span>
                  </div>
                </div>
              </div>

              {/* Banner - Usa bannerImage se disponível, senão gradiente */}
              <div className='preview-header-banner' style={{ 
                background: config.bannerImage ? `url(${config.bannerImage}) center/cover` : `linear-gradient(135deg, ${config.primaryColor} 0%, #0F172A 100%)`
              }}>
                <div className='preview-banner-copy'>
                  <h1>{config.storeName || 'Nome da Loja'}</h1>
                  <p>{config.description || 'Descrição da loja'}</p>
                </div>
              </div>

              {/* Logo Central */}
              <div className='preview-store-logo'>
                {config.logo ? (
                  <img src={config.logo} alt="Logo" />
                ) : (
                  <div className='preview-store-logo-placeholder' style={{ backgroundColor: config.primaryColor }}>
                    {config.storeName?.charAt(0)?.toUpperCase() || 'L'}
                  </div>
                )}
              </div>

              {/* Store Content */}
              <div className='preview-store-content'>
                <div className='preview-store-content-top'>
                  <h1 className='preview-store-name'>{config.storeName || 'Nome da Loja'}</h1>
                  <div className='preview-store-rating'>
                    <strong>{config.rating || '0,0'}</strong>
                    <span>/ 5</span>
                    <span>★</span>
                    <span>Ver mais</span>
                  </div>
                  <div className='preview-store-badges'>
                    <span className='preview-store-badge preview-store-badge--open'>
                      <span>●</span> Aberto agora
                    </span>
                    <span className='preview-store-badge'>
                      <span>🏍️</span> Delivery {config.deliveryTime || '50 a 60 min'}
                    </span>
                    <span className='preview-store-badge'>
                      <span>🏪</span> Retirada {config.pickupTime || '30 min'}
                    </span>
                    <span className='preview-store-badge'>
                      <span>💳</span> Pedido mínimo R$ {config.minimumOrder || '10,00'}
                    </span>
                  </div>
                </div>

                <div className='preview-store-address'>
                  <span>📍</span>
                  <span>{config.address || 'Endereço da loja'}</span>
                </div>

               
              </div>

              {/* Botões Flutuantes Fixos */}
              

              {/* Bottom Nav */}
              
            </div>
          </div>
          <div className='phone-home-indicator'></div>
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {toast.show && (
        <div className='toast-notification'>
          <span className='toast-icon'>✅</span>
          <span className='toast-message'>{toast.message}</span>
        </div>
      )}
    </div>
  )
}
