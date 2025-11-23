// seed.js
require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Please set MONGODB_URI in .env');
  process.exit(1);
}

// --- Schema (tương tự schema project) ---
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['user','admin'], default: 'user' },
  createdAt:{ type: Date, default: Date.now }
});

const songSchema = new mongoose.Schema({
  title:     { type: String, required: true, trim: true },
  artist:    { type: String, required: true, trim: true },
  album:     { type: String, trim: true },
  duration:  { type: Number, min: 0 },
  genre:     { type: String, trim: true },
  uploadedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  uploadedAt:{ type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Song = mongoose.model('Song', songSchema);

// --- Sample data ---
const usersData = [
  { username: 'alice', email: 'alice@example.com', password: 'password1', role: 'user' },
  { username: 'bob',   email: 'bob@example.com',   password: 'password2', role: 'user' },
  { username: 'admin', email: 'admin@example.com', password: 'adminpass', role: 'admin' },
  { username: 'admin1', email: 'admin1@example.com', password: 'admin', role: 'admin' },
];

const songsData = [
  { title: 'Bài hát A', artist: 'Nghệ sĩ X', album: 'Album 1', duration: 180, genre: 'Pop' },
  { title: 'Bài hát B', artist: 'Nghệ sĩ Y', album: 'Album 2', duration: 210, genre: 'Rock' },
  { title: 'Bài hát C', artist: 'Nghệ sĩ Z', album: 'Album 3', duration: 200, genre: 'Jazz' },
  { title: 'Bài hát D', artist: 'Nghệ sĩ X', album: 'Album 1', duration: 240, genre: 'Pop' },
];

async function run() {
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to DB');

  // (Optional) clear existing data in dev only
  console.log('Clearing collections (users, songs)...');
  await User.deleteMany({});
  await Song.deleteMany({});

  // Create users WITHOUT hashing (store plain password)
  const createdUsers = [];
  for (const u of usersData) {
    const user = new User({
      username: u.username,
      email: u.email,
      password: u.password, // stored as plain text
      role: u.role
    });
    createdUsers.push(await user.save());
  }
  console.log('Created users:', createdUsers.map(u => ({ id: u._id.toString(), email: u.email })));

  // Create songs and assign uploadedBy to users in round-robin
  for (let i = 0; i < songsData.length; i++) {
    const s = songsData[i];
    const uploader = createdUsers[i % createdUsers.length];
    const song = new Song({ ...s, uploadedBy: uploader._id });
    await song.save();
  }
  console.log('Seeded songs.');

  // Summary
  const userCount = await User.countDocuments();
  const songCount = await Song.countDocuments();
  console.log(`Done. Users: ${userCount}, Songs: ${songCount}`);

  await mongoose.disconnect();
  console.log('Disconnected.');
}

run().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
