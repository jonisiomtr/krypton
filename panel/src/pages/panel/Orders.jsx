import { useEffect, useState, useRef } from 'react'
import api from '../../services/api'
import '../../styles/company-orders.css'

export default function Orders({ companyId, onNotification }) {
  console.log('🔥 ORDERS NOVO CARREGOU 1')

  const [orders, setOrders] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const previousCount = useRef(0)
  const audio = useRef(new Audio('/sounds/notification.mp3'))

  useEffect(() => {
    if (companyId) {
      loadOrders()
    }
  }, [companyId])

  async function loadOrders() {
    try {
      const token = localStorage.getItem('token')

      const response = await api.get(`/pedidos/listar/orders/${companyId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = response.data.orders || []
      const newOrders = Array.isArray(data) ? data : []

      // som de novo pedido
      if (
        previousCount.current > 0 &&
        newOrders.length > previousCount.current
      ) {
        audio.current.play().catch(err => {
          console.log('Som bloqueado:', err)
        })

        // Notificação de novo pedido
        if (onNotification) {
          const newOrder = newOrders[newOrders.length - 1]
          onNotification(
            'order',
            'Novo Pedido',
            `Pedido #${newOrder.id} de ${newOrder.customerName || 'Cliente'} - R$ ${(newOrder.total || 0).toFixed(2)}`
          )
        }
      }

      previousCount.current = newOrders.length
      setOrders(newOrders)
    } catch (err) {
      console.log(err)
      setOrders([])
    }
  }

  async function updateOrderStatus(orderId, status) {
    try {
      const token = localStorage.getItem('token')

      await api.put(
        `/pedidos/companies/orders/${companyId}/${orderId}`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      await loadOrders()
    } catch (err) {
      console.log(err)
    }
  }

  async function deleteOrder(orderId) {
    if (!window.confirm('Tem certeza que deseja remover este pedido? Esta ação não pode ser desfeita.')) {
      return
    }

    try {
      const token = localStorage.getItem('token')

      await api.delete(`/pedidos/companies/orders/${companyId}/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      await loadOrders()
    } catch (err) {
      console.log(err)
      alert('Erro ao remover pedido. Tente novamente.')
    }
  }

  function simulateOrder() {
    const sampleNames = ['Lucas Mendes', 'Ana Paula', 'Rafael Souza', 'Carla Dias']
    const sampleProducts = [
      { id: 'sim-1', name: 'Combo Especial da Casa', quantity: 1, unitPrice: 89.0 },
      { id: 'sim-2', name: 'Bebida Gelada 1L', quantity: 2, unitPrice: 15.0 }
    ]
    const randomName = sampleNames[Math.floor(Math.random() * sampleNames.length)]
    const simulatedId = `SIM-${Math.floor(1000 + Math.random() * 9000)}`

    const mockOrder = {
      id: simulatedId,
      customerName: randomName,
      customerPhone: '(91) 99999-0000',
      status: 'pending',
      orderType: 'delivery',
      paymentMethod: 'pix',
      address: 'Rua Principal, 120 - Centro',
      items: sampleProducts,
      total: 119.0,
      isTest: true,
      createdAt: new Date().toISOString()
    }

    setOrders(prev => [mockOrder, ...prev])

    if (onNotification) {
      onNotification(
        'order',
        'Pedido Simulado',
        `Pedido #${simulatedId} de ${randomName} - R$ 119.00`
      )
    }
  }

  function getCart(order) {
    // Para pedidos do site, usar 'items'
    if (order?.items) {
      return Array.isArray(order.items) ? order.items : []
    }

    // Para pedidos do bot, usar 'cart'
    if (!order?.cart) return []

    if (Array.isArray(order.cart)) return order.cart

    if (typeof order.cart === 'string') {
      try {
        return JSON.parse(order.cart)
      } catch {
        return []
      }
    }

    if (typeof order.cart === 'object') {
      return Object.values(order.cart)
    }

    return []
  }

  function getOrderTotal(order, cart) {
    if (typeof order?.total === 'number') return order.total

    let total = 0
    cart.forEach(p => {
      const unitPrice = p?.unitPrice || p?.price || 0
      const quantity = p?.quantity || 1
      total += unitPrice * quantity
    })
    return total
  }

  function getAddress(address) {
    if (!address) return 'Sem endereço'

    if (typeof address === 'string') return address

    if (address.type === 'text') {
      return address.value || 'Sem endereço'
    }

    if (address.type === 'location') {
      return `Lat: ${address.latitude} | Long: ${address.longitude}`
    }

    return 'Sem endereço'
  }

  const pendingCount = orders.filter(o => o?.status === 'pending').length
  const acceptedCount = orders.filter(o => o?.status === 'accepted').length
  const onTheWayCount = orders.filter(o => o?.status === 'on_the_way').length
  const inProgressCount = acceptedCount + onTheWayCount
  const completedCount = orders.filter(o => o?.status === 'completed').length

  const dayVolume = orders
    .filter(o => o?.status !== 'cancelled')
    .reduce((sum, order) => {
      const cart = getCart(order)
      return sum + getOrderTotal(order, cart)
    }, 0)

  const filteredOrders = orders.filter(order => {
    const matchesStatus =
      statusFilter === 'all' ? true : order?.status === statusFilter

    const query = searchTerm.trim().toLowerCase()
    if (!query) return matchesStatus

    const customer = String(
      order?.customerName || order?.customer?.name || order?.number || ''
    ).toLowerCase()
    const idStr = String(order?.id || '').toLowerCase()
    const phoneStr = String(order?.customerPhone || '').toLowerCase()

    return (
      matchesStatus &&
      (customer.includes(query) || idStr.includes(query) || phoneStr.includes(query))
    )
  })

  return (
    <div className='orders-page'>

      {/* HEADER */}
      <div className='orders-header'>
        <div>
          <button class="dia-btn-blue-calc"><svg class="dia-btn-blue-calc__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg><span>Gerencie pedidos do site e WhatsApp em tempo real · @{companyId}</span></button>
        </div>
        <div className='orders-header-actions'>
          <div className='orders-search-box'>
            <span>🔍</span>
            <input
              type='text'
              placeholder='Buscar cliente ou #ID...'
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <button
            type='button'
            className='simulate-order-btn'
            onClick={simulateOrder}
          >
            + Simular Pedido
          </button>
        </div>
      </div>

      {/* RESUMO */}
      <div className='orders-summary-grid'>
        <div className='orders-summary-card'>
          <span>Pendentes</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className='orders-summary-card'>
          <span>Em Andamento</span>
          <strong>{inProgressCount}</strong>
        </div>

        <div className='orders-summary-card'>
          <span>Finalizados</span>
          <strong>{completedCount}</strong>
        </div>

        <div className='orders-summary-card highlight'>
          <span>Volume do Dia</span>
          <strong>R$ {dayVolume.toFixed(2)}</strong>
        </div>
      </div>

      {/* FILTROS */}
      <div className='orders-filter-tabs'>
        <button
          type='button'
          className={`orders-tab ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          Todos <span>{orders.length}</span>
        </button>

        <button
          type='button'
          className={`orders-tab ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          Pendentes <span>{pendingCount}</span>
        </button>

        <button
          type='button'
          className={`orders-tab ${statusFilter === 'accepted' ? 'active' : ''}`}
          onClick={() => setStatusFilter('accepted')}
        >
          Aceitos <span>{acceptedCount}</span>
        </button>

        <button
          type='button'
          className={`orders-tab ${statusFilter === 'on_the_way' ? 'active' : ''}`}
          onClick={() => setStatusFilter('on_the_way')}
        >
          A caminho <span>{onTheWayCount}</span>
        </button>

        <button
          type='button'
          className={`orders-tab ${statusFilter === 'completed' ? 'active' : ''}`}
          onClick={() => setStatusFilter('completed')}
        >
          Finalizados <span>{completedCount}</span>
        </button>
      </div>

      {/* EMPTY STATE */}
      {filteredOrders.length === 0 && (
        <div className='orders-empty'>
          <div className='orders-empty-icon'>📦</div>
          <h2>Nenhum pedido encontrado</h2>
          <p>Os pedidos feitos no site e WhatsApp aparecerão aqui.</p>
        </div>
      )}

      {/* GRID */}
      <div className='orders-grid'>
        {filteredOrders.map(order => {
          const cart = getCart(order)
          const total = getOrderTotal(order, cart)

          return (
            <div
              key={`${order.id}-${order.createdAt}`}
              className={`order-card ${order?.status || ''}`}
            >
              {/* TOP */}
              <div className='order-top'>
                <div className='order-user'>
                  <div className='order-avatar'>
                    {(order?.customerName || order?.customer?.name || order?.number || 'N/A')
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div>
                    <h3>Cliente</h3>
                    <span>
                      {order?.customerName || order?.customer?.name || order?.number || 'N/A'}
                    </span>
                    {order?.isTest && (
                      <span style={{ fontSize: '12px', color: '#f59e0b', display: 'block', fontWeight: 'bold' }}>
                        🧪 Pedido de Teste
                      </span>
                    )}
                    {order?.customerPhone && (
                      <span style={{ fontSize: '12px', color: '#94a3b8', display: 'block' }}>
                        📞 {order.customerPhone}
                      </span>
                    )}
                    {order?.customerCpf && (
                      <span style={{ fontSize: '12px', color: '#94a3b8', display: 'block' }}>
                        🆔 CPF: {order.customerCpf}
                      </span>
                    )}
                  </div>
                </div>

                <div className={`order-status ${order?.status || ''}`}>
                  {order?.status === 'pending' && '⏳ PENDENTE'}
                  {order?.status === 'accepted' && '✅ ACEITO'}
                  {order?.status === 'on_the_way' && '🚚 A CAMINHO'}
                  {order?.status === 'completed' && '✅ FINALIZADO'}
                  {order?.status === 'cancelled' && '❌ CANCELADO'}
                </div>
              </div>

              {/* PRODUCTS */}
              <div className='order-products'>
                {cart.map((product, i) => {
                  const unitPrice = product?.unitPrice || product?.price || 0
                  const quantity = product?.quantity || 1
                  const totalPrice = unitPrice * quantity
                  return (
                    <div
                      key={`${order.id}-${product.id}-${i}`}
                      className='order-product'
                    >
                      <span>🛒 {product?.name || 'Produto'} x{quantity}</span>
                      <strong>R$ {Number(totalPrice).toFixed(2)}</strong>
                    </div>
                  )
                })}
              </div>

              {/* FOOTER */}
              <div className='order-footer'>
                <div className='order-address'>
                  📍 {getAddress(order?.address)}
                  {order?.orderType === 'pickup' && (
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>
                      📦 Retirada na loja
                    </span>
                  )}
                </div>

                <div className='order-payment'>
                  💳{' '}
                  {order?.paymentMethod === 'pix'
                    ? 'Pix'
                    : order?.paymentMethod === 'card'
                    ? 'Cartão'
                    : order?.paymentMethod === 'cash'
                    ? 'Dinheiro'
                    : 'N/A'}
                  {order?.needsChange && order?.changeAmount > 0 && (
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'block' }}>
                      💰 Troco para: R$ {order.changeAmount}
                    </span>
                  )}
                </div>

                {order?.observation && (
                  <div className='order-observation' style={{ fontSize: '12px', color: '#64748b', marginTop: '8px' }}>
                    📝 {order.observation}
                  </div>
                )}
              </div>

              {/* TOTAL */}
              <div className='order-total'>
                Total: <strong>R$ {Number(total).toFixed(2)}</strong>
              </div>

              {/* ACTIONS */}
              <div className='order-actions'>
                {order?.status === 'pending' && (
                  <button
                    className='accept-order'
                    onClick={() => updateOrderStatus(order.id, 'accepted')}
                  >
                    ✅ Aceitar
                  </button>
                )}

                {order?.status === 'accepted' && order?.orderType === 'delivery' && (
                  <button
                    className='finish-order'
                    onClick={() => updateOrderStatus(order.id, 'on_the_way')}
                  >
                    🚚 A caminho
                  </button>
                )}

                {order?.status === 'accepted' && order?.orderType === 'pickup' && (
                  <button
                    className='finish-order'
                    onClick={() => updateOrderStatus(order.id, 'completed')}
                  >
                    ✅ Finalizar
                  </button>
                )}

                {order?.status === 'on_the_way' && (
                  <button
                    className='finish-order'
                    onClick={() => updateOrderStatus(order.id, 'completed')}
                  >
                    ✅ Finalizar
                  </button>
                )}

                {order?.status === 'completed' && (
                  <>
                    <button className='finished-order' disabled>
                      ✅ Pedido Finalizado
                    </button>
                    <button
                      className='delete-order'
                      onClick={() => deleteOrder(order.id)}
                      title='Remover pedido'
                    >
                      🗑️ Remover
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

    </div>
  )
}