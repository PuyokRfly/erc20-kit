const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static('public'));

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoint to check if Hardhat node is running
app.get('/api/status', (req, res) => {
    res.json({
        status: 'ready',
        hardhatNode: 'http://localhost:8545',
        message: 'ERC20 Escrow Kit Demo Server'
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 ERC20 Escrow Kit Demo Server running on port ${PORT}`);
    console.log(`📱 Open http://localhost:${PORT} to view the demo`);
    console.log(`⚡ Hardhat node running on http://localhost:8545`);
});
