'use client';

import { useState, useEffect } from 'react';
import styles from './page.module.css';

const API_BASE = 'http://localhost:3000';

export default function Home() {
  const [artists, setArtists] = useState([]);
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [basket, setBasket] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [studyData, setStudyData] = useState(null);
  const [usedWords, setUsedWords] = useState([]);
  const [noMoreWords, setNoMoreWords] = useState(false);
  
  const [artistSearch, setArtistSearch] = useState('');
  const [songSearch, setSongSearch] = useState('');

  // Settings
  const [wordsCount, setWordsCount] = useState(10);
  const [sentencesCount, setSentencesCount] = useState(5);
  const [temperature, setTemperature] = useState(0.3);

  useEffect(() => {
    fetch(`${API_BASE}/api/artists`)
      .then(res => res.json())
      .then(data => setArtists(data.artists || []))
      .catch(err => console.error(err));
  }, []);

  const handleSelectArtist = (artist) => {
    setSelectedArtist(artist);
    fetch(`${API_BASE}/api/songs?artist=${encodeURIComponent(artist)}&limit=100`)
      .then(res => res.json())
      .then(data => setSongs(data.data || []))
      .catch(err => console.error(err));
  };

  const toggleSongInBasket = (song) => {
    setBasket(prev => {
      if (prev.find(s => s.id === song.id)) {
        return prev.filter(s => s.id !== song.id);
      }
      return [...prev, song];
    });
  };

  const handleGenerate = async (loadMore = false) => {
    if (basket.length === 0) return;
    setIsGenerating(true);
    if (!loadMore) {
        setNoMoreWords(false);
    }
    try {
      const ids = basket.map(s => s.id).join(',');
      let currentUsedWords = usedWords;
      
      if (!loadMore) {
        currentUsedWords = [];
        setUsedWords([]);
      }

      let url = `${API_BASE}/api/generate-sentences?song_ids=${ids}&words_count=${wordsCount}&sentences=${sentencesCount}&temperature=${temperature}`;
      if (currentUsedWords.length > 0) {
        url += `&ignore_words=${encodeURIComponent(currentUsedWords.join(','))}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      
      if (!data.sentences || data.sentences.length === 0) {
        setNoMoreWords(true);
      } else {
        const newWords = data.wordsContext.map(w => w.word);
        setUsedWords(prev => [...prev, ...newWords]);
        
        if (loadMore && studyData) {
          setStudyData({
            ...studyData,
            sentences: [...studyData.sentences, ...data.sentences],
            wordsContext: [...studyData.wordsContext, ...data.wordsContext]
          });
        } else {
          setStudyData(data);
        }
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao gerar lição. Verifique se o backend e o LM Studio estão rodando.');
    }
    setIsGenerating(false);
  };

  return (
    <div className={styles.mainContainer}>
      <div className={styles.dashboard}>
        {/* Coluna 1: Artistas */}
        <div className={styles.column}>
          <h2>Artistas</h2>
          <input 
            type="text" 
            placeholder="Buscar artistas..." 
            className={styles.searchInput}
            value={artistSearch}
            onChange={e => setArtistSearch(e.target.value)}
          />
          {artists.filter(a => a.toLowerCase().includes(artistSearch.toLowerCase())).map(artist => (
            <div 
              key={artist} 
              className={`${styles.listItem} ${selectedArtist === artist ? styles.listItemSelected : ''}`}
              onClick={() => handleSelectArtist(artist)}
            >
              {artist}
            </div>
          ))}
        </div>

        {/* Coluna 2: Músicas do Artista Selecionado */}
        <div className={styles.column}>
          <h2>{selectedArtist ? `Músicas de ${selectedArtist}` : 'Selecione um Artista'}</h2>
          <input 
            type="text" 
            placeholder="Buscar músicas..." 
            className={styles.searchInput}
            value={songSearch}
            onChange={e => setSongSearch(e.target.value)}
            disabled={!selectedArtist}
          />
          {songs.filter(s => s.title.toLowerCase().includes(songSearch.toLowerCase())).map(song => {
            const inBasket = basket.find(s => s.id === song.id);
            return (
              <div key={song.id} className={styles.listItem}>
                <span>{song.title}</span>
                <button 
                  className={inBasket ? styles.removeButton : styles.addButton}
                  onClick={() => toggleSongInBasket(song)}
                >
                  {inBasket ? 'Remover' : 'Adicionar'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Coluna 3: Minha Playlist e Configurações */}
        <div className={styles.column}>
          <div className={styles.settingsContainer}>
            <h3>Configurações</h3>
            <div className={styles.settingRow}>
              <span>Qtd. de Palavras (Alvo):</span>
              <input type="number" min="1" max="50" value={wordsCount} onChange={e => setWordsCount(e.target.value)} />
            </div>
            <div className={styles.settingRow}>
              <span>Qtd. de Frases (Geradas):</span>
              <input type="number" min="1" max="20" value={sentencesCount} onChange={e => setSentencesCount(e.target.value)} />
            </div>
            <div className={styles.settingRow}>
              <span>Criatividade (Temp):</span>
              <input type="number" min="0" max="1" step="0.1" value={temperature} onChange={e => setTemperature(e.target.value)} />
            </div>
          </div>

          <h2>Minha Playlist de Estudo</h2>
          {basket.length === 0 ? (
            <p style={{color: '#aaa'}}>Adicione músicas para gerar uma lição.</p>
          ) : (
            basket.map(song => (
              <div key={song.id} className={styles.listItem}>
                <span>{song.title} - {song.artist}</span>
                <button className={styles.removeButton} onClick={() => toggleSongInBasket(song)}>X</button>
              </div>
            ))
          )}
          
          <button 
            className={styles.generateBtn} 
            disabled={basket.length === 0 || isGenerating}
            onClick={() => handleGenerate(false)}
          >
            {isGenerating ? 'Gerando...' : 'Gerar Lição de Inglês'}
          </button>
        </div>
      </div>

      {/* Modal de Gamificação (Study Mode) */}
      {studyData && (
        <StudyMode 
          data={studyData} 
          onClose={() => setStudyData(null)} 
          onGenerateMore={() => handleGenerate(true)}
          isGenerating={isGenerating}
          noMoreWords={noMoreWords}
        />
      )}
    </div>
  );
}

function StudyMode({ data, onClose, onGenerateMore, isGenerating, noMoreWords }) {
  // Parse sentences to replace **word** with clickable elements
  const parseSentence = (sentenceText) => {
    const parts = sentenceText.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        const word = part.slice(2, -2);
        return <Keyword key={index} word={word} wordsContext={data.wordsContext} />;
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div className={styles.studyMode}>
      <div className={styles.studyHeader}>
        <h1 style={{ fontSize: '2.5rem', margin: 0, color: '#43e97b' }}>Modo de Estudo</h1>
        <button className={styles.closeBtn} onClick={onClose}>Finalizar Estudo</button>
      </div>

      <div className={styles.cardContainer}>
        {data.sentences && data.sentences.map((item, idx) => (
          <StudyCard 
            key={idx} 
            item={item} 
            parseSentence={parseSentence} 
          />
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: '40px' }}>
        {noMoreWords ? (
          <p style={{ color: '#e94560', fontWeight: 'bold' }}>Não foi possível buscar mais palavras novas nestas músicas.</p>
        ) : (
          <button 
            className={styles.generateBtn}
            onClick={onGenerateMore}
            disabled={isGenerating}
          >
            {isGenerating ? 'Gerando...' : 'Gerar Mais Sentenças'}
          </button>
        )}
      </div>

      <div className={styles.statsSection}>
        <h3>Importância do Vocabulário</h3>
        <p>Ranking baseado em quantas vezes estas palavras aparecem em toda a nossa base de músicas:</p>
        <div className={styles.statsGrid}>
          {data.wordsContext.map((w, i) => (
            <div key={`${w.word}-${i}`} className={styles.statBadge}>
              <span className={styles.statWord}>{w.word}</span>
              <span className={styles.statCount}>{w.globalCount}x</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StudyCard({ item, parseSentence }) {
  const [showTranslation, setShowTranslation] = useState(false);

  return (
    <div className={styles.card}>
      <div className={styles.englishSentence}>
        {parseSentence(item.english_sentence)}
      </div>
      <div 
        className={styles.translationBox} 
        onClick={() => setShowTranslation(!showTranslation)}
      >
        {showTranslation ? item.portuguese_translation : 'Toque para revelar a tradução'}
      </div>
    </div>
  );
}

function Keyword({ word, wordsContext }) {
  const [showContext, setShowContext] = useState(false);

  const contextData = wordsContext?.find(
    c => c.word.toLowerCase() === word.toLowerCase()
  );

  const parseBold = (text) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} style={{ color: '#fff', fontWeight: 900 }}>{part.slice(2, -2)}</strong>;
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <span 
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => setShowContext(true)}
      onMouseLeave={() => setShowContext(false)}
    >
      <button 
        className={`${styles.keywordBtn} ${showContext ? styles.active : ''}`}
      >
        {word}
      </button>

      {showContext && contextData && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'max-content',
          maxWidth: '250px',
          zIndex: 100
        }}>
          <div className={styles.contextBox}>
            <div className={styles.contextVerse}>"{parseBold(contextData.originalVerse)}"</div>
            <div className={styles.contextSong}>— {contextData.songTitle}</div>
          </div>
        </div>
      )}
    </span>
  );
}
