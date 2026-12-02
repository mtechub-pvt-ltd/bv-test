const express = require('express');
const fetch = require('node-fetch');
const app = express();
const PORT = process.env.PORT_PROXY || 4000;

// Simple CORS allow for local dev
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

app.get('/download', async (req, res) => {
  const { path } = req.query;
  if (!path) return res.status(400).send('path query parameter required');
  const target = decodeURIComponent(path);
  try {
    const proxied = await fetch(target);
    if (!proxied.ok) return res.status(proxied.status).send('failed to fetch target');

    // Forward content-type and suggest download filename
    const contentType = proxied.headers.get('content-type') || 'application/octet-stream';
    const cd = proxied.headers.get('content-disposition') || `attachment; filename="${target.split('/').pop().split('?')[0]}"`;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', cd);

    proxied.body.pipe(res);
  } catch (err) {
    res.status(500).send(err.message || String(err));
  }
});

app.listen(PORT, () => console.log(`Download proxy listening on http://localhost:${PORT}/download`));
