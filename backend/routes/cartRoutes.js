const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
router.use(protect);
router.route('/').get(c.get).post(c.add);
router.post('/merge', c.merge);
router.route('/:itemId').put(c.update).delete(c.remove);
module.exports = router;
