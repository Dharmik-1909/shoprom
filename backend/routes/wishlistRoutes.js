const router = require('express').Router();
const c = require('../controllers/wishlistController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.route('/').get(c.get).post(c.add);
router.delete('/:productId', c.remove);
module.exports = router;
