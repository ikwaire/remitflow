/**
 * Run this script to check your environment before starting the server:
 *   node scripts/check.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

console.log('\n🔍 RemitFlow Environment Check\n');

const checks = [
  { key: 'PORT', fallback: '5000 (default)' },
  { key: 'MONGO_URI', required: true },
  { key: 'JWT_SECRET', required: true },
  { key: 'CLIENT_URL', fallback: 'http://localhost:5173 (default)' },
];

let hasError = false;

checks.forEach(({ key, required, fallback }) => {
  const val = process.env[key];
  if (val) {
    const display = key === 'JWT_SECRET' ? '***hidden***' : val;
    console.log(`  ✅ ${key} = ${display}`);
  } else if (required) {
    console.log(`  ❌ ${key} is MISSING — please set it in server/.env`);
    hasError = true;
  } else {
    console.log(`  ⚠️  ${key} not set, using ${fallback}`);
  }
});

if (hasError) {
  console.log('\n❌ Fix the above errors before starting the server.\n');
  process.exit(1);
} else {
  console.log('\n✅ Environment looks good! Run: npm run dev\n');
}

// Test MongoDB connection
const mongoose = require('mongoose');
console.log('🔌 Testing MongoDB connection...');
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully!\n');
    mongoose.connection.close();
  })
  .catch(err => {
    console.log(`❌ MongoDB connection failed: ${err.message}`);
    console.log('   → Make sure MongoDB is running, or check your MONGO_URI in .env\n');
    process.exit(1);
  });
