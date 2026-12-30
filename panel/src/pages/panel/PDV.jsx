import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import jsPDF from 'jspdf'
import './PDV.css'

export default function PDV({ companyId }) {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [currentProduct, setCurrentProduct] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('')
  const [amountReceived, setAmountReceived] = useState('')
  const [cashierStatus, setCashierStatus] = useState('CAIXA LIVRE')
  const [receiptData, setReceiptData] = useState(null)
  const [selectedCartItemIndex, setSelectedCartItemIndex] = useState(null)
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)
  const [pixPaymentId, setPixPaymentId] = useState(null)
  const [pixPollingInterval, setPixPollingInterval] = useState(null)
  const [pixPaymentData, setPixPaymentData] = useState(null)
  const [pixStatus, setPixStatus] = useState('')

  const searchInputRef = useRef(null)
  const searchDropdownRef = useRef(null)
  const barcodeBuffer = useRef('')
  const barcodeTimeout = useRef(null)

  // Carregar produtos ao montar
  useEffect(() => {
    loadProducts()
    searchInputRef.current?.focus()
  }, [companyId])

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        searchDropdownRef.current &&
        !searchDropdownRef.current.contains(e.target) &&
        !searchInputRef.current?.contains(e.target)
      ) {
        setShowSearchDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Limpar polling Pix ao desmontar
  useEffect(() => {
    return () => {
      if (pixPollingInterval) {
        clearInterval(pixPollingInterval)
      }
    }
  }, [pixPollingInterval])

  // =========================
  // CARREGAR PRODUTOS
  // =========================
  async function loadProducts() {
    try {
      // Usar token do PDV se disponível, senão usar token normal
      const pdvToken = localStorage.getItem('pdvToken')
      const token = pdvToken || localStorage.getItem('token')

      const response = await api.get(`/api/pdv/${companyId}/products`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      setProducts(response.data)
    } catch (err) {
      console.error('Erro ao carregar produtos:', err)
    }
  }

  // =========================
  // CARREGAR DADOS DA EMPRESA
  // =========================
  async function loadCompanyData() {
    try {
      const pdvToken = localStorage.getItem('pdvToken')
      const token = pdvToken || localStorage.getItem('token')

      const response = await api.get(`/company/${companyId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      console.log('Dados da empresa carregados para cupom:', response.data)
      return response.data
    } catch (err) {
      console.error('Erro ao carregar dados da empresa:', err)
      return {}
    }
  }

  // =========================
  // CAPTURA DE CÓDIGO DE BARRAS
  // =========================
  useEffect(() => {
    function handleKeyDown(e) {
      // Ignorar se estiver no modal de pagamento
      if (showPaymentModal) return

      // Ignorar se estiver digitando no input de busca
      if (document.activeElement === searchInputRef.current) return

      // Capturar teclas numéricas (leitor de código de barras)
      if (e.key >= '0' && e.key <= '9') {
        barcodeBuffer.current += e.key

        // Limpar buffer após 100ms sem input (fim da leitura do código)
        if (barcodeTimeout.current) {
          clearTimeout(barcodeTimeout.current)
        }

        barcodeTimeout.current = setTimeout(() => {
          if (barcodeBuffer.current.length >= 3) {
            searchProductByCode(barcodeBuffer.current)
          }
          barcodeBuffer.current = ''
        }, 100)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (barcodeTimeout.current) {
        clearTimeout(barcodeTimeout.current)
      }
    }
  }, [products, showPaymentModal])

  // =========================
  // ATALHOS DE TECLADO
  // =========================
  useEffect(() => {
    function handleKeyPress(e) {
      if (showPaymentModal) {
        if (e.key === 'Escape') {
          setShowPaymentModal(false)
          setPaymentMethod('')
          setAmountReceived('')
        }
        return
      }

      switch (e.key) {
        case 'F1':
          e.preventDefault()
          searchInputRef.current?.focus()
          break
        case 'F2':
          e.preventDefault()
          if (currentProduct) {
            setQuantity(prev => prev + 1)
          }
          break
        case 'F4':
          e.preventDefault()
          if (cart.length > 0) {
            setShowPaymentModal(true)
          }
          break
        case 'F6':
          e.preventDefault()
          if (cart.length > 0) {
            removeLastItem()
          }
          break
        case 'Delete':
          e.preventDefault()
          if (selectedCartItemIndex !== null) {
            removeSelectedItem()
          }
          break
        case 'F11':
          e.preventDefault()
          toggleFullscreen()
          break
        case 'Escape':
          e.preventDefault()
          clearCart()
          setSelectedCartItemIndex(null)
          break
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [cart, currentProduct, showPaymentModal, selectedCartItemIndex])

  // =========================
  // BUSCAR PRODUTO POR CÓDIGO
  // =========================
  function searchProductByCode(code) {
    const product = products.find(p => {
      const productCode = String(p.code).trim()
      const searchTerm = String(code).trim()
      return productCode === searchTerm
    })
    if (product) {
      addToCart(product, quantity)
      setCurrentProduct(product)
      setSearchTerm('')
      setQuantity(1)
    }
  }

  // =========================
  // BUSCAR POR TEXTO OU CÓDIGO
  // =========================
  function handleSearch(e) {
    const term = e.target.value
    setSearchTerm(term)

    if (!term || term.trim() === '') {
      setCurrentProduct(null)
      setShowSearchDropdown(false)
      return
    }

    // Mostrar dropdown ao digitar
    setShowSearchDropdown(true)

    const isNumeric = /^\d+$/.test(term)

    if (isNumeric) {
      const foundByCode = products.find(p => {
        const productCode = String(p.code).trim()
        const searchTerm = String(term).trim()
        return productCode === searchTerm
      })

      if (foundByCode) {
        setCurrentProduct(foundByCode)
      } else {
        setCurrentProduct(null)
      }
    } else {
      const foundByName = products.find(p =>
        p.name.toLowerCase().includes(term.toLowerCase())
      )

      if (foundByName) {
        setCurrentProduct(foundByName)
      } else {
        setCurrentProduct(null)
      }
    }
  }

  // =========================
  // FILTRAR PRODUTOS PARA AUTOCOMPLETE
  // =========================
  function getFilteredProducts() {
    const term = String(searchTerm || '').trim().toLowerCase()
    if (!term) return []

    return products.filter(p =>
      p.name.toLowerCase().includes(term) ||
      String(p.code).toLowerCase().includes(term)
    )
  }

  // =========================
  // SELECIONAR PRODUTO DO DROPDOWN
  // =========================
  function selectProductFromDropdown(product) {
    setCurrentProduct(product)
    setSearchTerm(`${product.code} - ${product.name}`)
    setShowSearchDropdown(false)
    searchInputRef.current?.focus()
  }

  // =========================
  // ADICIONAR AO CARRINHO
  // =========================
  function addToCart(product, qty) {
    if (product.stock < qty) {
      alert(`Estoque insuficiente! Disponível: ${product.stock}`)
      playBeep()
      return
    }

    setCashierStatus('CAIXA OCUPADO')

    const existingItem = cart.find(item => item.productId === product.id)

    if (existingItem) {
      setCart(cart.map(item =>
        item.productId === product.id
          ? {
              ...item,
              quantity: item.quantity + qty,
              totalPrice: item.unitPrice * (item.quantity + qty)
            }
          : item
      ))
    } else {
      setCart([...cart, {
        productId: product.id,
        code: product.code,
        name: product.name,
        unitPrice: product.price,
        quantity: qty,
        totalPrice: product.price * qty,
        image: product.image
      }])
    }

    setCurrentProduct(product)
    setQuantity(1)
    setSearchTerm('')
  }

  // =========================
  // REMOVER ÚLTIMO ITEM
  // =========================
  function removeLastItem() {
    if (cart.length > 0) {
      const newCart = [...cart]
      newCart.pop()
      setCart(newCart)

      if (newCart.length === 0) {
        setCashierStatus('CAIXA LIVRE')
        setCurrentProduct(null)
      }
    }
  }

  // =========================
  // REMOVER ITEM SELECIONADO
  // =========================
  function removeSelectedItem() {
    if (selectedCartItemIndex !== null && selectedCartItemIndex >= 0 && selectedCartItemIndex < cart.length) {
      const newCart = [...cart]
      newCart.splice(selectedCartItemIndex, 1)
      setCart(newCart)
      setSelectedCartItemIndex(null)

      if (newCart.length === 0) {
        setCashierStatus('CAIXA LIVRE')
        setCurrentProduct(null)
      }
    }
  }

  // =========================
  // LIMPAR CARRINHO
  // =========================
  function clearCart() {
    setCart([])
    setCurrentProduct(null)
    setSearchTerm('')
    setQuantity(1)
    setCashierStatus('CAIXA LIVRE')
  }

  // =========================
  // CALCULAR SUBTOTAL
  // =========================
  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0)

  // =========================
  // CALCULAR TROCO
  // =========================
  const change = paymentMethod === 'dinheiro' && amountReceived
    ? amountReceived - subtotal
    : 0

  // =========================
  // HELPERS DE FORMATAÇÃO DO CUPOM
  // =========================
  function formatBRL(value) {
    const num = Number(value || 0)
    return `R$ ${num.toFixed(2).replace('.', ',')}`
  }

  function formatCNPJDisplay(cnpj) {
    const digits = String(cnpj || '').replace(/\D/g, '')
    if (digits.length === 14) {
      return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
    }
    return '34.888.545/0001-06'
  }

  function getReceiptViewModel(receipt, orderId) {
    const company = receipt?.companyData || {}
    const digitsCNPJ = String(company.cnpj || '').replace(/\D/g, '')
    const isFiscal = digitsCNPJ.length === 14

    const companyName = (
      company.name ||
      receipt?.companyName ||
      'ULTRALAR COMÉRCIO DE MÓVEIS LTDA'
    ).toUpperCase()

    const companyAddress =
      company.address || 'Barão do Rio Branco, 1505 - Centro\nAbaetetuba/PA'
    const companyPhone =
      company.phone && company.phone !== 'undefined'
        ? company.phone
        : '(91) 91375-11770'

    const rawOrderId = receipt?.orderId || orderId || '00001587'
    const formattedOrderId = String(rawOrderId).replace(/\D/g, '').padStart(8, '0') || '00001587'

    const items = Array.isArray(receipt?.items) ? receipt.items : []
    const calcSubtotal = items.reduce((acc, it) => acc + Number(it.totalPrice || 0), 0)
    const total = Number(receipt?.total ?? calcSubtotal)
    const discount = Math.max(0, Number(receipt?.discount ?? Math.max(0, calcSubtotal - total)))
    const subTotalDisplay = Number(receipt?.subtotal ?? (total + discount))

    const methodRaw = String(receipt?.paymentMethod || 'pix').toLowerCase()
    const methodLabelMap = {
      pix: 'PIX',
      dinheiro: 'DINHEIRO',
      credito: 'CRÉDITO',
      debito: 'DÉBITO'
    }
    const paymentMethodLabel = methodLabelMap[methodRaw] || methodRaw.toUpperCase()

    return {
      isFiscal,
      companyName,
      cnpjFormatted: formatCNPJDisplay(company.cnpj),
      companyAddress,
      companyPhone,
      orderIdFormatted: formattedOrderId,
      dateText: receipt?.date || new Date().toLocaleString('pt-BR'),
      operator: receipt?.operator || 'Lucas',
      customer: receipt?.customer || 'Consumidor Final',
      items,
      subtotal: subTotalDisplay,
      discount,
      total,
      methodRaw,
      paymentMethodLabel,
      amountReceived: Number(receipt?.amountReceived || 0),
      change: Number(receipt?.change || 0),
      footerMessage:
        company.description || 'Obrigado pela preferência!\nVolte Sempre!',
      evalUrl:
        receipt?.evaluationUrl ||
        `${window.location.origin}/avaliar/${companyId || 'empresa'}/${formattedOrderId}`
    }
  }

  // =========================
  // FINALIZAR VENDA
  // =========================
  async function finalizeSale() {
    try {
      const pdvToken = localStorage.getItem('pdvToken')
      const token = pdvToken || localStorage.getItem('token')

      const pdvUser = pdvToken ? JSON.parse(localStorage.getItem('pdvUser')) : null
      const operator = pdvUser ? pdvUser.name : 'Operador'

      const companyData = await loadCompanyData()

      const response = await api.post(`/api/pdv/${companyId}/checkout`, {
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        })),
        paymentMethod: paymentMethod,
        amountReceived: paymentMethod === 'dinheiro' ? Number(amountReceived) : 0,
        operator: operator
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        const receiptWithCompany = {
          ...response.data.receipt,
          companyData
        }

        setReceiptData(receiptWithCompany)
        setShowPaymentModal(false)
        setPaymentMethod('')
        setAmountReceived('')

        setTimeout(() => {
          generateAndDownloadPDF(receiptWithCompany, response.data.order.id)
        }, 500)

        setTimeout(() => {
          clearCart()
          setReceiptData(null)
          loadProducts()
        }, 2000)
      }
    } catch (err) {
      console.error('Erro ao finalizar venda:', err)
      alert(err.response?.data?.error || 'Erro ao finalizar venda')
    }
  }

  // =========================
  // GERAR COBRANÇA PIX (PIXAUTOMÁTICO)
  // =========================
  async function generatePixCharge() {
    const total = cart.reduce((sum, item) => sum + item.totalPrice, 0)

    try {
      console.log('💰 Gerando cobrança Pix PDV:', { companyId, total })

      const response = await fetch(`/api/mercadopago/website/charge?companyId=${companyId}&valor=${total}&emailPagador=cliente@pdv.com`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      const result = await response.json()
      console.log('✅ Resposta Pix completa:', result)
      console.log('✅ Payment object:', result.payment)
      console.log('✅ Payment ID:', result.payment?.id)

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao gerar cobrança Pix')
      }

      // Salvar o ID do pagamento para polling
      const paymentId = result.payment?.id
      if (!paymentId) {
        console.error('❌ Payment ID não encontrado na resposta:', result)
        throw new Error('ID do pagamento não encontrado na resposta da API')
      }

      setPixPaymentId(paymentId)
      setPixPaymentData(result.payment)
      setPixStatus('Aguardando pagamento...')

      // Iniciar polling do status (passando o ID diretamente para evitar problema de estado assíncrono)
      startPixPolling(paymentId)
    } catch (error) {
      console.error('❌ Erro ao gerar cobrança Pix:', error)
      alert(error.message || 'Erro ao gerar cobrança Pix. Tente novamente.')
    }
  }

  // =========================
  // INICIAR POLLING DO STATUS PIX
  // =========================
  function startPixPolling(paymentId) {
    // Parar polling anterior se existir
    if (pixPollingInterval) {
      clearInterval(pixPollingInterval)
    }

    console.log('🚀 Iniciando polling para pagamento ID:', paymentId)

    // Verificar status a cada 3 segundos
    const interval = setInterval(async () => {
      try {
        console.log('🔄 Verificando status do pagamento:', { paymentId, companyId })

        const response = await fetch(`/api/mercadopago/website/status/${paymentId}?companyId=${companyId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        })

        const result = await response.json()
        console.log('✅ Status do Pix:', result)

        if (result.success && result.payment && result.payment.status) {
          const status = result.payment.status.toUpperCase()

          if (status === 'PAGO' || status === 'APROVADO' || status === 'CONCLUIDO') {
            // Pagamento confirmado - parar polling e finalizar
            clearInterval(interval)
            setPixPollingInterval(null)

            console.log('✅ Pix pago! Finalizando venda...')

            setPixStatus('✅ Pagamento efetuado com sucesso!')

            // Finalizar venda automaticamente após mostrar mensagem
            setTimeout(() => {
              confirmPixPayment(result.payment)
            }, 1500)
          } else if (status === 'CANCELADO' || status === 'EXPIRADO') {
            // Pagamento cancelado ou expirado
            clearInterval(interval)
            setPixPollingInterval(null)

            setPixStatus('Pagamento expirado ou cancelado')

            setTimeout(() => {
              setPixPaymentData(null)
              setPixPaymentId(null)
              setPixStatus('')
            }, 3000)
          }
        }
      } catch (error) {
        console.error('❌ Erro ao verificar status Pix:', error)
      }
    }, 3000)

    setPixPollingInterval(interval)
  }

  // =========================
  // CONFIRMAR PAGAMENTO PIX
  // =========================
  async function confirmPixPayment(payment) {
    try {
      const pdvToken = localStorage.getItem('pdvToken')
      const token = pdvToken || localStorage.getItem('token')

      const pdvUser = pdvToken ? JSON.parse(localStorage.getItem('pdvUser')) : null
      const operator = pdvUser ? pdvUser.name : 'Operador'

      const companyData = await loadCompanyData()

      const response = await api.post(`/api/pdv/${companyId}/checkout`, {
        items: cart.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        })),
        paymentMethod: 'pix',
        amountReceived: 0,
        operator: operator,
        pixPaymentId: payment.id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        const receiptWithCompany = {
          ...response.data.receipt,
          companyData
        }

        setReceiptData(receiptWithCompany)
        setShowPaymentModal(false)
        setPaymentMethod('')
        setAmountReceived('')
        setPixPaymentData(null)
        setPixPaymentId(null)
        setPixStatus('')
        setPixPollingInterval(null)

        setTimeout(() => {
          generateAndDownloadPDF(receiptWithCompany, response.data.order.id)
        }, 500)

        setTimeout(() => {
          clearCart()
          setReceiptData(null)
          loadProducts()
        }, 2000)
      }
    } catch (err) {
      console.error('Erro ao confirmar pagamento Pix:', err)
      alert(err.response?.data?.error || 'Erro ao confirmar pagamento')
    }
  }

  // =========================
  // GERAR QR CODE EM DATA URL (PDF)
  // =========================
  async function buildQRCodeDataURL(text) {
    try {
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=0&data=${encodeURIComponent(text)}`
      const res = await fetch(qrApiUrl)
      const blob = await res.blob()
      return await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(blob)
      })
    } catch {
      return null
    }
  }

  // =========================
  // GERAR E BAIXAR PDF E IMPRIMIR (DESIGN KRYPTON 80MM)
  // =========================
  async function generateAndDownloadPDF(receipt, orderId) {
    const view = getReceiptViewModel(receipt, orderId)
    const qrDataUrl = await buildQRCodeDataURL(view.evalUrl)

    //const itemsHeight = Math.max(24, view.items.length * 5.2)
    //const pageHeight = Math.max(165, 118 + itemsHeight)

    const itemsHeight = Math.max(24, view.items.length * 2.2)
    const pageHeight = Math.max(180, 133 + itemsHeight)


        // Substitua este bloco dentro de :
    // 1. Largura útil real da Elgin i9 (72mm) e altura mínima segura
    const finalHeight = Math.max(pageHeight, 140) 

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [72, finalHeight] // Igual à proporção estreita do PDF de referência
    })

    // 2. Margens mínimas de 1.5mm (como no PDF de referência, onde o texto vai de ponta a ponta)
    const left = 1.5
    const right = 70.5
    const center = 36
    let y = 5

    
    /*

    // Logo KRYPTON
    doc.setFillColor(15, 23, 42)
    doc.roundedRect(left + 1, y - 4.5, 10, 8.5, 1.2, 1.2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bolditalic')
    doc.setFontSize(9.5)
    doc.text('K', left + 6, y + 1.2, { align: 'center' })

    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bolditalic')
    doc.setFontSize(13.5)
    doc.text('KRYPTON', left + 14, y + 0.5)

    doc.setFont('helvetica', 'italic')
    doc.setFontSize(6.2)
    doc.text('Tecnologia que impulsiona seu negócio', left + 14, y + 4)

    doc.setDrawColor(15, 23, 42)
    doc.setLineWidth(0.45)
    doc.line(left + 14, y + 5.6, right - 2, y + 5.2)
    y += 11

    */

    // Empresa & Dados
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13.5) //8.4
    const nameLines = doc.splitTextToSize(view.companyName, 68)
    doc.text(nameLines, center, y, { align: 'center' })
    y += nameLines.length * 3.6 + 3.0

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.text(`CNPJ: ${view.cnpjFormatted}`, center, y, { align: 'center' })
    y += 3.6

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    const addrLines = String(view.companyAddress)
      .split('\n')
      .flatMap((l) => doc.splitTextToSize(l, 66))
    doc.text(addrLines, center, y, { align: 'center' })
    y += addrLines.length * 3.2 + 0.6

    //NUMERO DA EMPRESA

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.text(`TEL: ${view.companyPhone}`, center, y, { align: 'center' })
    y += 4.2

    doc.setDrawColor(30, 41, 59)
    doc.setLineWidth(0.35)
    doc.line(left, y, right, y)
    y += 2.2

    // Faixa Escura: CUPOM NÃO FISCAL
    doc.setFillColor(15, 23, 42)
    doc.roundedRect(left, y, right - left, 6.2, 2.2, 2.2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    const couponTitle = view.isFiscal ? 'CUPOM FISCAL' : 'CUPOM NÃO FISCAL'
    doc.text(`—  ${couponTitle}  —`, center, y + 4.1, { align: 'center' })
    y += 9.8

    // Metadados
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.text(`Protocolo: ${view.orderIdFormatted}`, left, y)
    y += 3.6

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.3)
    doc.text(`Data: ${view.dateText}`, left, y)
    y += 3.5
    doc.text(`Operador: ${view.operator}`, left, y)
    y += 3.5
    doc.text(`Cliente: ${view.customer}`, left, y)
    y += 3.5

    // Linha pontilhada
    doc.setLineDashPattern([0.7, 0.9], 0)
    doc.setLineWidth(0.25)
    doc.line(left, y, right, y)
    y += 3.6

    // Cabeçalho Itens
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    doc.text('QTD', left, y)
    doc.text('ITENS', left + 8.5, y)
    doc.text('TOTAL', right, y, { align: 'right' })
    y += 2.2
    doc.line(left, y, right, y)
    y += 3.5

    // Linhas de Itens
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.2)
    view.items.forEach((item) => {
      const qtyText = String(item.quantity)
      const descText = String(item.name || '').slice(0, 26)
      const totalText = formatBRL(item.totalPrice)

      doc.setFont('helvetica', 'normal')
      doc.text(qtyText, left, y)
      doc.text(descText, left + 8.5, y)

      doc.setFont('helvetica', 'bold')
      doc.text(totalText, right, y, { align: 'right' })
      y += 4.4
    })

    y += 0.5
    doc.line(left, y, right, y)
    y += 3.8

    // Subtotal & Desconto
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.4)
    doc.text('Subtotal:', left, y)
    doc.text(formatBRL(view.subtotal), right, y, { align: 'right' })
    y += 3.6

    doc.text('Desconto:', left, y)
    doc.text(formatBRL(view.discount), right, y, { align: 'right' })
    y += 2.2

    // Faixa Cinza TOTAL:
    doc.setFillColor(203, 213, 225)
    doc.roundedRect(left, y, right - left, 6.6, 1.8, 1.8, 'F')
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9.5)
    doc.text('TOTAL:', left + 1.5, y + 4.5)
    doc.text(formatBRL(view.total), right - 1.5, y + 4.5, { align: 'right' })
    y += 9.2

    doc.line(left, y, right, y)
    y += 3.6

    // Forma de Pagamento negocio da linha.
    doc.setFillColor(0, 0, 0)
    doc.roundedRect(left, y - 1.5, 8, 5.5, 1, 1, 'F')
    doc.setDrawColor(15, 23, 42)
    doc.setLineDashPattern([], 0)
    doc.setLineWidth(0.3)
    doc.roundedRect(left, y - 1.5, 8, 5.5, 1, 1, 'S')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.text('Forma de Pagamento', left + 10.5, y + 0.8)
    doc.text(view.paymentMethodLabel, left + 10.5, y + 4.2)

    if (view.methodRaw === 'pix') {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.text('pix', right, y + 2.8, { align: 'right' })
    }
    y += 7.2

    if (view.methodRaw === 'dinheiro') {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.8)
      doc.text(
        `Recebido: ${formatBRL(view.amountReceived)}`,
        left,
        y
      )
      y+= 3
      doc.text(
        `Troco: ${formatBRL(view.change)}`,
        left,
        y
      )
      y += 4
    }

    doc.setLineDashPattern([0.7, 0.9], 0)
    doc.line(left, y, right, y)
    y += 3.5

    // QR Code + Avaliação + Agradecimento
    const qrSize = 16.5
    if (qrDataUrl) {
      try {
        doc.addImage(qrDataUrl, 'PNG', left, y, qrSize, qrSize)
      } catch {
        doc.rect(left, y, qrSize, qrSize)
      }
    } else {
      doc.rect(left, y, qrSize, qrSize)
      doc.setFontSize(5.5)
      doc.text('QR CODE', left + qrSize / 2, y + qrSize / 2, { align: 'center' })
    }

    doc.setLineDashPattern([], 0)
    doc.setDrawColor(148, 163, 184)
    doc.line(left + qrSize + 2.5, y, left + qrSize + 2.5, y + qrSize)

    const rightColX = left + qrSize + 4.8
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.8)
    doc.text('Aponte a câmera para o QR Code', rightColX, y + 2.6)


    doc.setFont('helvetica', 'normal')
    doc.setFontSize(5.8)
    doc.text('e Avalie nosso atendimento', left + qrSize + 10.8, y + 5.4)

    doc.setFont('helvetica', 'bolditalic')
    doc.setFontSize(7.6)
    const msgLines = String(view.footerMessage).split('\n')
    doc.text(msgLines[0] || 'Obrigado pela preferência!', rightColX + 20, y + 10.2, {
      align: 'center'
    })
    doc.text(msgLines[1] || 'Volte Sempre!', rightColX + 12, y + 13.6, {
      align: 'center'
    })
    doc.setLineWidth(0.35)
    doc.line(rightColX + 3, y + 14.8, right - 1, y + 14.3)

    y += qrSize + 4

    // Rodapé KRYPTON
    doc.setLineWidth(0.3)
    doc.line(left, y, left + 12, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    doc.text('Emitido por', left + 27.5, y + 0.8, { align: 'center' })
    doc.setFont('helvetica', 'bolditalic')
    doc.setFontSize(8.6)
    doc.text('KRYPTON', left + 34.5, y + 1)
    doc.line(right - 12, y, right, y)
    y += 4.2

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.text('Plataforma Inteligente de Gestão e Vendas', center, y, { align: 'center' })
    y += 3.8

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.8)
    doc.text('(91) 99187-3356  |  (91) 99352-3982', center, y, { align: 'center' })
    y += 3.8

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.8)
    doc.text('.', center, y, { align: 'center' })

    doc.save(`KP-COTACAO-${orderId}.pdf`)

    /*
    const pdfBlob = doc.output('blob')
    const pdfUrl = URL.createObjectURL(pdfBlob)

    setTimeout(() => {
      const openedWin = window.open(pdfUrl, '_blank')
      if (!openedWin) {
        const link = document.createElement('a')
        link.href = pdfUrl
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000)
    }, 300)
    */
  }
    

  // =========================
  // COMPONENTE DE CUPOM PARA IMPRESSÃO (DESIGN KRYPTON)
  // =========================
  const ReceiptPrintComponent = ({ data }) => {
    const view = getReceiptViewModel(data, data?.orderId)
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=0&data=${encodeURIComponent(
      view.evalUrl
    )}`

    return (
      <div
        className="receipt-print"
        style={{
          width: '80mm',
          margin: '0 auto',
          padding: '4mm 3.5mm',
          background: '#ffffff',
          color: '#0f172a',
          fontFamily: 'Inter, Arial, sans-serif',
          boxSizing: 'border-box'
        }}
      >
        {/* Topo KRYPTON */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            paddingBottom: '6px'
          }}
        >
          <div
            style={{
              width: '32px',
              height: '26px',
              borderRadius: '4px',
              background: '#0f172a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontStyle: 'italic',
              fontSize: '16px',
              flexShrink: 0
            }}
          >
            K
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontWeight: 900,
                fontStyle: 'italic',
                fontSize: '18px',
                lineHeight: 1,
                letterSpacing: '-0.5px'
              }}
            >
              KRYPTON
            </div>
            <div
              style={{
                fontStyle: 'italic',
                fontSize: '8.5px',
                color: '#1e293b',
                marginTop: '2px',
                borderBottom: '1.5px solid #0f172a',
                paddingBottom: '2px'
              }}
            >
              Tecnologia que impulsiona seu negócio
            </div>
          </div>
        </div>

        {/* Dados da Empresa */}
        <div style={{ textAlign: 'center', marginTop: '4px' }}>
          <div style={{ fontWeight: 800, fontSize: '10.5px', lineHeight: 1.25 }}>
            {view.companyName}
          </div>
          <div style={{ fontWeight: 700, fontSize: '9.5px', marginTop: '2px' }}>
            CNPJ: {view.cnpjFormatted}
          </div>
          <div
            style={{
              fontSize: '9px',
              color: '#1e293b',
              marginTop: '3px',
              whiteSpace: 'pre-line',
              lineHeight: 1.25
            }}
          >
            📍 {view.companyAddress}
          </div>
          <div style={{ fontWeight: 700, fontSize: '10.5px', marginTop: '3px' }}>
            📞 {view.companyPhone}
          </div>
        </div>

        {/* Faixa Cupom */}
        <div
          style={{
            borderTop: '1px solid #0f172a',
            marginTop: '6px',
            paddingTop: '4px'
          }}
        >
          <div
            style={{
              background: '#0f172a',
              color: '#ffffff',
              borderRadius: '6px',
              padding: '4px 8px',
              textAlign: 'center',
              fontWeight: 800,
              fontSize: '10px',
              letterSpacing: '0.5px'
            }}
          >
            — {view.isFiscal ? 'CUPOM FISCAL' : 'CUPOM NÃO FISCAL'} —
          </div>
        </div>

        {/* Metadados */}
        <div style={{ fontSize: '9.5px', lineHeight: 1.35, marginTop: '6px' }}>
          <div style={{ fontWeight: 800, fontSize: '10.5px' }}>
            Cupom Nº: {view.orderIdFormatted}
          </div>
          <div>Data: {view.dateText}</div>
          <div>Operador: {view.operator}</div>
          <div>Cliente: {view.customer}</div>
        </div>

        <div
          style={{
            borderTop: '1px dotted #0f172a',
            margin: '6px 0'
          }}
        />

        {/* Itens */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '28px 1fr 64px',
            fontWeight: 800,
            fontSize: '9px',
            paddingBottom: '4px',
            borderBottom: '1px dotted #0f172a'
          }}
        >
          <span>QTD</span>
          <span>DESCRIÇÃO</span>
          <span style={{ textAlign: 'right' }}>TOTAL</span>
        </div>

        <div style={{ padding: '4px 0' }}>
          {view.items.map((item, index) => (
            <div
              key={index}
              style={{
                display: 'grid',
                gridTemplateColumns: '28px 1fr 64px',
                fontSize: '9.5px',
                padding: '2px 0',
                alignItems: 'center'
              }}
            >
              <span>{item.quantity}</span>
              <span
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  paddingRight: '4px'
                }}
              >
                {item.name}
              </span>
              <span style={{ textAlign: 'right', fontWeight: 700 }}>
                {formatBRL(item.totalPrice)}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            borderTop: '1px dotted #0f172a',
            paddingTop: '5px',
            fontSize: '9.5px'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 700,
              marginBottom: '2px'
            }}
          >
            <span>Subtotal:</span>
            <span>{formatBRL(view.subtotal)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 700,
              marginBottom: '5px'
            }}
          >
            <span>Desconto:</span>
            <span>{formatBRL(view.discount)}</span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#cbd5e1',
              borderRadius: '5px',
              padding: '4px 8px',
              fontWeight: 900,
              fontSize: '13px'
            }}
          >
            <span>TOTAL:</span>
            <span>{formatBRL(view.total)}</span>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px dotted #0f172a',
            margin: '6px 0',
            paddingTop: '6px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span
              style={{
                border: '1px solid #0f172a',
                borderRadius: '3px',
                padding: '2px 4px',
                fontSize: '10px'
              }}
            >
              💳
            </span>
            <div style={{ fontSize: '9.5px', fontWeight: 800, lineHeight: 1.2 }}>
              <div>Forma de Pagamento</div>
              <div>{view.paymentMethodLabel}</div>
            </div>
          </div>

          {view.methodRaw === 'pix' && (
            <span style={{ fontWeight: 900, fontSize: '13px', letterSpacing: '-0.5px' }}>
              ❖ pix
            </span>
          )}
        </div>

        {view.methodRaw === 'dinheiro' && (
          <div style={{ fontSize: '9px', marginBottom: '4px' }}>
            Recebido: {formatBRL(view.amountReceived)} | Troco: {formatBRL(view.change)}
          </div>
        )}

        <div
          style={{
            borderTop: '1px dotted #0f172a',
            paddingTop: '6px',
            display: 'grid',
            gridTemplateColumns: '54px 1px 1fr',
            gap: '7px',
            alignItems: 'center'
          }}
        >
          <img
            src={qrSrc}
            alt="QR Code Avaliação"
            style={{ width: '54px', height: '54px', display: 'block' }}
          />
          <div style={{ background: '#94a3b8', height: '54px', width: '1px' }} />
          <div style={{ fontSize: '8.5px', lineHeight: 1.25 }}>
            <div style={{ fontWeight: 800 }}>★ Avalie nosso atendimento!</div>
            <div style={{ color: '#475569', fontSize: '7.5px' }}>
              Aponte a câmera para o QR Code.
            </div>
            <div
              style={{
                fontWeight: 800,
                fontStyle: 'italic',
                fontSize: '10px',
                marginTop: '4px',
                textAlign: 'center',
                borderBottom: '1.5px solid #0f172a',
                paddingBottom: '1px'
              }}
            >
              Obrigado pela preferência! Volte Sempre!
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid #0f172a',
            marginTop: '8px',
            paddingTop: '5px',
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: '9.5px' }}>
            Emitido por <strong style={{ fontStyle: 'italic', fontSize: '11.5px' }}>KRYPTON</strong>
          </div>
          <div style={{ fontSize: '8px', color: '#334155', marginTop: '1px' }}>
            Plataforma Inteligente de Gestão e Vendas
          </div>
          <div style={{ fontWeight: 700, fontSize: '8.5px', marginTop: '2px' }}>
            💬 (91) 99187-3356 | (91) 99352-3982
          </div>
        </div>
      </div>
    )
  }

  // =========================
  // TOGGLE FULLSCREEN
  // =========================
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  // =========================
  // BEEP SONORO
  // =========================
  function playBeep() {
    const audio = new Audio('data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU')
    audio.play().catch(() => {})
  }

  // =========================
  // LOGOUT
  // =========================
  function handleLogout() {
    localStorage.removeItem('pdvToken')
    localStorage.removeItem('pdvUser')
    localStorage.removeItem('pdvCompanyId')
    navigate(`/pdv/${companyId}`)
  }

  return (
    <div className="pdv-container">
      {/* Painel Esquerdo - Produto Atual */}
      <div className="pdv-left-panel">
        <div className="product-display">
          {currentProduct ? (
            <>
              {currentProduct.image ? (
                <img
                  src={currentProduct.image}
                  alt={currentProduct.name}
                  className="product-image"
                />
              ) : (
                <div className="product-image-placeholder">
                  <span>SEM IMAGEM</span>
                </div>
              )}
              <h2 className="product-name product-active">{currentProduct.name}</h2>
              <p className="product-code">CÓD: {currentProduct.code}</p>
              <p className="product-price">R$ {currentProduct.price.toFixed(2)}</p>
              <p className="product-stock">ESTOQUE: {currentProduct.stock}</p>
            </>
          ) : (
            <>
              <div className="product-placeholder">
                <p style={{
                  color: '#ffffffa8',
                  fontSize: '24px',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>AGUARDANDO PRODUTO...</p>
              </div>
              {!currentProduct && (
                <img
                  src="/assets/pdv-illustration.png"
                  alt="PDV Illustration"
                  className="pdv-illustration"
                  style={{ opacity: 0.3 }}
                />
              )}
            </>
          )}
        </div>
        <button
          type="button"
          className={`caixa-livre-btn ${cart.length > 0 ? 'in-sale' : ''}`}
          onClick={() => {
            if (cart.length > 0) {
              // Se tiver itens no carrinho, abrir modal de pagamento
              setShowPaymentModal(true)
            } else {
              // Se estiver vazio, abrir caixa
              setCashierStatus('CAIXA OCUPADO')
            }
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span>{cart.length > 0 ? 'FINALIZAR (F4)' : 'CAIXA LIVRE'}</span>
        </button>
      </div>

      {/* Painel Central - Entrada */}
      <div
        className="pdv-center-panel"
        style={{
          background: `linear-gradient(rgba(13, 45, 122, 0.85), rgba(13, 45, 122, 0.5)), url('/assets/pdv-bg.png') left 4px center/100% 100% no-repeat`,
        }}
      >
        <div className="search-container">
          <div className="pdv-search-box-wrap">
            <div className="pdv-search-field">
              <span className="pdv-search-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7.5" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={handleSearch}
                onFocus={() => setShowSearchDropdown(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && currentProduct) {
                    addToCart(currentProduct, quantity)
                  }
                }}
                placeholder="Buscar produto ou código de barras (F1)"
                className="search-input pdv-search-input"
                autoFocus
              />
            </div>
            {showSearchDropdown && (
              <div className="pdv-search-dropdown" ref={searchDropdownRef}>
                {getFilteredProducts().length > 0 ? (
                  getFilteredProducts().map(product => (
                    <button
                      key={product.id}
                      type="button"
                      className="pdv-dropdown-item"
                      onClick={() => selectProductFromDropdown(product)}
                    >
                      <div>
                        <div className="pdv-dropdown-name">{product.name}</div>
                        <div className="pdv-dropdown-code">CÓD {product.code}</div>
                      </div>
                      <span className="pdv-dropdown-price tabular-nums">
                        R$ {product.price.toFixed(2)}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="pdv-dropdown-empty">Nenhum produto encontrado</div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="input-grid">
          <div className="input-group">
            <label>QUANTIDADE (F2)</label>
            <div className="quantity-wrapper">
              <button
                type="button"
                className="quantity-btn minus"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                −
              </button>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                min="1"
                className="input-field"
              />
              <button
                type="button"
                className="quantity-btn plus"
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>
          </div>
          <div className="input-group">
            <label>VALOR UNITÁRIO</label>
            <input
              type="text"
              value={currentProduct ? `R$ ${currentProduct.price.toFixed(2)}` : 'R$ 0,00'}
              disabled
              className="input-field disabled"
            />
          </div>
          <div className="input-group">
            <label>VALOR TOTAL</label>
            <input
              type="text"
              value={currentProduct ? `R$ ${(currentProduct.price * quantity).toFixed(2)}` : 'R$ 0,00'}
              disabled
              className="input-field disabled"
            />
          </div>
        </div>

        <div className="action-buttons">
          <button
            onClick={() => currentProduct && addToCart(currentProduct, quantity)}
            disabled={!currentProduct}
            className="btn-add"
          >
            + ADICIONAR
          </button>
          <button
            onClick={clearCart}
            className="btn-clear"
          >
            LIMPAR (ESC)
          </button>
        </div>
      </div>

      {/* Painel Direito - Cupom/Carrinho */}
      <div className="pdv-right-panel">
        <div className="cart-header">
          <h3>CUPOM / CARRINHO</h3>
        </div>
        <div className="cart-items">
          <div className="cart-table">
            <div className="cupom-cols-header">
              <span>CÓD</span>
              <span>DESCRIÇÃO</span>
              <span>QTD</span>
              <span>VLR. UNIT</span>
              <span>TOTAL</span>
            </div>
            {cart.map((item, index) => (
              <div
                key={index}
                className={`cupom-item-line ${selectedCartItemIndex === index ? 'selected' : ''}`}
                onClick={() => setSelectedCartItemIndex(index)}
              >
                <span>{item.code}</span>
                <span>{item.name}</span>
                <span>{item.quantity}</span>
                <span>R$ {item.unitPrice.toFixed(2)}</span>
                <span>R$ {item.totalPrice.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="cart-footer">
          <div className="subtotal-display">
            <span>SUBTOTAL:</span>
            <span className="subtotal-value">R$ {subtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Rodapé - Atalhos */}
      <div className="pdv-footer">
        <div className="shortcuts-bar">
          <span>F1 - BUSCAR</span>
          <span>F2 - +QTD</span>
          <span>F4 - FINALIZAR</span>
          <span>F6 - CANCELAR ITEM</span>
          <span>DEL - REMOVER SELECIONADO</span>
          <span>ESC - LIMPAR</span>
          <span>F11 - TELA CHEIA</span>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          🚪 SAIR
        </button>
      </div>

      {/* Modal de Pagamento */}
      {showPaymentModal && (
        <div className="payment-modal-overlay">
          <div className="payment-modal">
            <h2>FINALIZAR VENDA</h2>
            <div className="payment-summary">
              <p>TOTAL A PAGAR: <strong>R$ {subtotal.toFixed(2)}</strong></p>
            </div>

            <div className="payment-methods">
              <button
                className={`payment-btn ${paymentMethod === 'dinheiro' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('dinheiro')}
              >
                💵 DINHEIRO
              </button>
              <button
                className={`payment-btn ${paymentMethod === 'credito' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('credito')}
              >
                💳 CRÉDITO
              </button>
              <button
                className={`payment-btn ${paymentMethod === 'debito' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('debito')}
              >
                💳 DÉBITO
              </button>
              <button
                className={`payment-btn ${paymentMethod === 'pix' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('pix')}
              >
                📱 PIX
              </button>
            </div>

            {paymentMethod === 'dinheiro' && (
              <div className="amount-received">
                <label>VALOR RECEBIDO:</label>
                <input
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder="Digite o valor..."
                  className="amount-input"
                  autoFocus
                />
                {amountReceived && (
                  <p className="change-display">
                    TROCO: R$ {change.toFixed(2)}
                  </p>
                )}
              </div>
            )}

            {paymentMethod === 'pix' && (
              <div className="pix-payment-section">
                {pixPaymentData ? (
                  <>
                    <div className="pix-qr-container">
                      <img
                        src={`data:image/png;base64,${pixPaymentData.qrCodeBase64}`}
                        alt="QR Code Pix"
                        className="pix-qr-code"
                      />
                    </div>
                    <div className="pix-copy-paste">
                      <label>PIX COPIA E COLA:</label>
                      <div className="pix-code-display">
                        {pixPaymentData.qrCodeString}
                      </div>
                      <button
                        className="pix-copy-btn"
                        onClick={() => {
                          navigator.clipboard.writeText(pixPaymentData.qrCodeString)
                          alert('Código Pix copiado!')
                        }}
                      >
                        📋 COPIAR
                      </button>
                    </div>
                    <div className="pix-status">
                      {pixStatus}
                    </div>
                  </>
                ) : (
                  <div className="pix-loading">
                    Gerando QR Code...
                  </div>
                )}
              </div>
            )}

            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowPaymentModal(false)
                  setPaymentMethod('')
                  setAmountReceived('')
                  setPixPaymentData(null)
                  setPixPaymentId(null)
                  setPixStatus('')
                  if (pixPollingInterval) {
                    clearInterval(pixPollingInterval)
                    setPixPollingInterval(null)
                  }
                }}
                className="btn-cancel"
              >
                CANCELAR (ESC)
              </button>
              <button
                onClick={paymentMethod === 'pix' ? generatePixCharge : finalizeSale}
                disabled={
                  !paymentMethod ||
                  (paymentMethod === 'dinheiro' && (!amountReceived || change < 0)) ||
                  (paymentMethod === 'pix' && pixPaymentData)
                }
                className="btn-confirm"
              >
                {paymentMethod === 'pix' ? 'GERARAR PIX' : 'CONFIRMAR VENDA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Componente de Cupom para Impressão */}
      {receiptData && (
        <div className="print-only">
          <ReceiptPrintComponent data={receiptData} />
        </div>
      )}
    </div>
  )
}
