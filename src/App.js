import React, { useState, useEffect } from 'react';
import './styles.css';

function App() {
  const [activeTab, setActiveTab] = useState('wiki');
  const [notes, setNotes] = useState([]);
  const [networkStatus, setNetworkStatus] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [logs, setLogs] = useState([]);

  // Estados de UI y Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todas");
  const [selectedNote, setSelectedNote] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  // Estados de Formulario
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newCategory, setNewCategory] = useState("SAP");
  const [attachedFile, setAttachedFile] = useState(null);

  // 1. Cargar datos al iniciar
  useEffect(() => {
    fetch('/api/notes') // Ruta relativa para red
      .then(res => res.json())
      .then(data => setNotes(data))
      .catch(err => console.error("Error al conectar:", err));
  }, []);

  // 2. Monitor de Red y Logs (Unificado)
  useEffect(() => {
    let interval;
    if (activeTab === 'monitor') {
      const checkStatusAndLogs = () => {
        // Pedir Pings
        fetch('/api/ping')
          .then(res => res.json())
          .then(data => {
            setNetworkStatus(data);
            setLastUpdate(new Date().toLocaleTimeString());
          })
          .catch(err => console.error("Error en ping:", err));

        // Pedir Logs
        fetch('/api/logs')
          .then(res => res.json())
          .then(data => setLogs(data))
          .catch(err => console.error("Error en logs:", err));
      };

      checkStatusAndLogs(); // Ejecución inmediata
      interval = setInterval(checkStatusAndLogs, 15000); // Cada 15s
    }
    return () => clearInterval(interval);
  }, [activeTab]);

  // --- FUNCIÓN: LIMPIAR LOGS ---
  const clearLogs = () => {
    if (window.confirm("¿Deseas limpiar todo el historial de eventos?")) {
      fetch('/api/logs', { method: 'DELETE' }) // Ruta relativa
        .then(() => setLogs([]))
        .catch(err => console.error("Error al limpiar logs:", err));
    }
  };

  // --- FUNCIÓN: PREPARAR EDICIÓN ---
  const startEdit = (e, note) => {
    e.stopPropagation();
    setEditId(note.id);
    setNewTitle(note.title);
    setNewContent(note.content);
    setNewCategory(note.category);
    setNewTags(note.tags.join(', '));
    setAttachedFile(note.file);
    setShowForm(true);
  };

  // --- FUNCIÓN: GUARDAR (CREAR O EDITAR) ---
  const saveNote = (e) => {
    e.preventDefault();
    let updatedNotes;

    if (editId) {
      updatedNotes = notes.map(n => n.id === editId ? {
        ...n,
        title: newTitle,
        content: newContent,
        category: newCategory,
        tags: newTags.split(',').map(t => t.trim().toUpperCase()).filter(t => t !== ""),
        file: attachedFile,
        date: n.date + " (Editado)"
      } : n);
    } else {
      const newNote = {
        id: Date.now(),
        title: newTitle,
        category: newCategory,
        content: newContent,
        tags: newTags.split(',').map(t => t.trim().toUpperCase()).filter(t => t !== ""),
        file: attachedFile,
        date: new Date().toLocaleDateString()
      };
      updatedNotes = [newNote, ...notes];
    }

    setNotes(updatedNotes);
    
    fetch('/api/notes', { // Ruta relativa
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedNotes)
    }).catch(err => console.error("Error al guardar:", err));

    setEditId(null); setNewTitle(""); setNewContent(""); setNewTags(""); 
    setAttachedFile(null); setShowForm(false);
  };

  const deleteNote = (e, id) => {
    e.stopPropagation();
    if (window.confirm("¿Estás seguro de borrar esta solución?")) {
      const updated = notes.filter(n => n.id !== id);
      setNotes(updated);
      fetch('/api/notes', { // Ruta relativa
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
    }
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAttachedFile({ name: file.name, data: reader.result });
      reader.readAsDataURL(file);
    }
  };

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = activeCategory === "Todas" || note.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="container">
      <header className="header">
        <h1>IT Cabañas 🛰️</h1>
        <div className="tab-selector">
          <button className={`tab-btn ${activeTab === 'wiki' ? 'active' : ''}`} onClick={() => setActiveTab('wiki')}>📚 Wiki de Soporte</button>
          <button className={`tab-btn ${activeTab === 'monitor' ? 'active' : ''}`} onClick={() => setActiveTab('monitor')}>🌐 Monitor de Red</button>
        </div>
      </header>

      {activeTab === 'wiki' ? (
        <section>
          <div className="action-bar">
            <input type="text" placeholder="Buscar solución..." className="search-input" onChange={(e) => setSearchTerm(e.target.value)} />
            <button className="add-btn" onClick={() => {
                setEditId(null);
                setShowForm(!showForm);
                if(!showForm) { setNewTitle(""); setNewContent(""); setNewTags(""); setAttachedFile(null); }
            }}>
                {showForm ? 'Cerrar' : '+ Nueva Nota'}
            </button>
          </div>

          <div className="filter-container">
            {["Todas", "SAP", "Redes", "Hardware"].map(cat => (
              <button key={cat} className={`filter-btn ${activeCategory === cat ? 'active' : ''}`} onClick={() => setActiveCategory(cat)}>
                {cat}
              </button>
            ))}
          </div>

          {showForm && (
            <form className="note-form" onSubmit={saveNote}>
              <h3>{editId ? "✏️ Editando Solución" : "➕ Nueva Solución"}</h3>
              <div className="form-group">
                <input placeholder="Título..." value={newTitle} onChange={e => setNewTitle(e.target.value)} required />
                <select value={newCategory} onChange={e => setNewCategory(e.target.value)}>
                  <option value="SAP">SAP</option>
                  <option value="Redes">Redes</option>
                  <option value="Hardware">Hardware</option>
                </select>
              </div>
              <textarea placeholder="Pasos detallados..." value={newContent} onChange={e => setNewContent(e.target.value)} required />
              <div className="file-input-box">
                <label>Adjuntar Word/PDF: </label>
                <input type="file" onChange={handleFile} accept=".pdf,.doc,.docx" />
              </div>
              <input placeholder="Tags (vpn, sap...)" value={newTags} onChange={e => setNewTags(e.target.value)} />
              <button type="submit" className="save-btn">{editId ? "Actualizar Cambios" : "Guardar en Base de Datos"}</button>
            </form>
          )}

          <main className="notes-grid">
            {filteredNotes.map(n => (
              <div key={n.id} className="note-card" onClick={() => setSelectedNote(n)}>
                <div className="note-header">
                  <span className="category-badge">{n.category}</span>
                  <div className="card-actions">
                    <button onClick={(e) => startEdit(e, n)} className="edit-icon">✏️</button>
                    <button onClick={(e) => deleteNote(e, n.id)} className="delete-icon">🗑️</button>
                  </div>
                </div>
                <h3>{n.title}</h3>
                <div className="tag-container">
                  {n.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
                </div>
                {n.file && <span className="file-indicator">📎 {n.file.name}</span>}
              </div>
            ))}
          </main>
        </section>
      ) : (
        <section>
          <div className="monitor-header">
            <p className="last-update">Último chequeo: <strong>{lastUpdate || '--:--:--'}</strong></p>
            <button onClick={clearLogs} className="clear-logs-btn">🧹 Limpiar Logs</button>
          </div>
          <div className="network-grid">
            {networkStatus.map((node, i) => (
              <div key={i} className={`status-card ${node.status === 'UP' ? 'up' : 'down'}`}>
                <div className="status-indicator"></div>
                <div>
                  <h3>{node.name}</h3>
                  <p>{node.ip}</p>
                  <span className="status-label">{node.status}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="logs-container">
            <h3>📜 Historial de Eventos</h3>
            <div className="logs-box">
              {logs.length > 0 ? logs.map((line, index) => (
                <div key={index} className="log-line">{line}</div>
              )) : <p className="no-logs">Sin registros recientes.</p>}
            </div>
          </div>
        </section>
      )}

      {selectedNote && (
        <div className="modal-overlay" onClick={() => setSelectedNote(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setSelectedNote(null)}>✕</button>
            <h2>{selectedNote.title}</h2>
            <hr />
            <div className="modal-body" style={{ whiteSpace: 'pre-wrap' }}>{selectedNote.content}</div>
            {selectedNote.file && (
              <div className="file-box">
                <a href={selectedNote.file.data} download={selectedNote.file.name} className="dl-btn">Descargar Adjunto 📥</a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;