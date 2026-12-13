// Usage: npm run seed   (wipes products & collections in "final_project", upserts admin + demo customer)
require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const mongoose = require('mongoose');
const User = require('./models/User');
const Collection = require('./models/Collection');
const Product = require('./models/Product');

const COLS = ['Clothing and Accessories', 'Computers and Printers', 'Food and Gift Baskets', 'Furniture', 'Gift Cards and Tickets', 'Goods for Children',
  'Health and Beauty', 'Home and Decor', 'Jewelry', 'Office Products', 'Pet Supplies', 'Sport and Fitness'];
const V = (...a) => a.map(([title, price, stock]) => ({ title, price, stock }));
const P = [
  ['Air Jordan Baby infant 3Pcs sets bodysuit layette oneies', 'Goods for Children', { price: 219, salePrice: 40, stock: 120 }, 340, 95, true],
  ['1 Pair Mens Silver Oval Wedding Cufflinks Groom Best Man Usher Page Boy Cuff Link Gift', 'Jewelry', { price: 7, stock: 400 }, 120, 60],
  ['5 Piece 5.5 9.75 Inches Nesting Mixing Bowl Set', 'Home and Decor', { variants: V(['Blue', 10, 60], ['Red', 14, 45]) }, 210, 130],
  ['Alka seltzer Original Effervescent Tablets 72 Count', 'Health and Beauty', { variants: V(['36 count', 6, 200], ['72 count', 9, 150]) }, 500, 220, true],
  ['Alexander McQueen 344023BUK0O 2305', 'Clothing and Accessories', { price: 299, stock: 0 }, 90, 40],
  ['Anne Klein Women\'s Cap Sleeve Asymmetrical Neck Ruffle Dress', 'Clothing and Accessories', { price: 129, stock: 35 }, 60, 180],
  ['Antica Formula Carpano Vermouth 1L', 'Food and Gift Baskets', { variants: V(['1 bottle', 12, 40], ['2 bottles', 14, 20]) }, 44, 20],
  ['Burt\'s Bees Baby Bee Getting Started Gift Set', 'Goods for Children', { price: 12, stock: 0 }, 150, 260, true],
  ['Canon PowerShot ELPH 340 HS 16MP Digital Camera Black', 'Computers and Printers', { variants: V(['Body only', 165, 12], ['With case', 180, 8]) }, 75, 210],
  ['Celtic Cross iPhone 6 Case Eco Friendly Bamboo Wood Cover', 'Computers and Printers', { price: 22, stock: 80 }, 130, 250],
  ['Chef\'n Buttercup Butter Maker', 'Home and Decor', { variants: V(['Standard', 12, 30], ['Gift box', 14, 25]) }, 85, 160],
  ['Cressi Pro Light Open Heel Diving Fin', 'Sport and Fitness', { price: 65, salePrice: 55, stock: 22 }, 40, 140, true],
  ['Douwe Egberts Excellent Aroma Whole Beans Coffee 17.6 Ounce Package', 'Food and Gift Baskets', { price: 31, stock: 0 }, 220, 300],
  ['Golden State Fruit California Fruit Gift Box', 'Food and Gift Baskets', { variants: V(['Small', 45, 18], ['Large', 51, 10]) }, 180, 310, true],
  ['Jack Wolfskin Men\'s Gecko Fleece Pullover', 'Clothing and Accessories', { price: 46, stock: 55 }, 260, 350],
  ['Jameson 12 Year Old Special Reserve 700mL', 'Food and Gift Baskets', { variants: V(['700mL', 69, 14], ['1L', 89, 9]) }, 70, 90],
  ['Spring Chocolate Sweets and Treats Gift Basket', 'Food and Gift Baskets', { price: 10, stock: 0 }, 30, 70],
];

(async () => {
  await connectDB();
  await Promise.all([Product.deleteMany({}), Collection.deleteMany({})]);
  const cols = {};
  for (const name of COLS) cols[name] = await Collection.create({
    name, description: `Shop wholesale ${name.toLowerCase()} at low prices, shipped worldwide.`,
  });
  let i = 0;
  for (const [name, col, extra, sold, views, featured] of P) {
    await Product.create({
      name, collectionId: cols[col]._id, sku: `SR-${String(++i).padStart(4, '0')}`, sold, views, featured: !!featured,
      description: `${name}. Available in wholesale quantities with fast worldwide delivery. Quality checked and ready to ship from our warehouse.`,
      ...extra,
    });
  }
  const hash = (p) => bcrypt.hash(p, 12);
  await User.updateOne({ email: 'admin@shoprom.com' }, { $set: { name: 'Store Admin', role: 'admin', passwordHash: await hash('Admin@12345') } }, { upsert: true });
  await User.updateOne({ email: 'customer@shoprom.com' }, { $set: { name: 'Demo Customer', role: 'customer', passwordHash: await hash('Customer@123') } }, { upsert: true });
  console.log(`Seeded ${COLS.length} collections, ${P.length} products into "${mongoose.connection.name}".`);
  console.log('Admin: admin@shoprom.com / Admin@12345   Customer: customer@shoprom.com / Customer@123');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
