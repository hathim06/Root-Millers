const https = require('https');

https.get('https://api.ipify.org?format=json', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        try {
            const ip = JSON.parse(data).ip;
            console.log('✅ YOUR PUBLIC IP:', ip);
            console.log('--------------------------');
            console.log('If LocalTunnel asks for a "Tunnel Password", enter the IP above.');
        } catch (e) {
            console.error('❌ Failed to parse IP:', e.message);
        }
    });
}).on('error', (err) => {
    console.error('❌ Failed to fetch IP:', err.message);
});
