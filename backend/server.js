const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();

const http = require('http');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = 3000;
const uri = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;

if (!uri) {
  console.error('Error: MONGODB_URI is not defined in the environment variables.');
  process.exit(1);
}
if (!JWT_SECRET) {
  console.error('Error: JWT_SECRET is not defined in the environment variables.');
  process.exit(1);
}

const client = new MongoClient(uri);

// ===== Helpers =====

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function matchRoute(pattern, pathname) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = pathname.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = pathParts[i];
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

function toObjectId(id) {
  try {
    return new ObjectId(id);
  } catch {
    return null;
  }
}

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function toAuthUser(user) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
}

// ===== Server =====

async function startServer() {
  try {
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    console.log('Successfully connected to MongoDB!');

    const db = client.db();
    const users = db.collection('users');
    const stores = db.collection('stores');
    const categories = db.collection('categories');
    const products = db.collection('products');
    const orders = db.collection('orders');
    const messages = db.collection('messages');

    const server = http.createServer(async (req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const url = new URL(req.url, `http://localhost:${PORT}`);
      const pathname = url.pathname;
      const query = url.searchParams;

      try {
        // ---------- Root ----------
        if (pathname === '/' && req.method === 'GET') {
          return sendJson(res, 200, { message: 'Server is running and MongoDB is connected!' });
        }

        // ---------- AUTH ----------
        if (pathname === '/api/auth/register' && req.method === 'POST') {
          const { name, email, password, role } = await readBody(req);
          if (!name || !email || !password || !role) {
            return sendJson(res, 400, { message: 'Missing required fields.' });
          }
          if (!['customer', 'store-owner'].includes(role)) {
            return sendJson(res, 400, { message: 'Invalid role.' });
          }
          const existing = await users.findOne({ email });
          if (existing) {
            return sendJson(res, 409, { message: 'An account with this email already exists.' });
          }
          const passwordHash = await bcrypt.hash(password, 10);
          const newUser = { name, email, passwordHash, role, active: true, createdAt: new Date() };
          const result = await users.insertOne(newUser);
          newUser._id = result.insertedId;

          const token = signToken(newUser);
          return sendJson(res, 201, { token, user: toAuthUser(newUser) });
        }

        if (pathname === '/api/auth/login' && req.method === 'POST') {
          const { email, password } = await readBody(req);
          if (!email || !password) {
            return sendJson(res, 400, { message: 'Email and password are required.' });
          }
          const user = await users.findOne({ email });
          if (!user) {
            return sendJson(res, 401, { message: 'Invalid email or password.' });
          }
          if (user.active === false) {
            return sendJson(res, 403, { message: 'This account has been deactivated.' });
          }
          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) {
            return sendJson(res, 401, { message: 'Invalid email or password.' });
          }
          const token = signToken(user);
          return sendJson(res, 200, { token, user: toAuthUser(user) });
        }

        // ---------- USERS (Admin: account management) ----------
        if (pathname === '/api/users' && req.method === 'GET') {
          const allUsers = await users.find({}).toArray();
          const shaped = allUsers.map(u => ({
            _id: u._id.toString(),
            name: u.name,
            email: u.email,
            role: u.role,
            active: u.active !== false
          }));
          return sendJson(res, 200, shaped);
        }

        {
          const params = matchRoute('/api/users/:id/status', pathname);
          if (params && req.method === 'PATCH') {
            const { active } = await readBody(req);
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid user id.' });

            await users.updateOne({ _id: objId }, { $set: { active: !!active } });
            const updated = await users.findOne({ _id: objId });
            if (!updated) return sendJson(res, 404, { message: 'User not found.' });

            return sendJson(res, 200, {
              _id: updated._id.toString(),
              name: updated.name,
              email: updated.email,
              role: updated.role,
              active: updated.active !== false
            });
          }
        }

        // ---------- ACCOUNT (Customer: own profile CRUD) ----------
        if (pathname === '/api/account' && req.method === 'GET') {
          const email = query.get('email');
          if (!email) return sendJson(res, 400, { message: 'Email is required.' });
          const user = await users.findOne({ email });
          if (!user) return sendJson(res, 404, { message: 'Account not found.' });
          return sendJson(res, 200, {
            name: user.name, email: user.email, phone: user.phone || '', address: user.address || ''
          });
        }

        if (pathname === '/api/account' && req.method === 'PUT') {
          const { email, name, phone, address } = await readBody(req);
          if (!email) return sendJson(res, 400, { message: 'Email is required.' });
          await users.updateOne({ email }, { $set: { name, phone, address } });
          const updated = await users.findOne({ email });
          return sendJson(res, 200, {
            name: updated.name, email: updated.email, phone: updated.phone || '', address: updated.address || ''
          });
        }

        if (pathname === '/api/account' && req.method === 'DELETE') {
          const { email } = await readBody(req);
          if (!email) return sendJson(res, 400, { message: 'Email is required.' });
          await users.deleteOne({ email });
          return sendJson(res, 200, { message: 'Account deleted.' });
        }

        // ---------- STORES ----------
        if (pathname === '/api/stores' && req.method === 'GET') {
          const ownerEmail = query.get('ownerEmail');
          const filter = ownerEmail ? { ownerEmail } : {};
          const allStores = await stores.find(filter).toArray();
          return sendJson(res, 200, allStores.map(s => ({ ...s, _id: s._id.toString() })));
        }

        if (pathname === '/api/stores' && req.method === 'POST') {
          const { name, description, address, lat, lng, ownerEmail, status } = await readBody(req);
          if (!name || !ownerEmail) return sendJson(res, 400, { message: 'Name and owner email are required.' });
          const newStore = {
            name, description: description || '', address: address || '',
            lat: lat ?? null, lng: lng ?? null, ownerEmail,
            status: status || 'pending', createdAt: new Date()
          };
          const result = await stores.insertOne(newStore);
          return sendJson(res, 201, { ...newStore, _id: result.insertedId.toString() });
        }

        {
          const params = matchRoute('/api/stores/:id/status', pathname);
          if (params && req.method === 'PATCH') {
            const { status } = await readBody(req);
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid store id.' });
            await stores.updateOne({ _id: objId }, { $set: { status } });
            const updated = await stores.findOne({ _id: objId });
            if (!updated) return sendJson(res, 404, { message: 'Store not found.' });
            return sendJson(res, 200, { ...updated, _id: updated._id.toString() });
          }
        }

        {
          const params = matchRoute('/api/stores/:id', pathname);
          if (params && req.method === 'GET') {
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid store id.' });
            const store = await stores.findOne({ _id: objId });
            if (!store) return sendJson(res, 404, { message: 'Store not found.' });
            return sendJson(res, 200, { ...store, _id: store._id.toString() });
          }
          if (params && req.method === 'PUT') {
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid store id.' });
            const updates = await readBody(req);
            delete updates._id;
            await stores.updateOne({ _id: objId }, { $set: updates });
            const updated = await stores.findOne({ _id: objId });
            return sendJson(res, 200, { ...updated, _id: updated._id.toString() });
          }
        }

        // ---------- CATEGORIES ----------
        if (pathname === '/api/categories' && req.method === 'GET') {
          const storeId = query.get('storeId');
          if (!storeId) return sendJson(res, 400, { message: 'storeId is required.' });
          const cats = await categories.find({ storeId }).toArray();
          return sendJson(res, 200, cats.map(c => ({ ...c, _id: c._id.toString() })));
        }

        if (pathname === '/api/categories' && req.method === 'POST') {
          const { storeId, name } = await readBody(req);
          if (!storeId || !name) return sendJson(res, 400, { message: 'storeId and name are required.' });
          const newCat = { storeId, name, createdAt: new Date() };
          const result = await categories.insertOne(newCat);
          return sendJson(res, 201, { ...newCat, _id: result.insertedId.toString() });
        }

        {
          const params = matchRoute('/api/categories/:id', pathname);
          if (params && req.method === 'PUT') {
            const { name } = await readBody(req);
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid category id.' });
            await categories.updateOne({ _id: objId }, { $set: { name } });
            const updated = await categories.findOne({ _id: objId });
            if (!updated) return sendJson(res, 404, { message: 'Category not found.' });
            return sendJson(res, 200, { ...updated, _id: updated._id.toString() });
          }
          if (params && req.method === 'DELETE') {
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid category id.' });
            await categories.deleteOne({ _id: objId });
            return sendJson(res, 200, { message: 'Category deleted.' });
          }
        }

        // ---------- PRODUCTS ----------
        if (pathname === '/api/products' && req.method === 'GET') {
          const storeId = query.get('storeId');
          const filter = storeId ? { storeId } : {};
          const allProducts = await products.find(filter).toArray();
          return sendJson(res, 200, allProducts.map(p => ({ ...p, _id: p._id.toString() })));
        }

        if (pathname === '/api/products' && req.method === 'POST') {
          const body = await readBody(req);
          if (!body.name || !body.storeId) return sendJson(res, 400, { message: 'name and storeId are required.' });
          const newProduct = {
            name: body.name,
            description: body.description || '',
            price: Number(body.price) || 0,
            stock: Number(body.stock) || 0,
            storeId: body.storeId,
            categoryId: body.categoryId || null,
            createdAt: new Date()
          };
          const result = await products.insertOne(newProduct);
          return sendJson(res, 201, { ...newProduct, _id: result.insertedId.toString() });
        }

        {
          const params = matchRoute('/api/products/:id', pathname);
          if (params && req.method === 'PUT') {
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid product id.' });
            const updates = await readBody(req);
            delete updates._id;
            await products.updateOne({ _id: objId }, { $set: updates });
            const updated = await products.findOne({ _id: objId });
            return sendJson(res, 200, { ...updated, _id: updated._id.toString() });
          }
          if (params && req.method === 'DELETE') {
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid product id.' });
            await products.deleteOne({ _id: objId });
            return sendJson(res, 200, { message: 'Product deleted.' });
          }
        }

        // ---------- ORDERS ----------
        if (pathname === '/api/orders' && req.method === 'GET') {
          const customerEmail = query.get('customerEmail');
          if (!customerEmail) return sendJson(res, 400, { message: 'customerEmail is required.' });
          const customerOrders = await orders.find({ customerEmail }).sort({ createdAt: -1 }).toArray();
          return sendJson(res, 200, customerOrders.map(o => ({ ...o, _id: o._id.toString() })));
        }

        if (pathname === '/api/orders' && req.method === 'POST') {
          const { customerEmail, storeId, items, total } = await readBody(req);
          if (!customerEmail || !storeId || !items || !items.length) {
            return sendJson(res, 400, { message: 'customerEmail, storeId, and items are required.' });
          }
          const newOrder = {
            customerEmail, storeId, items, total: Number(total) || 0,
            status: 'Order Placed', createdAt: new Date()
          };
          const result = await orders.insertOne(newOrder);
          return sendJson(res, 201, { ...newOrder, _id: result.insertedId.toString() });
        }

        {
          const params = matchRoute('/api/orders/:id/status', pathname);
          if (params && req.method === 'PATCH') {
            const { status } = await readBody(req);
            const objId = toObjectId(params.id);
            if (!objId) return sendJson(res, 400, { message: 'Invalid order id.' });
            await orders.updateOne({ _id: objId }, { $set: { status } });
            const updated = await orders.findOne({ _id: objId });
            if (!updated) return sendJson(res, 404, { message: 'Order not found.' });
            return sendJson(res, 200, { ...updated, _id: updated._id.toString() });
          }
        }

        // ---------- MESSAGES ----------
        if (pathname === '/api/messages/conversations' && req.method === 'GET') {
          const customerEmail = query.get('customerEmail');
          if (!customerEmail) return sendJson(res, 400, { message: 'customerEmail is required.' });

          const customerMessages = await messages
            .find({ customerEmail })
            .sort({ createdAt: -1 })
            .toArray();

          const storeIds = [...new Set(customerMessages.map(m => m.storeId))];
          const relatedStores = await stores
            .find({ _id: { $in: storeIds.map(toObjectId).filter(Boolean) } })
            .toArray();
          const storeNameMap = Object.fromEntries(relatedStores.map(s => [s._id.toString(), s.name]));

          const conversations = storeIds.map(storeId => {
            const lastMsg = customerMessages.find(m => m.storeId === storeId);
            return {
              storeId,
              storeName: storeNameMap[storeId] || 'Unknown store',
              lastMessage: lastMsg?.text || '',
              lastAt: lastMsg?.createdAt || null
            };
          });

          return sendJson(res, 200, conversations);
        }

       if (pathname === '/api/messages/store-conversations' && req.method === 'GET') {
          const storeId = query.get('storeId');
          if (!storeId) return sendJson(res, 400, { message: 'storeId is required.' });

          const storeMessages = await messages
            .find({ storeId })
            .sort({ createdAt: -1 })
            .toArray();

          const customerEmails = [...new Set(storeMessages.map(m => m.customerEmail))];

          const conversations = customerEmails.map(email => {
            const lastMsg = storeMessages.find(m => m.customerEmail === email);
            return {
              customerEmail: email,
              lastMessage: lastMsg?.text || '',
              lastAt: lastMsg?.createdAt || null
            };
          });

          return sendJson(res, 200, conversations);
        }

        if (pathname === '/api/messages' && req.method === 'GET') {
          const storeId = query.get('storeId');
          const customerEmail = query.get('customerEmail');
          if (!storeId || !customerEmail) return sendJson(res, 400, { message: 'storeId and customerEmail are required.' });
          const thread = await messages.find({ storeId, customerEmail }).sort({ createdAt: 1 }).toArray();
          return sendJson(res, 200, thread.map(m => ({ ...m, _id: m._id.toString() })));
        }
        
        if (pathname === '/api/messages' && req.method === 'POST') {
          const { storeId, customerEmail, sender, text } = await readBody(req);
          if (!storeId || !customerEmail || !sender || !text) {
            return sendJson(res, 400, { message: 'storeId, customerEmail, sender, and text are required.' });
          }
          const newMessage = { storeId, customerEmail, sender, text, createdAt: new Date() };
          const result = await messages.insertOne(newMessage);
          return sendJson(res, 201, { ...newMessage, _id: result.insertedId.toString() });
        }

        // ---------- Fallback ----------
        return sendJson(res, 404, { error: 'Not Found' });

      } catch (error) {
        console.error('Request error:', error);
        return sendJson(res, 500, { error: 'Internal server error' });
      }
    });

    server.listen(PORT, () => {
      console.log(`Server is listening on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error('Failed to start the server or connect to MongoDB:', error);
    process.exit(1);
  }
}

startServer();