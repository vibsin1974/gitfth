const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const multer = require('multer');

const db = require('./db');

const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_PASSWORD) {
  console.warn(
    '[경고] ADMIN_PASSWORD 환경변수가 설정되지 않아 기본값(admin1234)을 사용합니다. ' +
      '운영 환경에서는 반드시 환경변수로 별도 비밀번호를 지정하세요.'
  );
}
if (!SESSION_SECRET) {
  console.warn(
    '[경고] SESSION_SECRET 환경변수가 설정되지 않아 임시 값을 사용합니다. ' +
      '서버를 재시작하면 기존 로그인 세션이 무효화됩니다.'
  );
}

const effectiveAdminPassword = ADMIN_PASSWORD || 'admin1234';
const effectiveSessionSecret = SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const app = express();
app.use(express.json());
app.use(
  session({
    secret: effectiveSessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' },
  })
);
app.use(express.static(path.join(__dirname, 'public')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueName = crypto.randomUUID() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});
const upload = multer({ storage, limits: { fileSize: MAX_FILE_SIZE } });

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ error: '관리자 권한이 필요합니다.' });
}

app.get('/api/files', (req, res) => {
  const files = db
    .prepare('SELECT id, original_name, size, uploaded_at FROM files ORDER BY uploaded_at DESC')
    .all();
  res.json(files);
});

app.get('/api/files/:id/download', (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
  if (!file) {
    return res.status(404).json({ error: '파일을 찾을 수 없습니다.' });
  }
  const filePath = path.join(UPLOAD_DIR, file.stored_name);
  res.download(filePath, file.original_name, (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: '파일을 찾을 수 없습니다.' });
    }
  });
});

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password === effectiveAdminPassword) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  return res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/admin/session', (req, res) => {
  res.json({ isAdmin: Boolean(req.session && req.session.isAdmin) });
});

app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '업로드할 파일이 없습니다.' });
  }
  db.prepare(
    'INSERT INTO files (original_name, stored_name, size, uploaded_at) VALUES (?, ?, ?, ?)'
  ).run(req.file.originalname, req.file.filename, req.file.size, new Date().toISOString());
  res.json({ ok: true });
});

app.delete('/api/admin/files/:id', requireAdmin, (req, res) => {
  const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
  if (!file) {
    return res.status(404).json({ error: '파일을 찾을 수 없습니다.' });
  }
  const filePath = path.join(UPLOAD_DIR, file.stored_name);
  fs.unlink(filePath, () => {});
  db.prepare('DELETE FROM files WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: '파일 크기가 50MB를 초과했습니다.' });
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(`자료실 서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
});
