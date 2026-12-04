function preventCaching(res) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
}

function requireAuth(req, res, next) {
  preventCaching(res);
  if (req.session.user) return next();
  if (req.path.indexOf('/api/') === 0) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  res.redirect('/login');
}

function requireGuest(req, res, next) {
  preventCaching(res);
  if (req.session.user) return res.redirect('/dashboard');
  next();
}

module.exports = { requireAuth, requireGuest, preventCaching };
