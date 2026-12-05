require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Atlas Connected'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Mongoose Schema & Model
const visitSchema = new mongoose.Schema({
  siteName: { type: String, required: true, trim: true },
  visitDate: { type: String, required: true },
  description: { type: String, required: true, trim: true }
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

// ২. নতুন ভিজিট যোগ করা (শুধুমাত্র অ্যাডমিন)
app.post('/api/visits', verifyAdmin, async (req, res) => {
  try {
    const { siteName, visitDate, description } = req.body;
    if (!siteName || !visitDate || !description) {
      return res.status(400).json({ error: 'সবগুলো ঘর পূরণ করুন' });
    }
    const newVisit = await Visit.create({ siteName, visitDate, description });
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