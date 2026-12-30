import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import '../styles/painelEmpresas/pdv-login.css'

export default function PDVPublicLogin() {
  const navigate = useNavigate()
  const { companyId } = useParams()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()

    if (!username.trim() || !password.trim()) {
      setError('Preencha o utilizador e a palavra-passe.')
      return
    }

    if (!companyId) {
      setError('Identificador da empresa inválido na URL.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${window.location.origin}/api/pdv/${companyId}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username: username.trim(), password })
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem('pdvToken', data.token)
        localStorage.setItem('pdvUser', JSON.stringify(data.user))
        localStorage.setItem('pdvCompanyId', companyId)
        navigate(`/pdv/${companyId}/terminal`)
      } else {
        setError(data.message || 'Utilizador ou palavra-passe inválidos.')
      }
    } catch (err) {
      setError('Erro ao iniciar sessão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="pdv-login-container">
      <div className="pdv-login-glow pdv-login-glow-left" />
      <div className="pdv-login-glow pdv-login-glow-right" />

      <div className="pdv-login-card">
        <div className="pdv-login-header">
          <div className="pdv-logo" aria-hidden="true">
            💳
          </div>
          <h1>PDV - Ponto de Venda</h1>
          <p>Inicie sessão para aceder ao sistema</p>
        </div>

        <form onSubmit={handleLogin} className="pdv-login-form" noValidate>
          {error && (
            <div className="pdv-error" role="alert">
              <span className="pdv-error-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="pdv-public-username">Utilizador</label>
            <div className="input-shell">
              <input
                id="pdv-public-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Digite o seu utilizador"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="pdv-public-password">Palavra-passe</label>
            <div className="input-shell has-toggle">
              <input
                id="pdv-public-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Digite a sua palavra-passe"
                disabled={loading}
                required
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                disabled={loading}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                <span>A entrar...</span>
              </>
            ) : (
              <>
                <span>🔐</span>
                <span>Entrar</span>
              </>
            )}
          </button>
        </form>

        <div className="pdv-login-footer">
          <p>Entre com as credenciais fornecidas pela empresa</p>
        </div>
      </div>
    </div>
  )
}