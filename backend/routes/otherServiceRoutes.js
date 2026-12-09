const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
    getOtherServices,
    getOtherServiceById,
    getAllOtherServicesAdmin,
    seedDefaultOtherServices,
    getOtherServiceCategories,
    updateOtherServiceCategories,
    createOtherService,
    updateOtherService,
    deleteOtherService,
    createOtherServiceOrder,
    getOtherServiceOrdersAdmin,
    updateOtherServiceOrder,
    deleteOtherServiceOrder,
    downloadOrderFinalProof
} = require('../controllers/otherServiceController');

// Public routes
router.get('/', getOtherServices);
router.get('/categories', getOtherServiceCategories);
router.post('/orders', upload.any(), createOtherServiceOrder);
router.get('/orders/:id/download-proof', downloadOrderFinalProof);

// Protected Admin routes (must come before /:id)
router.get('/admin/all', protect, getAllOtherServicesAdmin);
router.post('/admin/seed', protect, seedDefaultOtherServices);
router.put('/admin/categories', protect, updateOtherServiceCategories);
router.get('/orders/admin', protect, getOtherServiceOrdersAdmin);
router.put('/orders/:id', protect, upload.single('finalProof'), updateOtherServiceOrder);
router.delete('/orders/:id', protect, deleteOtherServiceOrder);

router.post('/', protect, upload.single('image'), createOtherService);
router.put('/:id', protect, upload.single('image'), updateOtherService);
router.delete('/:id', protect, deleteOtherService);

// Public single-item lookup
router.get('/:id', getOtherServiceById);

module.exports = router;
