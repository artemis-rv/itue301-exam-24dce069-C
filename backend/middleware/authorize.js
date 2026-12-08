// Use after authGuard: authorize('agent') or authorize('agent', 'admin')
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'You are not allowed to perform this action' });
    }
    next();
  };
}

module.exports = authorize;
