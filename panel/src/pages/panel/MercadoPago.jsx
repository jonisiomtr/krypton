import { useState, useEffect } from 'react'
import api from '../../services/api'

export default function MercadoPago({ companyId }) {

  const [mercadoPagoData, setMercadoPagoData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // PixAutomático
  const [apiKey, setApiKey] = useState('')
  const [apiKeyStatus, setApiKeyStatus] = useState('none') // none, valid, invalid, expired
  const [testPayment, setTestPayment] = useState(null)
  const [testLoading, setTestLoading] = useState(false)
  const [paymentId, setPaymentId] = useState('')
  const [pollingInterval, setPollingInterval] = useState(null)
  const [showQrCode, setShowQrCode] = useState(false) // Controla se mostra QR Code ou status detalhado

  useEffect(() => {
    if (companyId) {
      loadMercadoPagoData()
      loadPixAutomaticoApiKey()
    }

    // Limpar polling ao desmontar
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval)
      }
    }
  }, [companyId, pollingInterval])

  async function loadPixAutomaticoApiKey() {
    try {
      const token = localStorage.getItem('token')

      const response = await api.get(
        `/api/mercadopago/pixaltomatico/apikey/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      if (response.data.hasApiKey) {
        setApiKey(response.data.apiKey)
        console.log('✅ API Key do PixAutomático carregada')
      }
    } catch (err) {
      console.error('Erro ao carregar API Key PixAutomático:', err)
    }
  }

  async function savePixAutomaticoApiKey() {
    try {
      const token = localStorage.getItem('token')

      await api.post(
        '/api/mercadopago/pixaltomatico/save-apikey',
        {
          apiKey,
          tenantId: companyId
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      console.log('✅ API Key do PixAutomático salva')
    } catch (err) {
      console.error('Erro ao salvar API Key PixAutomático:', err)
    }
  }

  async function loadMercadoPagoData() {
    try {
      setIsLoading(true)
      const token = localStorage.getItem('token')

      const response = await api.get(
        `/api/mercadopago/status/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setMercadoPagoData(response.data)
      setError(null)
    } catch (err) {
      console.error('Erro ao carregar dados Mercado Pago:', err)
      setError('Erro ao carregar dados')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleConnectPixAutomatico() {
    try {
      if (!apiKey) {
        setError('Por favor, insira sua API Key do PixAutomático')
        setApiKeyStatus('invalid')
        return
      }

      // Salva a API Key antes de conectar
      await savePixAutomaticoApiKey()

      const token = localStorage.getItem('token')
      
      // Pega o nome da empresa do localStorage ou usa o companyId
      const empresaNome = localStorage.getItem('selectedCompany') || companyId

      console.log('🔗 Conectando ao PixAutomático:', empresaNome)
      console.log('🔑 API Key:', apiKey)

      const response = await api.post(
        '/api/mercadopago/pixaltomatico/conectar',
        {
          apiKey,
          empresaNome
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      console.log('✅ Resposta do servidor:', response.data)

      // Se tiver erro na resposta, mostra na tela
      if (response.data.error) {
        setError('❌ ' + response.data.error)
        setApiKeyStatus('invalid')
        return
      }

      // Se sucesso, abre a URL
      if (response.data.oauthUrl) {
        window.open(response.data.oauthUrl, '_blank')
        alert('✅ API Key válida! URL de conexão aberta em nova aba. Após autorizar, a conexão será estabelecida.')
        setError(null)
        setApiKeyStatus('valid')
      } else {
        setError('Erro ao receber URL de conexão')
        setApiKeyStatus('invalid')
      }
    } catch (err) {
      console.error('❌ Erro ao conectar PixAutomático:', err)
      
      // Mostra o erro exato retornado pelo servidor
      const errorMessage = err.response?.data?.error || err.response?.data?.details || err.message
      
      // Identifica o tipo de erro para visualização
      if (errorMessage.includes('inválida') || errorMessage.includes('invalid') || err.response?.status === 401) {
        setError('❌ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else if (errorMessage.includes('esgotada') || errorMessage.includes('quota') || errorMessage.includes('limit') || err.response?.status === 429) {
        setError('⚠️ ' + errorMessage)
        setApiKeyStatus('expired')
      } else if (err.response?.status === 404) {
        setError('❌ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else if (err.response?.status === 500) {
        setError('❌ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else {
        setError('Erro ao conectar PixAutomático: ' + errorMessage)
        setApiKeyStatus('invalid')
      }
    }
  }

  async function handleTestPayment() {
    try {
      if (!apiKey) {
        setError('Por favor, insira sua API Key do PixAutomático')
        setApiKeyStatus('invalid')
        return
      }

      // Salva a API Key antes de fazer teste
      await savePixAutomaticoApiKey()

      setTestLoading(true)
      const token = localStorage.getItem('token')
      const empresaNome = localStorage.getItem('selectedCompany') || companyId

      const response = await api.post(
        '/api/mercadopago/pixaltomatico/teste',
        {
          apiKey,
          empresaNome,
          valor: 1.00,
          emailPagador: 'teste@pixaltomatico.com',
          descricao: 'Cobrança de teste - PixAutomático'
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      console.log('✅ Resposta do servidor:', response.data)

      // Se tiver erro na resposta, mostra na tela
      if (response.data.error) {
        setError('❌ ' + response.data.error)
        setApiKeyStatus('invalid')
        return
      }

      console.log('✅ Cobrança de teste criada:', response.data.payment)
      console.log('📝 ID do pagamento:', response.data.payment.id)
      
      setTestPayment(response.data.payment)
      setPaymentId(response.data.payment.id)
      setError(null)
      setApiKeyStatus('valid')
      setShowQrCode(true) // Mostrar QR Code

      // Iniciar polling do status com o ID correto
      startStatusPolling(response.data.payment.id)
    } catch (err) {
      console.error('❌ Erro ao criar cobrança de teste:', err)
      
      // Mostra o erro exato retornado pelo servidor
      const errorMessage = err.response?.data?.error || err.response?.data?.details || err.message
      
      // Identifica o tipo de erro para visualização
      if (errorMessage.includes('inválida') || errorMessage.includes('invalid') || err.response?.status === 401) {
        setError('❌ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else if (errorMessage.includes('esgotada') || errorMessage.includes('quota') || errorMessage.includes('limit') || err.response?.status === 429) {
        setError('⚠️ ' + errorMessage)
        setApiKeyStatus('expired')
      } else if (errorMessage.includes('conectada') || errorMessage.includes('connected')) {
        setError('⚠️ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else if (err.response?.status === 500) {
        setError('❌ ' + errorMessage)
        setApiKeyStatus('invalid')
      } else {
        setError('Erro ao criar cobrança de teste: ' + errorMessage)
        setApiKeyStatus('invalid')
      }
    } finally {
      setTestLoading(false)
    }
  }

  function startStatusPolling(id) {
    // Parar polling anterior se existir
    if (pollingInterval) {
      clearInterval(pollingInterval)
    }

    console.log('🚀 Iniciando polling para pagamento ID:', id)

    // Verificar status a cada 3 segundos
    const interval = setInterval(async () => {
      try {
        const token = localStorage.getItem('token')
        const empresaNome = localStorage.getItem('selectedCompany') || companyId

        console.log('🔄 Verificando status do pagamento:', { paymentId: id, companyId: empresaNome })

        const response = await api.get(
          `/api/mercadopago/pixaltomatico/status/${id}?apiKey=${apiKey}&empresaNome=${empresaNome}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        console.log('✅ Status do pagamento (polling):', response.data.payment)

        const status = response.data.payment.status.toUpperCase()

        if (status === 'PAGO' || status === 'APROVADO' || status === 'CONCLUIDO') {
          // Pagamento confirmado - parar polling
          clearInterval(interval)
          setPollingInterval(null)
          
          setTestPayment(response.data.payment)
          setShowQrCode(false) // Esconder QR Code, mostrar status detalhado
          alert('✅ Pagamento confirmado!')
        } else if (status === 'CANCELADO' || status === 'EXPIRADO') {
          // Pagamento cancelado ou expirado
          clearInterval(interval)
          setPollingInterval(null)
          
          setTestPayment(response.data.payment)
          setShowQrCode(false)
          alert('⚠️ Pagamento expirado ou cancelado')
        } else {
          // Status ainda PENDENTE - NÃO atualizar a tela para não mudar do QR Code
          // Só atualizar os dados internos
          console.log('🔄 Pagamento ainda pendente, mantendo QR Code visível')
        }
      } catch (err) {
        console.error('❌ Erro ao verificar status (polling):', err)
      }
    }, 3000) // 3 segundos

    setPollingInterval(interval)
  }

  function handleClearTest() {
    // Parar polling
    if (pollingInterval) {
      clearInterval(pollingInterval)
      setPollingInterval(null)
    }

    setTestPayment(null)
    setPaymentId('')
    setShowQrCode(false)
    setError(null)
  }

  async function handleCheckStatus() {
    try {
      if (!paymentId || !apiKey) {
        setError('Cobrança de teste não encontrada ou API Key não informada')
        return
      }

      setTestLoading(true)
      const token = localStorage.getItem('token')
      const empresaNome = localStorage.getItem('selectedCompany') || companyId

      const response = await api.get(
        `/api/mercadopago/pixaltomatico/status/${paymentId}?apiKey=${apiKey}&empresaNome=${empresaNome}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      console.log('📊 Status do pagamento:', response.data.payment)
      setTestPayment(response.data.payment)
      setError(null)
      setApiKeyStatus('valid')
    } catch (err) {
      console.error('❌ Erro ao verificar status:', err)
      
      const errorMessage = err.response?.data?.error || err.response?.data?.details || err.message
      
      if (errorMessage.includes('inválida') || errorMessage.includes('invalid') || err.response?.status === 401) {
        setError('❌ API Key inválida! Verifique sua chave PixAutomático.')
        setApiKeyStatus('invalid')
      } else if (errorMessage.includes('esgotada') || errorMessage.includes('quota') || errorMessage.includes('limit') || err.response?.status === 429) {
        setError('⚠️ API Key esgotada! Entre em contato com o PixAutomático.')
        setApiKeyStatus('expired')
      } else {
        setError('Erro ao verificar status: ' + errorMessage)
        setApiKeyStatus('invalid')
      }
    } finally {
      setTestLoading(false)
    }
  }

  async function handleConnect() {
    try {
      console.log('🔗 Clicou em conectar Mercado Pago')
      console.log('companyId:', companyId)
      
      const token = localStorage.getItem('token')
      console.log('Token presente:', !!token)

      const response = await api.get(
        `/api/mercadopago/auth/${companyId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      console.log('✅ Auth URL recebida:', response.data.authUrl ? 'Sim' : 'Não')

      // Redireciona para a URL de autorização do Mercado Pago
      if (response.data.authUrl) {
        console.log('🔄 Redirecionando para Mercado Pago...')
        window.location.href = response.data.authUrl
      } else {
        console.error('❌ Auth URL não recebida')
        setError('Erro ao receber URL de autorização')
      }
    } catch (err) {
      console.error('❌ Erro ao conectar Mercado Pago:', err)
      setError('Erro ao conectar com Mercado Pago: ' + (err.response?.data?.error || err.message))
    }
  }

  async function handleDisconnect() {
    if (!confirm('Tem certeza que deseja desconectar sua conta Mercado Pago?')) {
      return
    }

    try {
      setIsLoading(true)
      const token = localStorage.getItem('token')

      await api.post(
        `/mercadopago/disconnect/${companyId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setMercadoPagoData(null)
      alert('Conta Mercado Pago desconectada com sucesso!')
    } catch (err) {
      console.error('Erro ao desconectar Mercado Pago:', err)
      setError('Erro ao desconectar')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className='services-page'>

      <div className='services-header'>
        <div>
          <h2>💳 Mercado Pago</h2>
          <p>Pagamentos PIX automáticos com confirmação instantânea</p>
        </div>
      </div>

      <div className='services-grid'>

        {isLoading ? (
          <div className='service-card'>
            <p>Carregando...</p>
          </div>
        ) : error ? (
          <div className='service-card' style={{
            background: error.includes('inválida') 
              ? 'linear-gradient(145deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.1))'
              : error.includes('esgotada')
                ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1))'
                : 'linear-gradient(145deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.1))',
            border: error.includes('inválida')
              ? '1px solid rgba(239, 68, 68, 0.3)'
              : error.includes('esgotada')
                ? '1px solid rgba(245, 158, 11, 0.3)'
                : '1px solid rgba(239, 68, 68, 0.3)'
          }}>
            <p style={{ 
              color: error.includes('inválida')
                ? '#f87171'
                : error.includes('esgotada')
                  ? '#fbbf24'
                  : '#f87171',
              fontSize: '14px',
              lineHeight: '1.5'
            }}>
              {error}
            </p>
          </div>
        ) : mercadoPagoData?.connected ? (
          // CONECTADO
          <div className='service-card' style={{
            background: 'linear-gradient(145deg, rgba(34,197,94,0.1), rgba(16,185,129,0.1))',
            border: '1px solid rgba(34,197,94,0.3)'
          }}>
            <div className='service-top'>
              <div className='service-icon' style={{ fontSize: '48px' }}>
                ✅
              </div>
            </div>

            <h3>Conta Conectada</h3>

            <p>
              <strong>User ID:</strong> {mercadoPagoData.userId}
            </p>

            <p>
              <strong>Conectado em:</strong> {new Date(mercadoPagoData.connectedAt).toLocaleString('pt-BR')}
            </p>

            <p>
              <strong>Token expira em:</strong> {new Date(mercadoPagoData.expiresAt).toLocaleString('pt-BR')}
            </p>

            <button
              onClick={handleDisconnect}
              style={{
                marginTop: '16px',
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #ef4444, #f97316)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                fontSize: '14px',
                fontWeight: '700',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              Desconectar Conta
            </button>
          </div>
        ) : (
          // NÃO CONECTADO - INTEGRAÇÃO PIXAUTOMÁTICO
          <div className='service-card'>
            <div className='service-top'>
              <div className='service-icon'>
                💳
              </div>
            </div>

            <h3>Conectar Mercado Pago via PixAutomático</h3>

            <p>
              Conecte sua conta Mercado Pago através do PixAutomático para aceitar pagamentos PIX automáticos com confirmação instantânea.
            </p>

            <ul style={{ textAlign: 'left', marginTop: '16px', paddingLeft: '20px', color: '#94a3b8' }}>
              <li>Pagamentos PIX automáticos</li>
              <li>Confirmação instantânea via webhook</li>
              <li>QR Code gerado automaticamente</li>
              <li>Integração com WhatsApp</li>
            </ul>

            <div style={{ marginTop: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#94a3b8', fontSize: '14px' }}>
                API Key do PixAutomático:
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value)
                    setApiKeyStatus('none')
                    setError(null)
                    setTestPayment(null)
                    setPaymentId('')
                  }}
                  placeholder="Digite sua API Key"
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: 'rgba(30, 41, 59, 0.8)',
                    border: apiKeyStatus === 'valid' 
                      ? '1px solid rgba(34, 197, 94, 0.5)'
                      : apiKeyStatus === 'invalid' || apiKeyStatus === 'expired'
                        ? '1px solid rgba(239, 68, 68, 0.5)'
                        : '1px solid rgba(148, 163, 184, 0.3)',
                    borderRadius: '8px',
                    color: '#f1f5f9',
                    fontSize: '14px',
                    marginBottom: '16px',
                    pointerEvents: 'auto',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    zIndex: 100,
                    position: 'relative'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(99, 102, 241, 0.5)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = apiKeyStatus === 'valid' 
                      ? 'rgba(34, 197, 94, 0.5)'
                      : apiKeyStatus === 'invalid' || apiKeyStatus === 'expired'
                        ? 'rgba(239, 68, 68, 0.5)'
                        : 'rgba(148, 163, 184, 0.3)'
                  }}
                />
                {apiKeyStatus === 'valid' && (
                  <span style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#4ade80',
                    fontSize: '18px'
                  }}>
                    ✓
                  </span>
                )}
                {apiKeyStatus === 'invalid' && (
                  <span style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#f87171',
                    fontSize: '18px'
                  }}>
                    ✗
                  </span>
                )}
                {apiKeyStatus === 'expired' && (
                  <span style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#fbbf24',
                    fontSize: '18px'
                  }}>
                    ⚠
                  </span>
                )}
              </div>
              {apiKeyStatus === 'valid' && (
                <p style={{ color: '#4ade80', fontSize: '12px', marginTop: '-12px', marginBottom: '16px' }}>
                  ✓ API Key válida e pronta para uso
                </p>
              )}
              {apiKeyStatus === 'invalid' && (
                <p style={{ color: '#f87171', fontSize: '12px', marginTop: '-12px', marginBottom: '16px' }}>
                  ✗ API Key inválida
                </p>
              )}
              {apiKeyStatus === 'expired' && (
                <p style={{ color: '#fbbf24', fontSize: '12px', marginTop: '-12px', marginBottom: '16px' }}>
                  ⚠ API Key esgotada
                </p>
              )}
            </div>

            <button
              onClick={handleConnectPixAutomatico}
              style={{
                marginTop: '8px',
                padding: '14px 28px',
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                width: '100%',
                pointerEvents: 'auto',
                position: 'relative',
                zIndex: 10,
                outline: 'none',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'linear-gradient(135deg, #2563eb, #7c3aed)'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
              }}
            >
              Conectar minha conta Mercado Pago
            </button>

            {/* SEÇÃO DE TESTE */}
            <div style={{ 
              marginTop: '32px', 
              padding: '20px',
              background: 'rgba(30, 41, 59, 0.5)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '12px',
              pointerEvents: 'auto',
              position: 'relative',
              zIndex: 5
            }}>
              <h4 style={{ 
                color: '#f1f5f9', 
                fontSize: '16px', 
                marginBottom: '12px',
                fontWeight: '600'
              }}>
                🧪 Teste de Integração
              </h4>
              
              <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '16px' }}>
                Gere uma cobrança de teste para verificar se a integração está funcionando corretamente.
              </p>

              {!testPayment ? (
                <button
                  onClick={handleTestPayment}
                  disabled={testLoading}
                  style={{
                    padding: '12px 24px',
                    background: testLoading ? 'rgba(148, 163, 184, 0.3)' : 'linear-gradient(135deg, #10b981, #059669)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: testLoading ? 'not-allowed' : 'pointer',
                    width: '100%',
                    pointerEvents: 'auto',
                    zIndex: 10,
                    position: 'relative',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (!testLoading) {
                      e.target.style.background = 'linear-gradient(135deg, #059669, #047857)'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!testLoading) {
                      e.target.style.background = 'linear-gradient(135deg, #10b981, #059669)'
                    }
                  }}
                >
                  {testLoading ? 'Gerando...' : 'Gerar Cobrança de Teste (R$ 1,00)'}
                </button>
              ) : (
                <div>
                  {showQrCode ? (
                    // Mostrar QR Code enquanto aguarda pagamento
                    <div style={{ 
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      borderRadius: '8px',
                      padding: '20px',
                      marginBottom: '16px',
                      textAlign: 'center'
                    }}>
                      <p style={{ color: '#4ade80', fontSize: '14px', marginBottom: '16px', fontWeight: '600' }}>
                        🔍 Aguardando pagamento...
                      </p>
                      <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '16px' }}>
                        Escaneie o QR Code abaixo para pagar R$ 1,00
                      </p>
                      {testPayment.qrCodeBase64 && (
                        <img 
                          src={`data:image/png;base64,${testPayment.qrCodeBase64}`}
                          alt="QR Code"
                          style={{
                            width: '250px',
                            height: '250px',
                            border: '3px solid rgba(16, 185, 129, 0.3)',
                            borderRadius: '12px',
                            background: 'white',
                            marginBottom: '16px'
                          }}
                        />
                      )}
                      {testPayment.qrCodeString && (
                        <div style={{ marginTop: '12px' }}>
                          <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '8px' }}>
                            <strong>QR Code String:</strong>
                          </p>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <textarea
                              readOnly
                              value={testPayment.qrCodeString}
                              style={{
                                flex: 1,
                                height: '60px',
                                background: 'rgba(15, 23, 42, 0.8)',
                                border: '1px solid rgba(148, 163, 184, 0.2)',
                                borderRadius: '6px',
                                color: '#94a3b8',
                                fontSize: '11px',
                                padding: '8px',
                                resize: 'none'
                              }}
                            />
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(testPayment.qrCodeString)
                                alert('✅ QR Code copiado!')
                              }}
                              style={{
                                padding: '8px 16px',
                                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                border: 'none',
                                borderRadius: '6px',
                                color: 'white',
                                fontSize: '12px',
                                fontWeight: '500',
                                cursor: 'pointer'
                              }}
                            >
                              Copiar
                            </button>
                          </div>
                        </div>
                      )}
                      <p style={{ color: '#64748b', fontSize: '11px', marginTop: '12px' }}>
                        ⏱️ Verificando pagamento automaticamente...
                      </p>
                    </div>
                  ) : (
                    // Mostrar status detalhado após pagamento ser identificado
                    <div style={{ 
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      borderRadius: '8px',
                      padding: '16px',
                      marginBottom: '16px'
                    }}>
                      <p style={{ color: '#4ade80', fontSize: '13px', marginBottom: '8px' }}>
                        ✅ Cobrança de teste criada!
                      </p>
                      <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>
                        <strong>ID:</strong> {testPayment.id}
                      </p>
                      <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>
                        <strong>Valor:</strong> R$ {testPayment.valor}
                      </p>
                      <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>
                        <strong>Status:</strong> {testPayment.status}
                      </p>
                      {testPayment.qrCodeBase64 && (
                        <div style={{ marginTop: '16px', textAlign: 'center' }}>
                          <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '8px' }}>
                            <strong>QR Code:</strong>
                          </p>
                          <img 
                            src={`data:image/png;base64,${testPayment.qrCodeBase64}`}
                            alt="QR Code"
                            style={{
                              width: '200px',
                              height: '200px',
                              border: '2px solid rgba(16, 185, 129, 0.3)',
                              borderRadius: '8px',
                              background: 'white'
                            }}
                          />
                        </div>
                      )}
                      {testPayment.qrCodeString && (
                        <div style={{ marginTop: '12px' }}>
                          <p style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '8px' }}>
                            <strong>QR Code String:</strong>
                          </p>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <textarea
                              readOnly
                              value={testPayment.qrCodeString}
                              style={{
                                flex: 1,
                                height: '60px',
                                background: 'rgba(15, 23, 42, 0.8)',
                                border: '1px solid rgba(148, 163, 184, 0.2)',
                                borderRadius: '6px',
                                color: '#94a3b8',
                                fontSize: '11px',
                                padding: '8px',
                                resize: 'none'
                              }}
                            />
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(testPayment.qrCodeString)
                                alert('✅ QR Code copiado!')
                              }}
                              style={{
                                padding: '8px 16px',
                                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                border: 'none',
                                borderRadius: '6px',
                                color: 'white',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              Copiar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Botões sempre visíveis */}

                  <button
                    onClick={handleCheckStatus}
                    disabled={testLoading}
                    style={{
                      padding: '12px 24px',
                      background: testLoading ? 'rgba(148, 163, 184, 0.3)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: testLoading ? 'not-allowed' : 'pointer',
                      width: '100%',
                      marginBottom: '8px',
                      pointerEvents: 'auto',
                      zIndex: 10,
                      position: 'relative',
                      outline: 'none',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (!testLoading) {
                        e.target.style.background = 'linear-gradient(135deg, #d97706, #b45309)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!testLoading) {
                        e.target.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)'
                      }
                    }}
                  >
                    {testLoading ? 'Verificando...' : 'Verificar Status Atual'}
                  </button>

                  <button
                    onClick={handleClearTest}
                    style={{
                      padding: '10px 20px',
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '8px',
                      color: '#f87171',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      width: '100%',
                      pointerEvents: 'auto',
                      zIndex: 10,
                      position: 'relative',
                      outline: 'none',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'rgba(239, 68, 68, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'rgba(239, 68, 68, 0.2)'
                    }}
                  >
                    Limpar Teste
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  )
}
