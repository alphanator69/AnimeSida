import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import axios from 'axios'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [animeList, setAnimeList] = useState([])
  const [searchResults, setSearchResults] = useState([])
  const [trendingAnime, setTrendingAnime] = useState([])
  const [popularAnime, setPopularAnime] = useState([])
  const [seriesAnime, setSeriesAnime] = useState([])
  const [moviesAnime, setMoviesAnime] = useState([])
  const [genreAnime, setGenreAnime] = useState({})
  
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('home')
  const [selectedAnime, setSelectedAnime] = useState(null)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [selectedAnimeDetails, setSelectedAnimeDetails] = useState(null)
  const [expandedGenres, setExpandedGenres] = useState({})

  const genres = [
    'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy',
    'Horror', 'Romance', 'Sci-Fi', 'Thriller', 'Slice of Life',
    'Magic', 'Mystery', 'Supernatural', 'Sports', 'Music'
  ]

  // ===== ANIME FETCHING =====
  const fetchAnimeDetails = async (malId) => {
    try {
      const response = await axios.get(`https://api.jikan.moe/v4/anime/${malId}`)
      return response.data.data
    } catch (error) {
      return null
    }
  }

  const fetchTrendingAnime = async () => {
    try {
      const response = await axios.get('https://api.jikan.moe/v4/top/anime', {
        params: { limit: 25, filter: 'airing' }
      })
      setTrendingAnime(response.data.data || [])
    } catch (error) {
      console.error('Trending error:', error)
    }
  }

  const fetchPopularAnime = async () => {
    try {
      const response = await axios.get('https://api.jikan.moe/v4/top/anime', {
        params: { limit: 25 }
      })
      setPopularAnime(response.data.data || [])
    } catch (error) {
      console.error('Popular error:', error)
    }
  }

  const fetchSeriesAnime = async () => {
    try {
      const response = await axios.get('https://api.jikan.moe/v4/anime', {
        params: { type: 'TV', order_by: 'score', sort: 'desc', limit: 100 }
      })
      setSeriesAnime(response.data.data || [])
    } catch (error) {
      console.error('Series error:', error)
    }
  }

  const fetchMoviesAnime = async () => {
    try {
      const response = await axios.get('https://api.jikan.moe/v4/anime', {
        params: { type: 'Movie', order_by: 'score', sort: 'desc', limit: 100 }
      })
      setMoviesAnime(response.data.data || [])
    } catch (error) {
      console.error('Movies error:', error)
    }
  }

  const fetchGenreAnime = async () => {
    try {
      const genreMap = {
        'Action': 1, 'Adventure': 2, 'Comedy': 4, 'Drama': 8, 'Fantasy': 10,
        'Horror': 14, 'Romance': 22, 'Sci-Fi': 24, 'Thriller': 41,
        'Slice of Life': 36, 'Magic': 60, 'Mystery': 7, 'Supernatural': 37,
        'Sports': 30, 'Music': 19
      }

      const results = {}
      for (const genre of genres) {
        const genreId = genreMap[genre]
        try {
          const response = await axios.get('https://api.jikan.moe/v4/anime', {
            params: { genres: genreId, limit: 50, order_by: 'score', sort: 'desc' }
          })
          results[genre] = response.data.data || []
        } catch (error) {
          results[genre] = []
        }
      }
      setGenreAnime(results)
    } catch (error) {
      console.error('Genre error:', error)
    }
  }

  // ===== USER PROFILE =====
  const fetchUserProfile = async (userId) => {
    try {
      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (!data) {
        const newProfile = {
          user_id: userId,
          username: `anime_fan_${Date.now()}`,
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
          bio: '🎬 Anime Enthusiast'
        }
        const { data: created } = await supabase
          .from('user_profiles')
          .insert([newProfile])
          .select()
        setUserProfile(created[0])
      } else {
        setUserProfile(data)
      }
    } catch (error) {
      console.error('Profile error:', error)
    }
  }

  const fetchUserAnimeList = async (userId) => {
    try {
      const { data } = await supabase
        .from('user_anime_list')
        .select('*, anime(*)')
        .eq('user_id', userId)
        .order('last_updated', { ascending: false })
      setAnimeList(data || [])
    } catch (error) {
      console.error('List error:', error)
    }
  }

  // ===== SEARCH =====
  const searchAnime = async (query) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }
    setSearching(true)
    try {
      const response = await axios.get('https://api.jikan.moe/v4/anime', {
        params: { query, limit: 50, order_by: 'score', sort: 'desc' }
      })
      setSearchResults(response.data.data || [])
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setSearching(false)
    }
  }

  // ===== ADD ANIME =====
  const addAnimeFromAPI = async (jikanAnime) => {
    if (!user) {
      setShowLoginModal(true)
      return
    }

    try {
      let { data: existingAnime } = await supabase
        .from('anime').select('id').eq('mal_id', jikanAnime.mal_id).single()

      let animeId

      if (!existingAnime) {
        const { data: newAnime } = await supabase
          .from('anime').insert([{
            mal_id: jikanAnime.mal_id,
            title: jikanAnime.title,
            title_english: jikanAnime.title_english || '',
            image_url: jikanAnime.images?.jpg?.image_url || '',
            description: jikanAnime.synopsis || '',
            episodes: jikanAnime.episodes || 0,
            year: jikanAnime.year || 2024,
            score: jikanAnime.score || 0,
            type: jikanAnime.type || 'Unknown'
          }]).select()
        animeId = newAnime[0].id
      } else {
        animeId = existingAnime.id
      }

      const { error } = await supabase
        .from('user_anime_list')
        .insert([{
          user_id: user.id,
          anime_id: animeId,
          status: 'plan_to_watch'
        }])

      if (error) {
        if (error.code === '23505') {
          alert('Du har redan denna anime i din lista!')
        } else throw error
      } else {
        alert('✅ Anime tillagd!')
        fetchUserAnimeList(user.id)
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  // ===== AUTH - REGISTER =====
  const handleSignUp = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      alert('Fyll i alla fält!')
      return
    }
    if (password.length < 6) {
      alert('Lösenordet måste vara minst 6 tecken!')
      return
    }
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password
      })

      if (error) {
        alert('Registrering fel: ' + error.message)
        return
      }

      alert('✅ Registrering lyckades! Kolla din e-post för verifiering.')
      setEmail('')
      setPassword('')
      setAuthMode('login')
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  // ===== AUTH - LOGIN =====
  const handleSignIn = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      alert('Fyll i alla fält!')
      return
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
      })

      if (error) {
        alert('Inloggning fel: ' + error.message)
        return
      }

      if (data.user) {
        alert('✅ Inloggning lyckades!')
        setEmail('')
        setPassword('')
        setShowLoginModal(false)
        setAuthMode('login')
      }
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  // ===== SIGN OUT =====
  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setUserProfile(null)
    setAnimeList([])
    setActiveTab('home')
    setShowProfileMenu(false)
  }

  // ===== LIST MANAGEMENT =====
  const removeAnime = async (listId) => {
    if (!window.confirm('Ta bort denna anime?')) return
    try {
      await supabase.from('user_anime_list').delete().eq('id', listId)
      fetchUserAnimeList(user.id)
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  const updateStatus = async (listId, newStatus) => {
    try {
      await supabase
        .from('user_anime_list')
        .update({ status: newStatus, last_updated: new Date() })
        .eq('id', listId)
      fetchUserAnimeList(user.id)
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  const updateRating = async (listId, rating) => {
    try {
      await supabase
        .from('user_anime_list')
        .update({ rating: rating })
        .eq('id', listId)
      fetchUserAnimeList(user.id)
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  const updateEpisodesWatched = async (listId, episodes) => {
    try {
      await supabase
        .from('user_anime_list')
        .update({ episodes_watched: episodes })
        .eq('id', listId)
      fetchUserAnimeList(user.id)
    } catch (error) {
      alert('Error: ' + error.message)
    }
  }

  // ===== INIT =====
  useEffect(() => {
    const initApp = async () => {
      try {
        // Hämta session
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          setUser(session.user)
          await fetchUserProfile(session.user.id)
          await fetchUserAnimeList(session.user.id)
        }
      } catch (error) {
        console.error('Session error:', error)
      }

      // Hämta anime
      await Promise.all([
        fetchTrendingAnime(),
        fetchPopularAnime(),
        fetchSeriesAnime(),
        fetchMoviesAnime(),
        fetchGenreAnime()
      ])

      setLoading(false)
    }

    initApp()

    // Listen för auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user)
        await fetchUserProfile(session.user.id)
        await fetchUserAnimeList(session.user.id)
      } else {
        setUser(null)
        setUserProfile(null)
        setAnimeList([])
      }
    })

    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [])

  // ===== HELPERS =====
  const toggleGenreExpand = (genre) => {
    setExpandedGenres(prev => ({ ...prev, [genre]: !prev[genre] }))
  }

  const closeAuthModal = () => {
    setShowLoginModal(false)
    setAuthMode('login')
    setEmail('')
    setPassword('')
  }

  const goHome = () => {
    setSelectedAnime(null)
    setSelectedAnimeDetails(null)
    setActiveTab('home')
  }

  if (loading) {
    return <div className="loading-container"><p>🎬 Laddar AnimeVerse...</p></div>
  }

  // ===== DETAIL PAGE =====
  if (selectedAnime) {
    const userAnime = animeList.find(item => item.anime_id === selectedAnime.mal_id)
    const details = selectedAnimeDetails

    return (
      <div className="app">
        <nav className="navbar">
          <div className="navbar-container">
            <div className="navbar-left">
              <h1 className="logo" onClick={goHome} style={{ cursor: 'pointer' }}>🎬 AnimeVerse</h1>
            </div>
            <div className="navbar-center">
              <div className="navbar-nav">
                <button className="nav-link" onClick={() => { setSelectedAnime(null); setActiveTab('home') }}>Home</button>
                <button className="nav-link" onClick={() => { setSelectedAnime(null); setActiveTab('series') }}>Series</button>
                <button className="nav-link" onClick={() => { setSelectedAnime(null); setActiveTab('movies') }}>Movies</button>
              </div>
            </div>
            <div className="navbar-right">
              <div className="navbar-search">
                <input type="text" placeholder="Sök anime..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); searchAnime(e.target.value) }} className="search-bar" />
                {searching && <div className="spinner-small"></div>}
              </div>
              {user ? (
                <div className="profile-menu">
                  <button className="profile-btn" onClick={() => setShowProfileMenu(!showProfileMenu)}>
                    <img src={userProfile?.avatar_url} alt="Profile" className="profile-pic" />
                  </button>
                  {showProfileMenu && (
                    <div className="profile-dropdown">
                      <p>{userProfile?.username}</p>
                      <button onClick={() => { setActiveTab('mylist'); setShowProfileMenu(false); setSelectedAnime(null) }}>Min Lista</button>
                      <button onClick={handleSignOut}>Logga ut</button>
                    </div>
                  )}
                </div>
              ) : (
                <button onClick={() => setShowLoginModal(true)} className="btn-login-nav">Logga in</button>
              )}
            </div>
          </div>
        </nav>

        <div className="container" style={{ marginTop: '40px' }}>
          <button className="btn-back" onClick={goHome}>← Tillbaka</button>

          <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '50px', marginTop: '30px' }}>
            <div>
              <img src={selectedAnime.images?.jpg?.image_url} alt={selectedAnime.title} style={{ width: '100%', borderRadius: '12px', boxShadow: '0 0 30px rgba(229, 9, 20, 0.4)' }} />
            </div>

            <div>
              <h1 style={{ fontSize: '3em', marginBottom: '15px' }}>{selectedAnime.title}</h1>
              {selectedAnime.title_english && <p style={{ color: '#aaa', fontSize: '1.3em', marginBottom: '20px' }}>{selectedAnime.title_english}</p>}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px', background: 'rgba(229, 9, 20, 0.1)', padding: '20px', borderRadius: '8px', marginBottom: '30px' }}>
                <div>
                  <p style={{ color: '#999', fontSize: '0.9em', marginBottom: '5px' }}>År</p>
                  <p style={{ fontSize: '1.5em', fontWeight: '800', color: '#ff1744' }}>{selectedAnime.year || 'N/A'}</p>
                </div>
                <div>
                  <p style={{ color: '#999', fontSize: '0.9em', marginBottom: '5px' }}>Avsnitt</p>
                  <p style={{ fontSize: '1.5em', fontWeight: '800', color: '#ff1744' }}>{selectedAnime.episodes || '?'}</p>
                </div>
                <div>
                  <p style={{ color: '#999', fontSize: '0.9em', marginBottom: '5px' }}>Betyg</p>
                  <p style={{ fontSize: '1.5em', fontWeight: '800', color: '#ff1744' }}>⭐ {selectedAnime.score}</p>
                </div>
                <div>
                  <p style={{ color: '#999', fontSize: '0.9em', marginBottom: '5px' }}>Typ</p>
                  <p style={{ fontSize: '1.5em', fontWeight: '800', color: '#ff1744' }}>{selectedAnime.type || 'N/A'}</p>
                </div>
              </div>

              <h3 style={{ fontSize: '1.3em', marginBottom: '15px', color: '#fff' }}>Beskrivning</h3>
              <p style={{ color: '#ddd', lineHeight: '1.8', marginBottom: '30px' }}>{selectedAnime.synopsis || 'Ingen beskrivning'}</p>

              {details?.genres?.length > 0 && (
                <div style={{ marginBottom: '25px' }}>
                  <h3 style={{ marginBottom: '10px', color: '#ff1744' }}>Genrer</h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {details.genres.map((g) => (
                      <span key={g.mal_id} style={{ background: 'rgba(229, 9, 20, 0.2)', padding: '6px 12px', borderRadius: '6px', fontSize: '0.9em', border: '1px solid rgba(229, 9, 20, 0.5)' }}>{g.name}</span>
                    ))}
                  </div>
                </div>
              )}

              {user ? (
                <div style={{ marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {userAnime ? (
                    <>
                      <select value={userAnime.status} onChange={(e) => updateStatus(userAnime.id, e.target.value)} style={{ padding: '10px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>
                        <option value="plan_to_watch">Plan to Watch</option>
                        <option value="watching">Watching</option>
                        <option value="completed">Completed</option>
                        <option value="on_hold">On Hold</option>
                        <option value="dropped">Dropped</option>
                      </select>
                      <input type="number" min="0" value={userAnime.episodes_watched || 0} onChange={(e) => updateEpisodesWatched(userAnime.id, parseInt(e.target.value) || 0)} placeholder="Avsnitt sett" style={{ padding: '10px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff' }} />
                      <select value={userAnime.rating || ''} onChange={(e) => updateRating(userAnime.id, parseInt(e.target.value) || null)} style={{ padding: '10px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff', cursor: 'pointer' }}>
                        <option value="">Välj betyg...</option>
                        {[1,2,3,4,5,6,7,8,9,10].map((n) => (<option key={n} value={n}>{n}/10</option>))}
                      </select>
                      <button onClick={() => removeAnime(userAnime.id)} style={{ padding: '12px', background: '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>Ta bort från lista</button>
                    </>
                  ) : (
                    <button onClick={() => addAnimeFromAPI(selectedAnime)} style={{ padding: '16px', background: 'linear-gradient(135deg, #e50914, #ff1744)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '1.05em' }}>➕ Lägg till i watchlista</button>
                  )}
                </div>
              ) : (
                <button onClick={() => setShowLoginModal(true)} style={{ marginTop: '30px', padding: '16px', background: 'linear-gradient(135deg, #e50914, #ff1744)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '1.05em', width: '100%' }}>Logga in för att lägga till</button>
              )}
            </div>
          </div>
        </div>

        {showLoginModal && (
          <div className="modal-overlay" onClick={closeAuthModal}>
            <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={closeAuthModal}>×</button>
              <div className="auth-form-container">
                {authMode === 'login' ? (
                  <>
                    <div className="auth-header">
                      <h2>Logga in</h2>
                      <p>Till ditt AnimeVerse konto</p>
                    </div>
                    <form onSubmit={handleSignIn} className="auth-form">
                      <div className="form-field">
                        <label>E-mail</label>
                        <input type="email" placeholder="din@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                      </div>
                      <div className="form-field">
                        <label>Lösenord</label>
                        <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                      </div>
                      <button type="submit" className="btn-auth-primary">Logga in</button>
                    </form>
                    <div className="auth-divider">eller</div>
                    <button onClick={() => setAuthMode('register')} className="btn-auth-secondary">Skapa konto</button>
                  </>
                ) : (
                  <>
                    <div className="auth-header">
                      <h2>Registrera konto</h2>
                      <p>Börja din anime-resa</p>
                    </div>
                    <form onSubmit={handleSignUp} className="auth-form">
                      <div className="form-field">
                        <label>E-mail</label>
                        <input type="email" placeholder="din@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                      </div>
                      <div className="form-field">
                        <label>Lösenord (min 6 tecken)</label>
                        <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                      </div>
                      <button type="submit" className="btn-auth-primary">Registrera</button>
                    </form>
                    <div className="auth-divider">eller</div>
                    <button onClick={() => setAuthMode('login')} className="btn-auth-secondary">Logga in istället</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ===== MAIN PAGE =====
  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-container">
          <div className="navbar-left">
            <h1 className="logo" onClick={goHome} style={{ cursor: 'pointer' }}>🎬 AnimeVerse</h1>
          </div>
          <div className="navbar-center">
            <div className="navbar-nav">
              <button className={`nav-link ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>Home</button>
              <button className={`nav-link ${activeTab === 'series' ? 'active' : ''}`} onClick={() => setActiveTab('series')}>Series</button>
              <button className={`nav-link ${activeTab === 'movies' ? 'active' : ''}`} onClick={() => setActiveTab('movies')}>Movies</button>
            </div>
          </div>
          <div className="navbar-right">
            <div className="navbar-search">
              <input type="text" placeholder="Sök anime..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); searchAnime(e.target.value) }} className="search-bar" />
              {searching && <div className="spinner-small"></div>}
            </div>
            {user ? (
              <div className="profile-menu">
                <button className="profile-btn" onClick={() => setShowProfileMenu(!showProfileMenu)}>
                  <img src={userProfile?.avatar_url} alt="Profile" className="profile-pic" />
                </button>
                {showProfileMenu && (
                  <div className="profile-dropdown">
                    <p>{userProfile?.username}</p>
                    <button onClick={() => { setActiveTab('mylist'); setShowProfileMenu(false) }}>Min Lista</button>
                    <button onClick={handleSignOut}>Logga ut</button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => setShowLoginModal(true)} className="btn-login-nav">Logga in</button>
            )}
          </div>
        </div>
      </nav>

      <div className="main-content">
        {activeTab === 'home' && (
          <div>
            {searchQuery && searchResults.length > 0 && (
              <div className="container">
                <h2 style={{ marginBottom: '30px' }}>🔍 Sökresultat: "{searchQuery}"</h2>
                <div className="anime-grid-large">
                  {searchResults.map((anime) => (
                    <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                      <div className="anime-image">
                        <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                        <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                      </div>
                      <div className="anime-card-info">
                        <h3>{anime.title}</h3>
                        <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!searchQuery && (
              <>
                {trendingAnime.length > 0 && (
                  <div className="hero-featured">
                    <div className="hero-bg" style={{ backgroundImage: `url(${trendingAnime[0]?.images?.jpg?.large_image_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                      <div className="hero-overlay"></div>
                    </div>
                    <div className="hero-content">
                      <div className="hero-left">
                        <div className="hero-poster">
                          <img src={trendingAnime[0]?.images?.jpg?.image_url} alt={trendingAnime[0]?.title} />
                        </div>
                        <div className="hero-info">
                          <h1>{trendingAnime[0]?.title}</h1>
                          <p className="hero-subtitle">{trendingAnime[0]?.title_english}</p>
                          <div className="hero-stats-row">
                            <div className="stat-item">
                              <span className="label">Betyg</span>
                              <span className="value">⭐ {trendingAnime[0]?.score}</span>
                            </div>
                            <div className="stat-item">
                              <span className="label">Avsnitt</span>
                              <span className="value">{trendingAnime[0]?.episodes || '?'}</span>
                            </div>
                            <div className="stat-item">
                              <span className="label">År</span>
                              <span className="value">{trendingAnime[0]?.year}</span>
                            </div>
                          </div>
                          <p className="hero-description">{trendingAnime[0]?.synopsis?.substring(0, 200)}...</p>
                          <div className="hero-buttons">
                            <button className="btn-play" onClick={async () => { const details = await fetchAnimeDetails(trendingAnime[0]?.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(trendingAnime[0]) }}>▶ Se mer</button>
                            <button className="btn-info" onClick={async () => { const details = await fetchAnimeDetails(trendingAnime[0]?.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(trendingAnime[0]) }}>ℹ Info</button>
                          </div>
                        </div>
                      </div>
                      <div className="hero-right">
                        <h3>🔥 TRENDING NU</h3>
                        <div className="hero-recommendations">
                          {trendingAnime.slice(1, 5).map((anime) => (
                            <div key={anime.mal_id} className="hero-rec-item" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                              <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                              <div className="rec-info">
                                <p className="rec-title">{anime.title}</p>
                                <p className="rec-rating">⭐ {anime.score}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="container">
                  <h2 className="section-title">🔥 Trending Just Nu</h2>
                  <div className="anime-grid-large">
                    {trendingAnime.map((anime) => (
                      <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                        <div className="anime-image">
                          <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                          <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                        </div>
                        <div className="anime-card-info">
                          <h3>{anime.title}</h3>
                          <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="container">
                  <h2 className="section-title">👑 Mest Populära</h2>
                  <div className="anime-grid-large">
                    {popularAnime.map((anime) => (
                      <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                        <div className="anime-image">
                          <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                          <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                        </div>
                        <div className="anime-card-info">
                          <h3>{anime.title}</h3>
                          <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {Object.entries(genreAnime).map(([genre, animes]) => (
                  animes.length > 0 && (
                    <div key={genre} className="container">
                      <div className="genre-header">
                        <h2 className="section-title">{genre}</h2>
                        <button className="expand-btn" onClick={() => toggleGenreExpand(genre)}>{expandedGenres[genre] ? 'Dölj' : 'Visa alla'}</button>
                      </div>
                      <div className={`anime-grid-large ${expandedGenres[genre] ? 'expanded' : 'collapsed'}`}>
                        {(expandedGenres[genre] ? animes : animes.slice(0, 6)).map((anime) => (
                          <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                            <div className="anime-image">
                              <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                              <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                            </div>
                            <div className="anime-card-info">
                              <h3>{anime.title}</h3>
                              <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                ))}
              </>
            )}
          </div>
        )}

        {activeTab === 'series' && (
          <div className="container">
            <h1>📺 Anime Serier</h1>
            {seriesAnime.length === 0 ? <p style={{ textAlign: 'center', color: '#aaa', padding: '50px' }}>Laddar...</p> : (
              <div className="anime-grid-large">
                {seriesAnime.map((anime) => (
                  <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                    <div className="anime-image">
                      <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                      <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                    </div>
                    <div className="anime-card-info">
                      <h3>{anime.title}</h3>
                      <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'movies' && (
          <div className="container">
            <h1>🎬 Anime Filmer</h1>
            {moviesAnime.length === 0 ? <p style={{ textAlign: 'center', color: '#aaa', padding: '50px' }}>Laddar...</p> : (
              <div className="anime-grid-large">
                {moviesAnime.map((anime) => (
                  <div key={anime.mal_id} className="anime-card" onClick={async () => { const details = await fetchAnimeDetails(anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(anime) }}>
                    <div className="anime-image">
                      <img src={anime.images?.jpg?.image_url} alt={anime.title} />
                      <div className="card-overlay"><button className="btn-view">Se mer</button></div>
                    </div>
                    <div className="anime-card-info">
                      <h3>{anime.title}</h3>
                      <div className="anime-meta"><span className="score">⭐ {anime.score}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'mylist' && user && (
          <div className="container">
            <h1>📝 Min Anime Lista ({animeList.length})</h1>
            {animeList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                <p style={{ fontSize: '1.2em', color: '#aaa', marginBottom: '20px' }}>Du har inte lagt till några anime än</p>
                <button onClick={() => setActiveTab('home')} style={{ padding: '12px 30px', background: 'linear-gradient(135deg, #e50914, #ff1744)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700' }}>Utforska animes</button>
              </div>
            ) : (
              <div className="anime-grid-large">
                {animeList.map((item) => (
                  <div key={item.id} style={{ background: '#1a1a2e', borderRadius: '10px', overflow: 'hidden', border: '1px solid #333' }}>
                    <div className="anime-image">
                      <img src={item.anime.image_url} alt={item.anime.title} onClick={async () => { const details = await fetchAnimeDetails(item.anime.mal_id); setSelectedAnimeDetails(details); setSelectedAnime(item.anime) }} style={{ cursor: 'pointer' }} />
                    </div>
                    <div style={{ padding: '15px' }}>
                      <h3 style={{ marginBottom: '15px' }}>{item.anime.title}</h3>
                      <select value={item.status} onChange={(e) => updateStatus(item.id, e.target.value)} style={{ width: '100%', padding: '8px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff', marginBottom: '10px', cursor: 'pointer' }}>
                        <option value="plan_to_watch">Plan to Watch</option>
                        <option value="watching">Watching</option>
                        <option value="completed">Completed</option>
                        <option value="on_hold">On Hold</option>
                        <option value="dropped">Dropped</option>
                      </select>
                      <input type="number" min="0" value={item.episodes_watched || 0} onChange={(e) => updateEpisodesWatched(item.id, parseInt(e.target.value) || 0)} placeholder="Avsnitt" style={{ width: '100%', padding: '8px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff', marginBottom: '10px' }} />
                      <select value={item.rating || ''} onChange={(e) => updateRating(item.id, parseInt(e.target.value) || null)} style={{ width: '100%', padding: '8px', background: '#2d2d2d', border: '1px solid #444', borderRadius: '6px', color: '#fff', marginBottom: '10px', cursor: 'pointer' }}>
                        <option value="">Betyg...</option>
                        {[1,2,3,4,5,6,7,8,9,10].map((n) => (<option key={n} value={n}>{n}/10</option>))}
                      </select>
                      <button onClick={() => removeAnime(item.id)} style={{ width: '100%', padding: '10px', background: '#e50914', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>Ta bort</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showLoginModal && (
        <div className="modal-overlay" onClick={closeAuthModal}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeAuthModal}>×</button>
            <div className="auth-form-container">
              {authMode === 'login' ? (
                <>
                  <div className="auth-header">
                    <h2>Logga in</h2>
                    <p>Till ditt AnimeVerse konto</p>
                  </div>
                  <form onSubmit={handleSignIn} className="auth-form">
                    <div className="form-field">
                      <label>E-mail</label>
                      <input type="email" placeholder="din@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-field">
                      <label>Lösenord</label>
                      <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn-auth-primary">Logga in</button>
                  </form>
                  <div className="auth-divider">eller</div>
                  <button onClick={() => setAuthMode('register')} className="btn-auth-secondary">Skapa konto</button>
                </>
              ) : (
                <>
                  <div className="auth-header">
                    <h2>Registrera konto</h2>
                    <p>Börja din anime-resa</p>
                  </div>
                  <form onSubmit={handleSignUp} className="auth-form">
                    <div className="form-field">
                      <label>E-mail</label>
                      <input type="email" placeholder="din@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-field">
                      <label>Lösenord (min 6 tecken)</label>
                      <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    <button type="submit" className="btn-auth-primary">Registrera</button>
                  </form>
                  <div className="auth-divider">eller</div>
                  <button onClick={() => setAuthMode('login')} className="btn-auth-secondary">Logga in istället</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App