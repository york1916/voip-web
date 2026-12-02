require('dotenv').config();

const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const publicFolder = path.join(__dirname, 'public');

app.use(express.json({ limit: '20kb' }));

let contactsCollection = null;
let mongoClient = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

app.get('/', (req, res) => res.sendFile(path.join(publicFolder, 'index.html')));
app.get('/about', (req, res) => res.sendFile(path.join(publicFolder, 'about.html')));
app.get('/contact', (req, res) => res.sendFile(path.join(publicFolder, 'contact.html')));
app.get('/projects', (req, res) => res.sendFile(path.join(publicFolder, 'projects.html')));

// A simple personalized page at /user/{user_name}.
app.get('/user/:user_name', (req, res) => {
  const userName = escapeHtml(req.params.user_name);
  res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${userName} | User page</title>
<style>body{font:16px/1.6 Verdana,sans-serif;background:#f0fdf4;color:#064e3b;margin:0}main{max-width:720px;margin:12vh auto;padding:2rem;background:#fff;border:1px solid #a7f3d0;border-radius:16px}a{color:#047857}</style></head>
<body><main><h1>Hello, ${userName}!</h1><p>This is your personalized page.</p><a href="/">Return to home</a></main></body></html>`);
});

app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message, choice, consent } = req.body || {};
  if (!name || !email || !subject || !message || consent !== 'yes') {
    return res.status(400).json({ error: 'Please complete all required fields and consent.' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!contactsCollection) {
    return res.status(503).json({ error: 'Contact storage is unavailable. Configure MongoDB in the server .env file.' });
  }

  try {
    const result = await contactsCollection.insertOne({
      name: String(name).trim().slice(0, 120),
      email: String(email).trim().slice(0, 254),
      subject: String(subject).trim().slice(0, 200),
      message: String(message).trim().slice(0, 5000),
      choice: choice === 'number' ? 'number' : 'email',
      consent: true,
      createdAt: new Date()
    });
    return res.status(201).json({ message: 'Message saved. Thank you for contacting me.', id: result.insertedId });
  } catch (error) {
    console.error('Could not save the contact message:', error.message);
    return res.status(500).json({ error: 'Could not save your message. Please try again later.' });
  }
});

app.use(express.static(publicFolder));

// Custom 404 page for any URL that did not match a route or static file.
app.use((req, res) => {
  res.status(404).sendFile(path.join(publicFolder, '404.html'));
});

async function start() {
  if (process.env.MONGODB_URI) {
    try {
      mongoClient = new MongoClient(process.env.MONGODB_URI);
      await mongoClient.connect();
      const database = mongoClient.db(process.env.MONGODB_DB || 'voip_web');
      contactsCollection = database.collection('contact_messages');
      console.log('Connected to MongoDB.');
    } catch (error) {
      console.error('MongoDB connection failed:', error.message);
      console.error('The website will run, but contact submissions will return 503 until MongoDB is available.');
      if (mongoClient) await mongoClient.close().catch(() => {});
      mongoClient = null;
    }
  } else {
    console.warn('MONGODB_URI is not set. Contact submissions are disabled until you configure .env.');
  }

  app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

start();