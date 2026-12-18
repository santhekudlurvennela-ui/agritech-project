import jwt from 'jsonwebtoken';

// Sign JWT with user ID and role claim
const generateToken = (id, role = 'user') => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'fallback_secret_key', {
    expiresIn: '30d'
  });
};

export default generateToken;
