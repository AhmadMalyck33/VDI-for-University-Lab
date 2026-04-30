const express = require('express');
const k8s = require('@kubernetes/client-node');
const cors = require('cors');
const db = require('./database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = process.env.JWT_SECRET || 'vdi-system-dev-secret-change-me';
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET is not set. Using a development-only fallback secret.');
}

// Setup Kubernetes
const kc = new k8s.KubeConfig();
kc.loadFromDefault();
const k8sApi = kc.makeApiClient(k8s.CoreV1Api);
// Log which cluster/server was loaded (helps debug connection issues)
const currentCluster = kc.getCurrentCluster();
console.log('Kubernetes cluster server:', currentCluster ? currentCluster.server : '<<none configured>>');

// 1. SIGNUP
app.post('/signup', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).send("Missing fields");
    const hashedPassword = bcrypt.hashSync(password, 8);
    db.run(`INSERT INTO users (username, password) VALUES (?, ?)`, [username, hashedPassword], (err) => {
        if (err) return res.status(400).send({ error: "User already exists." });
        res.status(200).send({ message: "User created." });
    });
});

// 2. LOGIN
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
        if (err || !user) return res.status(404).send({ error: "User not found" });
        if (!bcrypt.compareSync(password, user.password)) return res.status(401).send({ error: "Invalid password" });
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: 86400 });
        res.status(200).send({ auth: true, token, username: user.username });
    });
});

// 3. START WORKSPACE
app.post('/start-workspace', async (req, res) => {
    const token = req.headers['x-access-token'];
    if (!token) return res.status(401).send({ auth: false, message: 'No token provided.' });

    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
        if (err) return res.status(500).send({ auth: false, message: 'Bad token.' });

        const username = decoded.username;
        // Quick check: ensure kubeconfig has a cluster configured before attempting API calls
        if (!kc.getCurrentCluster()) {
            console.error('No Kubernetes cluster found in kubeconfig.');
            return res.status(500).json({ error: 'No Kubernetes cluster configured. Start Docker Desktop/minikube or set KUBECONFIG.' });
        }
        const safeUsername = username.toLowerCase().replace(/[^a-z0-9]/g, ''); // cleans username
        const podName = `vdi-${safeUsername}`;
        const serviceName = `service-${safeUsername}`;

        console.log(`\n>>> STARTING WORKSPACE FOR: ${username}`);
        
        try {
            // A. CLEANUP (Hardcoded 'default')
            try {
                await k8sApi.deleteNamespacedPod(podName, 'default');
                await k8sApi.deleteNamespacedService(serviceName, 'default');
                console.log("   - Old resources deleted. Waiting 2s...");
                await new Promise(r => setTimeout(r, 2000));
            } catch (e) { /* Ignore if they don't exist */ }

            // B. CREATE POD
            console.log("   - Creating Pod...");
            const podManifest = {
                apiVersion: 'v1',
                kind: 'Pod',
                metadata: { 
                    name: podName, 
                    namespace: 'default', // Explicitly set in manifest
                    labels: { app: podName } 
                },
                spec: {
                    containers: [{
                        name: 'webtop',
                        image: 'linuxserver/webtop:ubuntu-xfce',
                        ports: [{ containerPort: 3000 }],
                        volumeMounts: [{ mountPath: "/config", name: "user-data" }]
                    }],
                    volumes: [{
                        name: "user-data",
                        hostPath: {
                            path: `/run/desktop/mnt/host/c/Users/win/Music/vdi-data/${safeUsername}`, 
                            type: "DirectoryOrCreate"
                        }
                    }]
                }
            };

            // *** DIRECT CALL WITH 'default' STRING ***
            await k8sApi.createNamespacedPod('default', podManifest);

            // C. CREATE SERVICE
            console.log("   - Creating Service...");
            const serviceManifest = {
                apiVersion: 'v1',
                kind: 'Service',
                metadata: { 
                    name: serviceName, 
                    namespace: 'default' // Explicitly set in manifest
                },
                spec: {
                    selector: { app: podName },
                    type: 'NodePort',
                    ports: [{ protocol: 'TCP', port: 3000, targetPort: 3000 }]
                }
            };

            const serviceRes = await k8sApi.createNamespacedService('default', serviceManifest);
            const nodePort = serviceRes.body.spec.ports[0].nodePort;

            console.log(`>>> SUCCESS! Desktop running on port: ${nodePort}`);
            res.json({ message: 'Workspace Started', port: nodePort, username: username });

        } catch (error) {
            console.error("!!! ERROR !!!", error.body || error);
            res.status(500).json({ error: error.body ? error.body.message : error.message });
        }
    });
});

app.listen(PORT, () => {
    console.log('=========================================');
    console.log('   VERSION 3.0 - HARDCODED NAMESPACE     ');
    console.log(`   Server running on http://localhost:${PORT}`);
    console.log('=========================================');
});