import React, { useState, useEffect } from 'react';
import api from './api/api';

export default function App() {
  const [screen, setScreen] = useState('initial');
  const [currentUser, setCurrentUser] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [providers, setProviders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [currentRequest, setCurrentRequest] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [providerForm, setProviderForm] = useState({ username: '', email: '', password: '', passwordConfirm: '', location: '', skills: '' });
  const [requesterForm, setRequesterForm] = useState({ username: '', email: '', password: '', passwordConfirm: '', location: '' });
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [editProfileForm, setEditProfileForm] = useState({ availability: [], rate: 0 });
  const [chatInput, setChatInput] = useState('');
  const [ratingForm, setRatingForm] = useState({ stars: '5', comment: '' });

  const validateEmail = (email) => /^[a-z][a-z0-9]*@gmail\.com$/.test(email);
  const validatePassword = (password) => /^\d{6}$/.test(password);

  useEffect(() => {
    if (currentUser) {
      loadRequests();
      if (currentUser.type === 'requester') loadProviders();
    }
  }, [currentUser]);

  // Auto-refresh chat messages every 3 seconds when in chat
  useEffect(() => {
    let interval;
    if (screen === 'chat' && currentRequest) {
      interval = setInterval(() => {
        loadChatMessages();
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [screen, currentRequest]);

  const loadProviders = async () => {
    try {
      const data = await api.getProviders(searchTerm);
      setProviders(data);
    } catch (error) {
      console.error('Error loading providers:', error);
    }
  };

  const loadRequests = async () => {
    try {
      const data = await api.getRequests();
      setRequests(data);
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const loadChatMessages = async () => {
    if (currentRequest) {
      try {
        const data = await api.getMessages(currentRequest._id);
        setChatMessages(data.messages || []);
      } catch (error) {
        console.error('Error loading messages:', error);
      }
    }
  };

  const handleProviderSignup = async (e) => {
    e.preventDefault();
    if (providerForm.password !== providerForm.passwordConfirm) {
      setFormErrors({ provider: 'Passwords do not match' });
      return;
    }
    if (!validateEmail(providerForm.email)) {
      setFormErrors({ provider: 'Email must begin with a small letter, contain @gmail.com, and have a number' });
      return;
    }
    if (!validatePassword(providerForm.password)) {
      setFormErrors({ provider: 'Password must be a 6-digit number' });
      return;
    }
    try {
      await api.signup({ ...providerForm, skills: providerForm.skills.split(',').map(s => s.trim()), type: 'provider' });
      setScreen('success');
      setFormErrors({});
    } catch (error) {
      setFormErrors({ provider: error.message });
    }
  };

  const handleRequesterSignup = async (e) => {
    e.preventDefault();
    if (requesterForm.password !== requesterForm.passwordConfirm) {
      setFormErrors({ requester: 'Passwords do not match' });
      return;
    }
    if (!validateEmail(requesterForm.email)) {
      setFormErrors({ requester: 'Email must begin with a small letter, contain @gmail.com, and have a number' });
      return;
    }
    if (!validatePassword(requesterForm.password)) {
      setFormErrors({ requester: 'Password must be a 6-digit number' });
      return;
    }
    try {
      await api.signup({ ...requesterForm, type: 'requester' });
      setScreen('success');
      setFormErrors({});
    } catch (error) {
      setFormErrors({ requester: error.message });
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const data = await api.login(loginForm);
      sessionStorage.setItem('token', data.token);
      setCurrentUser(data.user);
      setScreen(data.user.type === 'provider' ? 'provider-dashboard' : 'requester-dashboard');
      setFormErrors({});
    } catch (error) {
      setFormErrors({ login: 'Invalid username or password' });
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    setCurrentUser(null);
    setScreen('initial');
  };

  const handleRequestHelp = async (provider) => {
    const skill = prompt(`What skill do you need help with?\n\nAvailable skills from ${provider.username}:\n${provider.skills.join(', ')}`);
    if (skill) {
      try {
        await api.createRequest({ skill, providerUsername: provider.username });
        alert('Help request sent successfully! The provider will review your request.');
        loadRequests();
      } catch (error) {
        alert('Error sending request: ' + error.message);
      }
    }
  };

  const handleUpdateRequest = async (requestId, status) => {
    try {
      await api.updateRequest(requestId, { status });
      loadRequests();
      if (status === 'approved') {
        alert('Request approved! You can now start teaching through chat.');
      }
    } catch (error) {
      alert('Error updating request: ' + error.message);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const data = await api.updateProfile(editProfileForm);
      setCurrentUser(data.user);
      setScreen('provider-dashboard');
      alert('Profile updated successfully!');
    } catch (error) {
      alert('Error updating profile: ' + error.message);
    }
  };

  const openChat = async (request) => {
    setCurrentRequest(request);
    setScreen('chat');
    try {
      const data = await api.getMessages(request._id);
      setChatMessages(data.messages || []);
    } catch (error) {
      console.error('Error loading messages:', error);
      setChatMessages([]);
    }
  };

  const handleSendMessage = async () => {
    if (chatInput.trim()) {
      try {
        await api.sendMessage(currentRequest._id, chatInput);
        const data = await api.getMessages(currentRequest._id);
        setChatMessages(data.messages || []);
        setChatInput('');
      } catch (error) {
        alert('Error sending message: ' + error.message);
      }
    }
  };

  const handleCompleteSession = async () => {
    if (window.confirm('Mark this teaching session as complete?')) {
      try {
        await api.updateRequest(currentRequest._id, { status: 'completed' });
        alert('Session marked as complete! Please rate the provider.');
        setScreen('rating');
      } catch (error) {
        alert('Error completing session: ' + error.message);
      }
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    try {
      await api.createRating({
        providerUsername: currentRequest.providerUsername,
        requestId: currentRequest._id,
        rating: ratingForm.stars,
        comment: ratingForm.comment,
      });
      alert('Thank you for your rating! This helps other users find great providers.');
      setScreen('requester-dashboard');
      setRatingForm({ stars: '5', comment: '' });
      loadRequests();
    } catch (error) {
      alert('Error submitting rating: ' + error.message);
    }
  };

  return (
    <div className="container">
      {screen === 'initial' && (
        <div style={{ textAlign: 'center', marginTop: '100px' }}>
          <h2>Welcome to Community Help</h2>
          <p>Connect with skilled individuals in your community</p>
          <div style={{ marginTop: '50px' }}>
            <button onClick={() => setScreen('login')}>Log In</button>
            <button onClick={() => setScreen('signup-type')}>Sign Up</button>
          </div>
        </div>
      )}

      {screen === 'signup-type' && (
        <div>
          <div className="header">
            <h1>Create Account</h1>
            <button onClick={() => setScreen('initial')}>Back</button>
          </div>
          <div style={{ textAlign: 'center', marginTop: '100px' }}>
            <h2>Select Account Type</h2>
            <div style={{ marginTop: '50px' }}>
              <button onClick={() => setScreen('provider-signup')}>Service Provider (Teacher)</button>
              <button onClick={() => setScreen('requester-signup')}>Help Requester (Learner)</button>
            </div>
          </div>
        </div>
      )}

      {screen === 'provider-signup' && (
        <div>
          <div className="header">
            <h1>Provider Registration</h1>
            <button onClick={() => setScreen('signup-type')}>Back</button>
          </div>
          <div className="card" style={{ maxWidth: '500px', margin: '50px auto' }}>
            <div>
              <label>Username:</label>
              <input type="text" value={providerForm.username} onChange={(e) => setProviderForm({...providerForm, username: e.target.value})} />
              <label>Email:</label>
              <input type="email" value={providerForm.email} onChange={(e) => setProviderForm({...providerForm, email: e.target.value})} />
              <label>Password:</label>
              <input type="password" value={providerForm.password} onChange={(e) => setProviderForm({...providerForm, password: e.target.value})} />
              <label>Re-enter Password:</label>
              <input type="password" value={providerForm.passwordConfirm} onChange={(e) => setProviderForm({...providerForm, passwordConfirm: e.target.value})} />
              <label>Location:</label>
              <input type="text" value={providerForm.location} onChange={(e) => setProviderForm({...providerForm, location: e.target.value})} />
              <label>Skills (comma separated):</label>
              <input type="text" value={providerForm.skills} onChange={(e) => setProviderForm({...providerForm, skills: e.target.value})} placeholder="e.g., programming, math, cooking" />
              {formErrors.provider && <div className="error">{formErrors.provider}</div>}
              <button onClick={handleProviderSignup}>Submit</button>
            </div>
          </div>
        </div>
      )}

      {screen === 'requester-signup' && (
        <div>
          <div className="header">
            <h1>Requester Registration</h1>
            <button onClick={() => setScreen('signup-type')}>Back</button>
          </div>
          <div className="card" style={{ maxWidth: '500px', margin: '50px auto' }}>
            <div>
              <label>Username:</label>
              <input type="text" value={requesterForm.username} onChange={(e) => setRequesterForm({...requesterForm, username: e.target.value})} />
              <label>Email:</label>
              <input type="email" value={requesterForm.email} onChange={(e) => setRequesterForm({...requesterForm, email: e.target.value})} />
              <label>Password:</label>
              <input type="password" value={requesterForm.password} onChange={(e) => setRequesterForm({...requesterForm, password: e.target.value})} />
              <label>Re-enter Password:</label>
              <input type="password" value={requesterForm.passwordConfirm} onChange={(e) => setRequesterForm({...requesterForm, passwordConfirm: e.target.value})} />
              <label>Location:</label>
              <input type="text" value={requesterForm.location} onChange={(e) => setRequesterForm({...requesterForm, location: e.target.value})} />
              {formErrors.requester && <div className="error">{formErrors.requester}</div>}
              <button onClick={handleRequesterSignup}>Submit</button>
            </div>
          </div>
        </div>
      )}

      {screen === 'login' && (
        <div>
          <div className="header">
            <h1>Log In</h1>
            <button onClick={() => setScreen('initial')}>Back</button>
          </div>
          <div className="card" style={{ maxWidth: '500px', margin: '50px auto' }}>
            <label>Username:</label>
            <input type="text" value={loginForm.username} onChange={(e) => setLoginForm({...loginForm, username: e.target.value})} />
            <label>Password:</label>
            <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({...loginForm, password: e.target.value})} />
            <div style={{ textAlign: 'right', margin: '10px 0' }}>
              <a href="#" style={{ color: '#FA00FF' }}>Forgot Password?</a>
            </div>
            {formErrors.login && <div className="error">{formErrors.login}</div>}
            <button onClick={handleLogin}>Log In</button>
          </div>
        </div>
      )}

      {screen === 'success' && (
        <div style={{ textAlign: 'center', marginTop: '100px' }}>
          <h2>Account Successfully Created!</h2>
          <p>You can now log in to your account.</p>
          <button onClick={() => setScreen('login')}>Go to Login</button>
        </div>
      )}

      {screen === 'provider-dashboard' && (() => {
        const myRequests = requests.filter(r => r.providerUsername === currentUser?.username);
        const pendingNotifications = myRequests.filter(r => r.status === 'pending');
        const activeRequests = myRequests.filter(r => r.status === 'approved');
        const completedRequests = myRequests.filter(r => r.status === 'completed');
        
        return (
          <div>
            <div className="header">
              <h1>Provider Dashboard - Teaching Hub</h1>
              <button onClick={handleLogout}>Logout</button>
            </div>
            <div className="dashboard">
              <div className="sidebar">
                <div className="card profile">
                  <h3>My Profile</h3>
                  <p>Username: {currentUser?.username}</p>
                  <p>Location: {currentUser?.location}</p>
                  <p>Skills: {currentUser?.skills?.join(', ')}</p>
                  <p>Rating: {currentUser?.rating || 'No ratings yet'} <span className="rating">{'★'.repeat(Math.round(currentUser?.rating || 0))}</span></p>
                  <p>Sessions Completed: {completedRequests.length}</p>
                  <button onClick={() => { setEditProfileForm({ availability: currentUser?.availability || [], rate: currentUser?.rate || 0 }); setScreen('edit-profile'); }}>Edit Profile</button>
                </div>
                <div className="card">
                  <h3>Notifications</h3>
                  {pendingNotifications.length === 0 ? <p>No new requests</p> : pendingNotifications.map(req => (
                    <div key={req._id} className="notification">
                      <strong>New Learning Request!</strong><br />
                      {req.requesterUsername} wants to learn: {req.skill}
                    </div>
                  ))}
                </div>
              </div>
              <div className="main-content">
                <div className="card">
                  <h3>Learning Requests</h3>
                  {myRequests.length === 0 ? <p>No requests yet. Students will request to learn from you.</p> : myRequests.map(req => (
                    <div key={req._id} className="request-item">
                      <div>
                        <strong>Skill: {req.skill}</strong><br />
                        Student: {req.requesterUsername}<br />
                        <small>Status: <span style={{ color: req.status === 'approved' ? '#00ff00' : req.status === 'completed' ? '#0099ff' : '#ffaa00' }}>{req.status}</span></small>
                      </div>
                      <div className="request-actions">
                        {req.status === 'pending' && (
                          <>
                            <button onClick={() => handleUpdateRequest(req._id, 'approved')}>Accept & Start Teaching</button>
                            <button onClick={() => handleUpdateRequest(req._id, 'rejected')}>Decline</button>
                          </>
                        )}
                        {req.status === 'approved' && (
                          <button onClick={() => openChat(req)}>Continue Teaching</button>
                        )}
                        {req.status === 'completed' && (
                          <button disabled style={{ opacity: 0.6 }}>Session Complete</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {screen === 'requester-dashboard' && (() => {
        const myRequests = requests.filter(r => r.requesterUsername === currentUser?.username);
        const activeRequests = myRequests.filter(r => r.status === 'approved');
        const completedRequests = myRequests.filter(r => r.status === 'completed');
        
        return (
          <div>
            <div className="header">
              <h1>Requester Dashboard - Learning Hub</h1>
              <button onClick={handleLogout}>Logout</button>
            </div>
            <div className="dashboard">
              <div className="sidebar">
                <div className="card">
                  <h3>My Learning Progress</h3>
                  <p>Active Sessions: {activeRequests.length}</p>
                  <p>Completed Sessions: {completedRequests.length}</p>
                  <div style={{ marginTop: '15px', borderTop: '1px solid #FA00FF', paddingTop: '15px' }}>
                    <h4>Notifications</h4>
                    {myRequests.length === 0 ? <p>Search for teachers and request to learn!</p> : myRequests.map(req => (
                      <div key={req._id} className="notification">
                        {req.status === 'approved' && (
                          <>
                            <p><strong>Session Active!</strong><br />Learning {req.skill} with {req.providerUsername}</p>
                            <button onClick={() => openChat(req)}>Continue Learning</button>
                            <button onClick={() => { setCurrentRequest(req); setScreen('rating'); }}>Complete & Rate</button>
                          </>
                        )}
                        {req.status === 'rejected' && (
                          <p><strong>Request Declined</strong><br />Your request for {req.skill} was not accepted by {req.providerUsername}</p>
                        )}
                        {req.status === 'pending' && (
                          <p><strong>Waiting for Response</strong><br />Your request for {req.skill} is pending with {req.providerUsername}</p>
                        )}
                        {req.status === 'completed' && (
                          <p><strong>Session Complete!</strong><br />You completed learning {req.skill} from {req.providerUsername}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="main-content">
                <div className="search-box">
                  <input type="text" placeholder="Search for skills to learn (e.g., programming, math, cooking)..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && loadProviders()} />
                  <button onClick={loadProviders}>Search Teachers</button>
                </div>
                <div className="provider-list">
                  {providers.length === 0 ? <p>No teachers found. Try searching for specific skills!</p> : providers.map(provider => (
                    <div key={provider._id} className="card provider-card">
                      <h3>{provider.username}</h3>
                      <p><strong>Location:</strong> {provider.location}</p>
                      <p><strong>Teaches:</strong> {provider.skills?.map(s => <span key={s} className="skill-tag">{s}</span>)}</p>
                      <p><strong>Rating:</strong> {provider.rating || 'New teacher'} <span className="rating">{'★'.repeat(Math.round(provider.rating || 0))}</span></p>
                      <p><strong>Rate:</strong> ${provider.rate || 0}/hour</p>
                      <p><strong>Available:</strong> {provider.availability?.join(', ') || 'Contact for availability'}</p>
                      <button onClick={() => handleRequestHelp(provider)}>Request to Learn</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {screen === 'edit-profile' && (
        <div>
          <div className="header">
            <h1>Edit Profile</h1>
            <button onClick={() => setScreen('provider-dashboard')}>Close</button>
          </div>
          <div className="card" style={{ maxWidth: '500px', margin: '50px auto' }}>
            <label>Availability:</label>
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
              <label key={day} style={{ display: 'block', marginBottom: '5px' }}>
                <input type="checkbox" value={day} checked={editProfileForm.availability.includes(day)} onChange={(e) => { const newAvail = e.target.checked ? [...editProfileForm.availability, day] : editProfileForm.availability.filter(d => d !== day); setEditProfileForm({...editProfileForm, availability: newAvail}); }} />
                {day}
              </label>
            ))}
            <label>Hourly Rate ($):</label>
            <input type="number" min="0" value={editProfileForm.rate} onChange={(e) => setEditProfileForm({...editProfileForm, rate: e.target.value})} />
            <button onClick={handleUpdateProfile}>Save Changes</button>
          </div>
        </div>
      )}

      {screen === 'chat' && (
        <div>
          <div className="header">
            <h1>Teaching Session: {currentRequest?.skill}</h1>
            <div>
              {currentUser?.type === 'requester' && currentRequest?.status === 'approved' && (
                <button onClick={handleCompleteSession} style={{ marginRight: '10px', backgroundColor: '#00aa00' }}>Complete Session</button>
              )}
              <button onClick={() => setScreen(currentUser?.type === 'provider' ? 'provider-dashboard' : 'requester-dashboard')}>Close</button>
            </div>
          </div>
          <div className="card" style={{ maxWidth: '800px', margin: '20px auto' }}>
            <div style={{ backgroundColor: '#1a1a1a', padding: '15px', borderRadius: '5px', marginBottom: '15px' }}>
              <p><strong>Learning:</strong> {currentRequest?.skill}</p>
              <p><strong>{currentUser?.type === 'provider' ? 'Student' : 'Teacher'}:</strong> {currentUser?.type === 'provider' ? currentRequest?.requesterUsername : currentRequest?.providerUsername}</p>
              <p><strong>Status:</strong> {currentRequest?.status === 'approved' ? 'Active Session' : 'Completed'}</p>
            </div>
            <div className="chat-box">
              {chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#888', marginTop: '50px' }}>
                  <p>No messages yet. {currentUser?.type === 'provider' ? 'Start teaching!' : 'Ask questions to start learning!'}</p>
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`message ${msg.sender === currentUser?.username ? 'sent' : 'received'}`}>
                    <small style={{ opacity: 0.7 }}>{msg.sender}</small><br />
                    {msg.text}
                  </div>
                ))
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="text" placeholder={currentUser?.type === 'provider' ? 'Share your knowledge...' : 'Ask a question...'} value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()} />
              <button onClick={handleSendMessage}>Send</button>
            </div>
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#888' }}>
              {currentUser?.type === 'provider' ? '💡 Tip: Teach clearly and answer questions. Good teaching improves your rating!' : '📚 Tip: Ask questions and practice what you learn. Complete the session when done.'}
            </div>
          </div>
        </div>
      )}

      {screen === 'rating' && (
        <div>
          <div className="header">
            <h1>Rate Your Learning Experience</h1>
            <button onClick={() => setScreen('requester-dashboard')}>Close</button>
          </div>
          <div className="card" style={{ maxWidth: '500px', margin: '50px auto' }}>
            <div style={{ backgroundColor: '#1a1a1a', padding: '15px', borderRadius: '5px', marginBottom: '20px' }}>
              <p><strong>Teacher:</strong> {currentRequest?.providerUsername}</p>
              <p><strong>Skill Learned:</strong> {currentRequest?.skill}</p>
            </div>
            <label>How was your learning experience? (1-5 stars):</label>
            <select value={ratingForm.stars} onChange={(e) => setRatingForm({...ratingForm, stars: e.target.value})}>
              <option value="1">★ - Poor</option>
              <option value="2">★★ - Fair</option>
              <option value="3">★★★ - Good</option>
              <option value="4">★★★★ - Very Good</option>
              <option value="5">★★★★★ - Excellent</option>
            </select>
            <label>Share your experience (optional):</label>
            <textarea rows="4" value={ratingForm.comment} onChange={(e) => setRatingForm({...ratingForm, comment: e.target.value})} placeholder="What did you learn? How was the teaching quality?" />
            <button onClick={handleSubmitRating}>Submit Rating</button>
            <p style={{ fontSize: '12px', color: '#888', marginTop: '10px' }}>Your rating helps other learners find great teachers!</p>
          </div>
        </div>
      )}
    </div>
  );
}