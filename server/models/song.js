const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  title:     { type: String, required: true, trim: true },
  artist:    { type: String, required: true, trim: true },
  album:     { type: String, trim: true },
  duration:  { type: Number, min: 0 }, // seconds
  genre:     { type: String, trim: true },
  uploadedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  uploadedAt:{ type: Date, default: Date.now }
});

// text index for search on title + artist
songSchema.index({ title: 'text', artist: 'text', album: 'text' });

module.exports = mongoose.model('Song', songSchema);
