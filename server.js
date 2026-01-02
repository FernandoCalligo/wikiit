const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// 1. Servimos la carpeta build (donde está tu React compilado)
app.use(express.static(path.join(__dirname, 'build')));

const DB_FILE = './database.json';
const LOG_FILE = './network_log.txt';

const logFailure = (host) => {
    const entry = `[${new Date().toLocaleString()}] ⚠️ CAÍDA: ${host.name} (${host.ip})\n`;
    fs.appendFileSync(LOG_FILE, entry);
};

// --- API WIKI ---
app.get('/api/notes', (req, res) => {
    if (!fs.existsSync(DB_FILE)) return res.json([]);
    res.json(JSON.parse(fs.readFileSync(DB_FILE)));
});

app.post('/api/notes', (req, res) => {
    fs.writeFileSync(DB_FILE, JSON.stringify(req.body, null, 2));
    res.json({ message: "Sincronizado" });
});

app.get('/api/logs', (req, res) => {
    if (!fs.existsSync(LOG_FILE)) return res.json([]);
    const content = fs.readFileSync(LOG_FILE, 'utf8');
    const lines = content.trim().split('\n').reverse().slice(0, 20);
    res.json(lines);
});

app.delete('/api/logs', (req, res) => {
    try {
        fs.writeFileSync(LOG_FILE, '');
        res.json({ message: "Logs limpiados" });
    } catch (error) {
        res.status(500).json({ error: "Error" });
    }
});

// --- API MONITOR ---
app.get('/api/ping', (req, res) => {
    const hosts = [
        { name: "Google", ip: "8.8.8.8" },
        { name: "Azure VPN SAP", ip: "10.11.11.8" },
    ];
    let results = [];
    let completed = 0;
    hosts.forEach(host => {
        const cmd = process.platform === 'win32' ? `ping -n 1 ${host.ip}` : `ping -c 1 ${host.ip}`;
        exec(cmd, (error) => {
            const status = error ? "DOWN" : "UP";
            if (status === "DOWN") logFailure(host);
            results.push({ ...host, status });
            completed++;
            if (completed === hosts.length) res.json(results);
        });
    });
});

// --- RUTA FINAL CATCH-ALL (Fix para Node 24) ---
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// El app.listen se mantiene igual debajo
app.listen(5000, '0.0.0.0', () => {
    console.log("-----------------------------------------");
    console.log("🚀 IT WIKI CABAÑAS INICIADA");
    console.log("-----------------------------------------");
});