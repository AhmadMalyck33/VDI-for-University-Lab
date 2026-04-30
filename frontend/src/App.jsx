import { useState } from 'react';
import './App.css';

function App() {
  const [view, setView] = useState('login'); // 'login', 'signup', 'dashboard'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState('');
  const [desktopUrl, setDesktopUrl] = useState('');

  // 1. Handle Signup
  const handleSignup = async () => {
    try {
      const res = await fetch('http://localhost:5000/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Signup successful! Please login.");
        setView('login');
      } else {
        alert(data);
      }
    } catch (e) { alert("Error connecting to server"); }
  };

  // 2. Handle Login
  const handleLogin = async () => {
    try {
      const res = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      
      if (data.auth) {
        setToken(data.token);
        setView('dashboard');
      } else {
        // Show useful error text instead of [object Object]
        console.warn('Login failed response:', data);
        alert(data.error || data.message || JSON.stringify(data) || "Login failed");
      }
    } catch (e) { alert("Error connecting to server"); }
  };

  // 3. Start Workspace (Now with Token!)
  const startWorkspace = async () => {
    setStatus('Provisioning your Personal Desktop... Please wait 30s...');
    try {
      const res = await fetch('http://localhost:5000/start-workspace', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-access-token': token // Send the security token
        }
      });
      const data = await res.json();
      
      if (data.port) {
        // Wait a bit for the desktop to actually boot
        setTimeout(() => {
            setDesktopUrl(`http://localhost:${data.port}`);
            setStatus('Desktop Ready!');
        }, 5000); 
      } else {
setStatus(`Error: ${data.error || data.message || 'Failed'}`);      }
    } catch (err) {
      console.error(err);
      setStatus('Failed to connect to backend.');
    }
  };

  // --- RENDER THE UI ---
  return (
    <div style={{ padding: '40px', fontFamily: 'Arial', textAlign: 'center' }}>
      <h1>☁️ Cloud VDI System</h1>

      {/* LOGIN VIEW */}
      {view === 'login' && (
        <div className="card">
          <h2>Login</h2>
          <input placeholder="Username" onChange={e => setUsername(e.target.value)} /><br/><br/>
          <input type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} /><br/><br/>
          <button onClick={handleLogin}>Login</button>
          <p>New here? <button className="link-btn" onClick={() => setView('signup')}>Create Account</button></p>
        </div>
      )}

      {/* SIGNUP VIEW */}
      {view === 'signup' && (
        <div className="card">
          <h2>Create Account</h2>
          <input placeholder="Choose Username" onChange={e => setUsername(e.target.value)} /><br/><br/>
          <input type="password" placeholder="Choose Password" onChange={e => setPassword(e.target.value)} /><br/><br/>
          <button onClick={handleSignup}>Sign Up</button>
          <p>Already have an account? <button className="link-btn" onClick={() => setView('login')}>Login</button></p>
        </div>
      )}

      {/* DASHBOARD VIEW */}
      {view === 'dashboard' && (
        <div>
          <h3>Welcome, {username}!</h3>
          <p>Your personal cloud computer is ready.</p>
          
          {!desktopUrl ? (
            <button onClick={startWorkspace} style={{ padding: '15px 30px', fontSize: '18px', cursor: 'pointer', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px' }}>
              🚀 Start My Workspace
            </button>
          ) : (
            <div style={{ marginTop: '20px' }}>
              <a href={desktopUrl} target="_blank" rel="noreferrer" style={{ padding: '15px', background: '#007bff', color: 'white', textDecoration: 'none', borderRadius: '5px' }}>
                Open Desktop in New Tab
              </a>
              <br/><br/>
              <iframe src={desktopUrl} style={{ width: '100%', height: '600px', border: '2px solid #333' }} title="VDI"></iframe>
            </div>
          )}
          
          <p style={{ marginTop: '20px', color: '#666' }}>{status}</p>
          <button onClick={() => { setToken(null); setView('login'); setDesktopUrl(''); }} style={{marginTop: '50px', background: 'red', color: 'white'}}>Logout</button>
        </div>
      )}
    </div>
  );
}

export default App;