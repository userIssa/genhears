import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcryptjs';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/genhears';

const businessData = [
  { slug: 'qsr',    name: 'Quick Service Restaurant' },
  { slug: 'ic',     name: 'Industrial Catering' },
  { slug: 'cinema', name: 'Cinemas' },
  { slug: 'hotel',  name: 'Hotels' },
  { slug: 'icb',    name: 'Internal Business' },
];

const locationData = [
  // QSR - 30
  { business: 'qsr', slug: 'owerri',       name: 'Owerri' },
  { business: 'qsr', slug: 'phc',          name: 'Port Harcourt' },
  { business: 'qsr', slug: 'lagos-vi',     name: 'Lagos VI' },
  { business: 'qsr', slug: 'lagos-ikeja',  name: 'Lagos Ikeja' },
  { business: 'qsr', slug: 'abuja-wuse',   name: 'Abuja Wuse' },
  { business: 'qsr', slug: 'abuja-garki',  name: 'Abuja Garki' },
  { business: 'qsr', slug: 'enugu',        name: 'Enugu' },
  { business: 'qsr', slug: 'onitsha',      name: 'Onitsha' },
  { business: 'qsr', slug: 'benin',        name: 'Benin City' },
  { business: 'qsr', slug: 'warri',        name: 'Warri' },
  { business: 'qsr', slug: 'calabar',      name: 'Calabar' },
  { business: 'qsr', slug: 'kano',         name: 'Kano' },
  { business: 'qsr', slug: 'kaduna',       name: 'Kaduna' },
  { business: 'qsr', slug: 'ibadan',       name: 'Ibadan' },
  { business: 'qsr', slug: 'abeokuta',     name: 'Abeokuta' },
  { business: 'qsr', slug: 'asaba',        name: 'Asaba' },
  { business: 'qsr', slug: 'uyo',          name: 'Uyo' },
  { business: 'qsr', slug: 'aba',          name: 'Aba' },
  { business: 'qsr', slug: 'makurdi',      name: 'Makurdi' },
  { business: 'qsr', slug: 'jos',          name: 'Jos' },
  { business: 'qsr', slug: 'ilorin',       name: 'Ilorin' },
  { business: 'qsr', slug: 'akure',        name: 'Akure' },
  { business: 'qsr', slug: 'osogbo',       name: 'Osogbo' },
  { business: 'qsr', slug: 'sokoto',       name: 'Sokoto' },
  { business: 'qsr', slug: 'maiduguri',    name: 'Maiduguri' },
  { business: 'qsr', slug: 'yola',         name: 'Yola' },
  { business: 'qsr', slug: 'bauchi',       name: 'Bauchi' },
  { business: 'qsr', slug: 'zaria',        name: 'Zaria' },
  { business: 'qsr', slug: 'ilesha',       name: 'Ilesha' },
  { business: 'qsr', slug: 'okene',        name: 'Okene' },
  // IC - 10
  { business: 'ic', slug: 'phc',           name: 'Port Harcourt' },
  { business: 'ic', slug: 'owerri',        name: 'Owerri' },
  { business: 'ic', slug: 'lagos',         name: 'Lagos' },
  { business: 'ic', slug: 'abuja',         name: 'Abuja' },
  { business: 'ic', slug: 'enugu',         name: 'Enugu' },
  { business: 'ic', slug: 'warri',         name: 'Warri' },
  { business: 'ic', slug: 'calabar',       name: 'Calabar' },
  { business: 'ic', slug: 'asaba',         name: 'Asaba' },
  { business: 'ic', slug: 'uyo',           name: 'Uyo' },
  { business: 'ic', slug: 'benin',         name: 'Benin City' },
  // Cinema - 7
  { business: 'cinema', slug: 'phc',       name: 'Port Harcourt' },
  { business: 'cinema', slug: 'lagos',     name: 'Lagos' },
  { business: 'cinema', slug: 'abuja',     name: 'Abuja' },
  { business: 'cinema', slug: 'owerri',    name: 'Owerri' },
  { business: 'cinema', slug: 'kano',      name: 'Kano' },
  { business: 'cinema', slug: 'enugu',     name: 'Enugu' },
  { business: 'cinema', slug: 'ibadan',    name: 'Ibadan' },
  // Hotels - 3
  { business: 'hotel', slug: 'phc',        name: 'Port Harcourt' },
  { business: 'hotel', slug: 'abuja',      name: 'Abuja' },
  { business: 'hotel', slug: 'lagos',      name: 'Lagos' },
  // ICB - departments
  { business: 'icb', slug: 'hr',           name: 'Human Resources' },
  { business: 'icb', slug: 'it',           name: 'Information Technology' },
  { business: 'icb', slug: 'finance',      name: 'Finance' },
  { business: 'icb', slug: 'operations',   name: 'Operations' },
  { business: 'icb', slug: 'marketing',    name: 'Marketing' },
  { business: 'icb', slug: 'legal',        name: 'Legal' },
  { business: 'icb', slug: 'supply-chain', name: 'Supply Chain' },
];

const BusinessSchema = new mongoose.Schema({ slug: String, name: String, active: { type: Boolean, default: true } });
const LocationSchema  = new mongoose.Schema({ business: String, slug: String, name: String, active: { type: Boolean, default: true } });
const UserSchema      = new mongoose.Schema({
  username: String, password: String, name: String, role: String,
  business: String, location: String, active: { type: Boolean, default: true },
}, { timestamps: true });

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const BusinessModel = mongoose.models.Business || mongoose.model('Business', BusinessSchema);
  const LocationModel = mongoose.models.Location  || mongoose.model('Location',  LocationSchema);
  const UserModel     = mongoose.models.User      || mongoose.model('User',      UserSchema);

  // Seed businesses
  await BusinessModel.deleteMany({});
  await BusinessModel.insertMany(businessData);
  console.log(`✓ Seeded ${businessData.length} businesses`);

  // Seed locations
  await LocationModel.deleteMany({});
  await LocationModel.insertMany(locationData);
  console.log(`✓ Seeded ${locationData.length} locations`);

  // Seed users (only if no users exist)
  const existingUsers = await UserModel.countDocuments();
  if (existingUsers === 0) {
    const users = [
      {
        username: 'superadmin',
        password: await bcrypt.hash('Genesis@Super2024', 12),
        name:     'Super Administrator',
        role:     'superadmin',
        active:   true,
      },
      {
        username: 'admin',
        password: await bcrypt.hash('Genesis@Admin2024', 12),
        name:     'System Admin',
        role:     'admin',
        active:   true,
      },
      {
        username: 'qsr.head',
        password: await bcrypt.hash('Genesis@QSR2024', 12),
        name:     'QSR Business Head',
        role:     'business_head',
        business: 'qsr',
        active:   true,
      },
      {
        username: 'qsr.phc',
        password: await bcrypt.hash('Genesis@PHC2024', 12),
        name:     'QSR PHC Manager',
        role:     'branch_manager',
        business: 'qsr',
        location: 'phc',
        active:   true,
      },
    ];
    await UserModel.insertMany(users);
    console.log(`✓ Seeded ${users.length} users`);
    console.log('');
    console.log('  Default credentials:');
    console.log('  superadmin  /  Genesis@Super2024');
    console.log('  admin       /  Genesis@Admin2024');
    console.log('  qsr.head    /  Genesis@QSR2024');
    console.log('  qsr.phc     /  Genesis@PHC2024');
  } else {
    console.log(`✓ Skipped users (${existingUsers} already exist)`);
  }

  await mongoose.disconnect();
  console.log('\nDone ✓');
}

seed().catch((e) => { console.error(e); process.exit(1); });
