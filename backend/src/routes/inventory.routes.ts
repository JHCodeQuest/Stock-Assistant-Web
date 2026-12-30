import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { 
  addInventory,
  getInventory, 
  searchInventory,
  matchImage,
  updateStock, 
  getLowStockItems,
  getInventoryHistory 
} from '../controllers/inventory.controller';

import {
  validateBody,
  validateParams,
  validateQuery,
  inventoryBody,
  adjustmentBody,
  matchImageBody,
  productIdParams,
  searchQuery,
} from '../middleware/validation';

const router = Router();

router.use(authenticate);

router.post('/add', requireRole('admin'), validateBody(inventoryBody), addInventory);
router.get('/', getInventory);
router.get('/search', validateQuery(searchQuery), searchInventory);
router.post('/match-image', validateBody(matchImageBody), matchImage);
router.post('/adjust', requireRole('admin', 'staff'), validateBody(adjustmentBody), updateStock);
router.get('/low-stock', getLowStockItems);
router.get('/history/:productId', validateParams(productIdParams), getInventoryHistory);

export default router;
