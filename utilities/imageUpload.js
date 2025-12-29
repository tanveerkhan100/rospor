import multer from 'multer';
import path from 'path';
import fs from 'fs';

const upload = 'uploads';
if (!fs.existsSync(upload)) fs.mkdirSync(upload);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

export const uploadImage = multer({ storage });
