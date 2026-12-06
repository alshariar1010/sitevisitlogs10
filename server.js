require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Render/Heroku-এর মতো প্রক্সির পেছনে থাকলে সঠিক https লিংক পেতে
app.set('trust proxy', true);

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Atlas Connected'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

const CATEGORY_KEYS = ['note', 'knowledge', 'announcement', 'location', 'event', 'job'];

// Mongoose Schema & Model
const visitSchema = new mongoose.Schema({
  siteName: { type: String, required: true, trim: true },
  visitDate: { type: String, required: true },
  description: { type: String, required: true, trim: true },
  loves: { type: Number, default: 0, min: 0 },
  author: { type: String, trim: true, maxlength: 60, default: '' },
  category: { type: String, enum: CATEGORY_KEYS, default: 'note' }
}, { timestamps: true });

const Visit = mongoose.model('Visit', visitSchema);

// Admin Auth Middleware
const verifyAdmin = (req, res, next) => {
  const adminKey = req.headers['x-admin-key'];
  if (!adminKey || adminKey !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ error: 'ভুল অ্যাডমিন পাসওয়ার্ড!' });
  }
  next();
};

// Routes
// ১. সব ভিজিট লিস্ট দেখা (সবার জন্য উন্মুক্ত)
app.get('/api/visits', async (req, res) => {
  try {
    const visits = await Visit.find().sort({ visitDate: -1, createdAt: -1 });
    res.json(visits);
  } catch (err) {
    res.status(500).json({ error: 'ডাটা লোড করতে সমস্যা হয়েছে' });
  }
});

// ২.১ একটি নির্দিষ্ট ভিজিট দেখা (শেয়ার লিংকের জন্য)
app.get('/api/visits/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ভুল আইডি' });
    }
    const visit = await Visit.findById(req.params.id);
    if (!visit) return res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি' });
    res.json(visit);
  } catch (err) {
    res.status(500).json({ error: 'ডাটা লোড করতে সমস্যা হয়েছে' });
  }
});

// ২.২ লাভ / আনলাভ (সবার জন্য উন্মুক্ত)
app.post('/api/visits/:id/love', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'ভুল আইডি' });
    }
    const action = req.body && req.body.action === 'unlike' ? 'unlike' : 'like';
    const opts = { new: true, timestamps: false };

    let visit;
    if (action === 'like') {
      visit = await Visit.findByIdAndUpdate(id, { $inc: { loves: 1 } }, opts);
    } else {
      // লাভ সংখ্যা যেন ০-এর নিচে না নামে
      visit = await Visit.findOneAndUpdate({ _id: id, loves: { $gt: 0 } }, { $inc: { loves: -1 } }, opts)
        || await Visit.findById(id);
    }
    if (!visit) return res.status(404).json({ error: 'পোস্ট পাওয়া যায়নি' });
    res.json({ loves: visit.loves || 0 });
  } catch (err) {
    res.status(500).json({ error: 'লাভ দিতে সমস্যা হয়েছে' });
  }
});

// ২.৩ শেয়ার পেজ: /post/:id  (Facebook/WhatsApp-এ সুন্দর প্রিভিউ দেখানোর জন্য)
const escapeAttr = (str) => String(str).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

app.get('/post/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.redirect('/');
    const visit = await Visit.findById(req.params.id).lean();
    if (!visit) return res.redirect('/');

    const html = await fs.promises.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8');
    const url = `${req.protocol}://${req.get('host')}/post/${visit._id}`;
    const title = escapeAttr(`${visit.siteName} — Site Visit Logs`);
    const desc = escapeAttr(visit.description.replace(/\s+/g, ' ').slice(0, 160));

    const tags = `
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${escapeAttr(url)}" />
  <meta name="description" content="${desc}" />`;

    res.type('html').send(html.replace('</head>', `${tags}\n</head>`));
  } catch (err) {
    res.redirect('/');
  }
});

// ২. নতুন ভিজিট যোগ করা (শুধুমাত্র অ্যাডমিন)
app.post('/api/visits', verifyAdmin, async (req, res) => {
  try {
    const { siteName, visitDate, description, author, category } = req.body;
    if (!siteName || !visitDate || !description) {
      return res.status(400).json({ error: 'সবগুলো ঘর পূরণ করুন' });
    }
    const newVisit = await Visit.create({
      siteName, visitDate, description,
      author: String(author || '').trim().slice(0, 60),
      category: CATEGORY_KEYS.includes(category) ? category : 'note'
    });
    res.status(201).json(newVisit);
  } catch (err) {
    res.status(500).json({ error: 'সেভ করতে সমস্যা হয়েছে' });
  }
});

// ৩. ভিজিট ডিলিট করা (শুধুমাত্র অ্যাডমিন)
app.delete('/api/visits/:id', verifyAdmin, async (req, res) => {
  try {
    await Visit.findByIdAndDelete(req.params.id);
    res.json({ message: 'সফলভাবে ডিলিট হয়েছে' });
  } catch (err) {
    res.status(500).json({ error: 'ডিলিট করতে সমস্যা হয়েছে' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});