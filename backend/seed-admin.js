const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

async function seedAdmin() {
  try {
    await client.connect();
    const db = client.db();
    const users = db.collection('users');

    const email = 'admin@yourmarket.com';
    const existing = await users.findOne({ email });
    if (existing) {
      console.log('Admin already exists.');
      return;
    }

    const passwordHash = await bcrypt.hash('ChangeThisPassword123!', 10);
    await users.insertOne({
      name: 'Admin',
      email,
      passwordHash,
      role: 'admin',
      active: true,
      createdAt: new Date()
    });

    console.log(`Admin created: ${email} / ChangeThisPassword123!`);
    console.log('Log in with these, then change the password via a future account-settings feature.');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await client.close();
    process.exit(0);
  }
}

seedAdmin();