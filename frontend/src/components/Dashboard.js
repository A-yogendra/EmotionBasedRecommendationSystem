import React, { useEffect, useState } from 'react';
import API from '../api';
import EmotionResult from './EmotionResult';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const [history, setHistory] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [emotion, setEmotion] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    API.get('/dashboard')
      .then((res) => {
        const parser = new DOMParser();
        const htmlDoc = parser.parseFromString(res.data, 'text/html');
        const emotionItems = htmlDoc.querySelectorAll('li');
        const emotions = Array.from(emotionItems).map((li) => li.textContent);
        setHistory(emotions);
      });
  }, []);

  const handleDetect = async () => {
    const res = await API.post('/detect_emotion');
    setEmotion(res.data.emotion);
    window.location.reload();  // So that dashboard loads updated data
  };

  const handleLogout = async () => {
    await API.get('/logout');
    navigate('/login');
  };

  const handleCardClick = (module) => {
    navigate(`/${module.toLowerCase()}`);
  };

  const modules = ['Academic', 'Wellness', 'Finance'];

  return (
    <div>
      <h2>Dashboard</h2>
      <button onClick={handleDetect}>Detect Emotion</button>
      {emotion && <EmotionResult emotion={emotion} />}
      
      <h3>Modules</h3>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        {modules.map((module) => (
          <div
            key={module}
            onClick={() => handleCardClick(module)}
            style={{
              padding: '20px',
              border: '1px solid #ccc',
              borderRadius: '8px',
              cursor: 'pointer',
              textAlign: 'center',
              flex: 1,
              backgroundColor: '#f5f5f5',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#e0e0e0')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
          >
            <h4>{module}</h4>
          </div>
        ))}
      </div>

      <h3>Emotion History</h3>
      <ul>
        {history.map((h, i) => (
          <li key={i}>{h}</li>
        ))}
      </ul>
      <button onClick={handleLogout}>Logout</button>
    </div>
  );
}

export default Dashboard;
