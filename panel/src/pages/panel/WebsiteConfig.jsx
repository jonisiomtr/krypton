import { useState, useEffect } from 'react';
import api from '../../services/api';

function WebsiteConfig() {
  const [config, setConfig] = useState({
    storeName: '',
    tagline: '',
    description: '',
    logo: '',
    primaryColor: '#FF8000',
    deliveryTime: '50 a 60 min',
    deliveryFeeMin: 6,
    deliveryFeeMax: 15,
    pickupTime: '30 min',
    whatsapp: '',
    rating: '0,0',
    minimumOrder: 10,
    email: '',
    phone: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const response = await api.get('/api/site/config/me');
      if (response.data) {
        setConfig(response.data);
      }
    } catch (error) {
      console.error('Erro ao carregar configuração:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/api/site/config/me', config);
      alert('Configuração salva com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      alert('Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await api.post('/api/upload', formData);
      setConfig({ ...config, logo: response.data.url });
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      alert('Erro ao fazer upload da logo');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Carregando...</div>;
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1 style={{ 
        fontSize: '36px', 
        fontWeight: '700', 
        marginBottom: '8px', 
        display: 'flex', 
        alignItems: 'center', 
        gap: '16px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="url(#gradient1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <defs>
            <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#667eea" />
              <stop offset="100%" stopColor="#764ba2" />
            </linearGradient>
          </defs>
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
        </svg>
        Configuração do Site
      </h1>
      <p style={{ color: '#94a3b8', marginBottom: '32px', fontSize: '16px' }}>Personalize o site da sua empresa com cores, informações e configurações de entrega</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        {/* Informações Básicas */}
        <div style={{ 
          background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)', 
          padding: '32px', 
          borderRadius: '16px', 
          boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <h2 style={{ 
            fontSize: '22px', 
            fontWeight: '700', 
            marginBottom: '24px', 
            color: '#f8fafc', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#667eea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            Informações Básicasssss
          </h2>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#000000', fontSize: '14px', letterSpacing: '0.5px' }}>Nome da Loja</label>
            <input
              type="text"
              value={config.storeName}
              onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#000000',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Tagline</label>
            <input
              type="text"
              value={config.tagline}
              onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: Peixaria · Delivery"
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#000', fontSize: '14px', letterSpacing: '0.5px' }}>Descrição</label>
            <textarea
              value={config.description}
              onChange={(e) => setConfig({ ...config, description: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                minHeight: '120px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none',
                resize: 'vertical'
              }}
              placeholder="Descrição da loja que aparecerá no site"
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Logo</label>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              {config.logo && (
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '2px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                }}>
                  <img src={config.logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <label style={{ 
                padding: '14px 28px', 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                color: 'white', 
                borderRadius: '12px', 
                cursor: 'pointer', 
                fontWeight: '600', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '10px',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
              onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                  <circle cx="12" cy="13" r="4"></circle>
                </svg>
                Alterar Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
              </label>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Avaliação (0-5)</label>
            <input
              type="text"
              value={config.rating}
              onChange={(e) => setConfig({ ...config, rating: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: 4,5"
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>
        </div>

        {/* Cores e Estilo */}
        <div style={{ 
          background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)', 
          padding: '32px', 
          borderRadius: '16px', 
          boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <h2 style={{ 
            fontSize: '22px', 
            fontWeight: '700', 
            marginBottom: '24px', 
            color: '#f8fafc', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="13.5" cy="6.5" r="2.5"></circle>
              <circle cx="17.5" cy="10.5" r="2.5"></circle>
              <circle cx="8.5" cy="7.5" r="2.5"></circle>
              <circle cx="6.5" cy="12.5" r="2.5"></circle>
              <path d="M12 12c2.5-3 6-5 9-3s2 7-3 9"></path>
              <path d="M12 12c-2.5-3-6-5-9-3s-2 7 3 9"></path>
            </svg>
            Cores e Estilo
          </h2>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Cor Principal</label>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="color"
                  value={config.primaryColor}
                  onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                  style={{ 
                    width: '80px', 
                    height: '50px', 
                    padding: '4px', 
                    border: '2px solid #334155', 
                    borderRadius: '12px', 
                    background: '#0f172a',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>
              <input
                type="text"
                value={config.primaryColor}
                onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                style={{ 
                  flex: 1, 
                  padding: '14px 16px', 
                  border: '2px solid #334155', 
                  borderRadius: '12px', 
                  background: '#0f172a', 
                  color: '#f8fafc',
                  fontSize: '15px',
                  fontWeight: '500',
                  transition: 'all 0.3s ease',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = '#f59e0b'}
                onBlur={(e) => e.target.style.borderColor = '#334155'}
              />
            </div>
          </div>

          <div style={{ 
            padding: '20px', 
            background: config.primaryColor, 
            borderRadius: '12px', 
            color: 'white', 
            textAlign: 'center', 
            fontWeight: '700',
            fontSize: '16px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            textShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}>
            Preview da cor principal
          </div>
        </div>

        {/* Entrega */}
        <div style={{ 
          background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)', 
          padding: '32px', 
          borderRadius: '16px', 
          boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <h2 style={{ 
            fontSize: '22px', 
            fontWeight: '700', 
            marginBottom: '24px', 
            color: '#f8fafc', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
            Entrega
          </h2>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Tempo de Delivery</label>
            <input
              type="text"
              value={config.deliveryTime}
              onChange={(e) => setConfig({ ...config, deliveryTime: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: 50 a 60 min"
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Taxa Mínima (R$)</label>
            <input
              type="number"
              value={config.deliveryFeeMin}
              onChange={(e) => setConfig({ ...config, deliveryFeeMin: Number(e.target.value) })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Taxa Máxima (R$)</label>
            <input
              type="number"
              value={config.deliveryFeeMax}
              onChange={(e) => setConfig({ ...config, deliveryFeeMax: Number(e.target.value) })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Tempo de Retirada</label>
            <input
              type="text"
              value={config.pickupTime}
              onChange={(e) => setConfig({ ...config, pickupTime: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: 30 min"
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Pedido Mínimo (R$)</label>
            <input
              type="number"
              value={config.minimumOrder}
              onChange={(e) => setConfig({ ...config, minimumOrder: Number(e.target.value) })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = '#10b981'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>
        </div>

        {/* Contato */}
        <div style={{ 
          background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)', 
          padding: '32px', 
          borderRadius: '16px', 
          boxShadow: '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <h2 style={{ 
            fontSize: '22px', 
            fontWeight: '700', 
            marginBottom: '24px', 
            color: '#f8fafc', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            paddingBottom: '16px',
            borderBottom: '1px solid rgba(255,255,255,0.1)'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            Contato
          </h2>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>WhatsApp</label>
            <input
              type="text"
              value={config.whatsapp}
              onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: (11) 99999-0000"
              onFocus={(e) => e.target.style.borderColor = '#06b6d4'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Email</label>
            <input
              type="email"
              value={config.email}
              onChange={(e) => setConfig({ ...config, email: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: contato@loja.com"
              onFocus={(e) => e.target.style.borderColor = '#06b6d4'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '10px', fontWeight: '600', color: '#e2e8f0', fontSize: '14px', letterSpacing: '0.5px' }}>Telefone</label>
            <input
              type="tel"
              value={config.phone}
              onChange={(e) => setConfig({ ...config, phone: e.target.value })}
              style={{ 
                width: '100%', 
                padding: '14px 16px', 
                border: '2px solid #334155', 
                borderRadius: '12px', 
                background: '#0f172a', 
                color: '#f8fafc',
                fontSize: '15px',
                fontWeight: '500',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              placeholder="Ex: (11) 99999-0000"
              onFocus={(e) => e.target.style.borderColor = '#06b6d4'}
              onBlur={(e) => e.target.style.borderColor = '#334155'}
            />
          </div>
        </div>
      </div>

      <div style={{ marginTop: '40px', display: 'flex', gap: '16px' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '18px 40px',
            background: saving ? '#475569' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: '700',
            cursor: saving ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            transition: 'all 0.3s ease',
            boxShadow: saving ? 'none' : '0 8px 24px rgba(102, 126, 234, 0.4)'
          }}
          onMouseEnter={(e) => !saving && (e.target.style.transform = 'translateY(-2px)')}
          onMouseLeave={(e) => !saving && (e.target.style.transform = 'translateY(0)')}
        >
          {saving ? (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
              </svg>
              Salvando...
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                <polyline points="17 21 17 13 7 13 7 21"></polyline>
                <polyline points="7 3 7 8 15 8"></polyline>
              </svg>
              Salvar Configurações
            </>
          )}
        </button>
      </div>
      
      <style jsx>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default WebsiteConfig;
