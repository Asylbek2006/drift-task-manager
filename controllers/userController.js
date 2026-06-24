async function getProfile(req, res, next) {
  try {
    res.status(200).json({
      success: true,
      data: { user: req.user }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile };
