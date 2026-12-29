require("dotenv").config();
const mongoose = require("mongoose");
const Song = require("./models/song.model");
const Playlist = require("./models/playlist.model");

const SAMPLE_SONGS = [
  { title: "Midnight Drive", artist: "Neon Echo", album: "After Hours", duration: 214, genre: "Electronic" },
  { title: "Velvet Horizon", artist: "Luna Vance", album: "City Lights", duration: 198, genre: "Pop" },
  { title: "Golden Hour Drift", artist: "Cloudline", album: "Sunday Tape", duration: 176, genre: "Lo-Fi" },
  { title: "Concrete Pulse", artist: "Kairo Beats", album: "Night Shift", duration: 229, genre: "Hip-Hop" },
  { title: "Static Bloom", artist: "The Paper Kites", album: "Driftwood", duration: 245, genre: "Indie" },
  { title: "Satin Shadows", artist: "Maya Cole", album: "Velvet Room", duration: 205, genre: "R&B" },
  { title: "Blue Note Avenue", artist: "Miles Bennett Quartet", album: "Late Set", duration: 268, genre: "Jazz" },
  { title: "Echo Chamber", artist: "Silverline", album: "Amplify", duration: 237, genre: "Rock" },
  { title: "Starlight Runner", artist: "Neon Echo", album: "After Hours", duration: 202, genre: "Electronic" },
  { title: "Rainy Window", artist: "Cloudline", album: "Sunday Tape", duration: 164, genre: "Lo-Fi" },
  { title: "Crimson Sky", artist: "Silverline", album: "Amplify", duration: 251, genre: "Rock" },
  { title: "Paper Lanterns", artist: "Luna Vance", album: "City Lights", duration: 189, genre: "Pop" }
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const existingSongs = await Song.countDocuments();
  const existingPlaylists = await Playlist.countDocuments();

  if (existingSongs > 0 || existingPlaylists > 0) {
    console.log(`Database already has ${existingSongs} songs and ${existingPlaylists} playlists. Skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  const inserted = await Song.insertMany(SAMPLE_SONGS);
  const byTitle = (t) => inserted.find((s) => s.title === t)?._id;

  await Playlist.insertMany([
    {
      name: "Night Drive Essentials",
      description: "Moody synth, electronic, and late-night beats.",
      owner: null,
      isFeatured: true,
      songs: [byTitle("Midnight Drive"), byTitle("Starlight Runner"), byTitle("Concrete Pulse"), byTitle("Satin Shadows")].filter(Boolean)
    },
    {
      name: "Focus & Lo-Fi",
      description: "Calm instrumentals and chill tracks for deep work.",
      owner: null,
      isFeatured: true,
      songs: [byTitle("Golden Hour Drift"), byTitle("Rainy Window"), byTitle("Blue Note Avenue"), byTitle("Static Bloom")].filter(Boolean)
    },
    {
      name: "Weekend Energy",
      description: "Upbeat pop, indie, and rock favorites.",
      owner: null,
      isFeatured: true,
      songs: [byTitle("Velvet Horizon"), byTitle("Paper Lanterns"), byTitle("Echo Chamber"), byTitle("Crimson Sky")].filter(Boolean)
    }
  ]);

  console.log(`Seeded ${inserted.length} songs and 3 playlists into MongoDB.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
