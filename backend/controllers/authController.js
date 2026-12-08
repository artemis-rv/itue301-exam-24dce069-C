const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

// The only customer fields that ever leave the server (no password hash)
function publicCustomer(customer) {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  };
}

const isText = (value) => typeof value === 'string' && value.trim() !== '';

// POST /api/v1/auth/register
async function register(req, res) {
  const { name, email, password, phone } = req.body || {};

  // Accepting only strings blocks NoSQL injection such as { "email": { "$gt": "" } }
  if (!isText(name) || !isText(email) || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'Name, email and a password of at least 8 characters are required',
    });
  }

  const hash = await bcrypt.hash(password, 10);

  // role is deliberately not read from the body: every registration is a customer
  const customer = await Customer.create({
    name,
    email,
    password: hash,
    phone: isText(phone) ? phone : undefined,
  });

  res.status(201).json({ success: true, customer: publicCustomer(customer) });
}

// POST /api/v1/auth/login
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!isText(email) || typeof password !== 'string' || password === '') {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // password is select: false in the schema, so it must be requested explicitly
  const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
  const passwordMatches = customer && (await bcrypt.compare(password, customer.password));

  // Same message for both cases so an attacker cannot learn which emails exist
  if (!passwordMatches) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  res.status(200).json({ success: true, token, customer: publicCustomer(customer) });
}

module.exports = { register, login };
