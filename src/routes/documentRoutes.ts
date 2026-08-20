import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  createDocument,
  deleteDocument,
  getDocument,
  importDocument,
  listDocuments,
  shareDocument,
  updateDocument,
} from '../controllers/documentController';

const router = Router();

router.use(requireAuth);

router.get('/', listDocuments);
router.post('/', createDocument);
router.post('/import', importDocument);
router.get('/:id', getDocument);
router.put('/:id', updateDocument);
router.delete('/:id', deleteDocument);
router.post('/:id/share', shareDocument);

export default router;
