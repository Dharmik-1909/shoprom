const router = require('express').Router();
const multer = require('multer');
const c = require('../controllers/adminController');
const products = require('../controllers/productController');
const collections = require('../controllers/collectionController');
const { protect } = require('../middleware/authMiddleware');
const admin = require('../middleware/adminMiddleware');
const upload = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, f, cb) => (/^image\/(jpeg|png|webp|gif)$/.test(f.mimetype) ? cb(null, true) : cb(Object.assign(new Error('Only JPG, PNG, WEBP or GIF images are allowed'), { status: 400 }))),
});
router.use(protect, admin);
router.get('/stats', c.stats);
router.get('/customers', c.customers);
router.get('/customers/:id/orders', c.customerOrders);
router.get('/products', products.adminList);
router.get('/products/:id', products.adminGetOne);
router.get('/collections', collections.adminList);
router.get('/inventory', c.inventory);
router.put('/inventory/:id', c.updateStock);
router.post('/upload', upload.single('image'), c.upload);
router.post('/upload/delete', c.deleteImage);
module.exports = router;
