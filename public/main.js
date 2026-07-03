let isAdmin = false;

const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const loginForm = document.getElementById('login-form');
const loginPassword = document.getElementById('login-password');
const loginSubmit = document.getElementById('login-submit');
const loginError = document.getElementById('login-error');
const uploadForm = document.getElementById('upload-form');
const uploadInput = document.getElementById('upload-input');
const uploadSubmit = document.getElementById('upload-submit');
const uploadError = document.getElementById('upload-error');
const fileList = document.getElementById('file-list');
const deleteColHeader = document.getElementById('delete-col-header');
const emptyMessage = document.getElementById('empty-message');

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleString('ko-KR');
}

function updateAuthUI() {
  loginBtn.classList.toggle('hidden', isAdmin);
  logoutBtn.classList.toggle('hidden', !isAdmin);
  uploadForm.classList.toggle('hidden', !isAdmin);
  deleteColHeader.classList.toggle('hidden', !isAdmin);
  if (!isAdmin) {
    loginForm.classList.add('hidden');
  }
}

async function checkSession() {
  const res = await fetch('/api/admin/session');
  const data = await res.json();
  isAdmin = data.isAdmin;
  updateAuthUI();
}

async function loadFiles() {
  const res = await fetch('/api/files');
  const files = await res.json();
  fileList.innerHTML = '';
  emptyMessage.classList.toggle('hidden', files.length > 0);

  for (const file of files) {
    const tr = document.createElement('tr');

    const nameTd = document.createElement('td');
    nameTd.textContent = file.original_name;
    tr.appendChild(nameTd);

    const sizeTd = document.createElement('td');
    sizeTd.textContent = formatSize(file.size);
    tr.appendChild(sizeTd);

    const dateTd = document.createElement('td');
    dateTd.textContent = formatDate(file.uploaded_at);
    tr.appendChild(dateTd);

    const downloadTd = document.createElement('td');
    const downloadLink = document.createElement('a');
    downloadLink.href = `/api/files/${file.id}/download`;
    downloadLink.textContent = '다운로드';
    downloadTd.appendChild(downloadLink);
    tr.appendChild(downloadTd);

    const deleteTd = document.createElement('td');
    deleteTd.classList.toggle('hidden', !isAdmin);
    if (isAdmin) {
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = '삭제';
      deleteBtn.className = 'danger';
      deleteBtn.addEventListener('click', () => deleteFile(file.id));
      deleteTd.appendChild(deleteBtn);
    }
    tr.appendChild(deleteTd);

    fileList.appendChild(tr);
  }
}

async function deleteFile(id) {
  if (!confirm('이 자료를 삭제하시겠습니까?')) return;
  const res = await fetch(`/api/admin/files/${id}`, { method: 'DELETE' });
  if (res.ok) {
    loadFiles();
  }
}

loginBtn.addEventListener('click', () => {
  loginForm.classList.toggle('hidden');
});

loginSubmit.addEventListener('click', async () => {
  loginError.textContent = '';
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: loginPassword.value }),
  });
  if (res.ok) {
    isAdmin = true;
    loginPassword.value = '';
    updateAuthUI();
    loadFiles();
  } else {
    const data = await res.json();
    loginError.textContent = data.error || '로그인에 실패했습니다.';
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  isAdmin = false;
  updateAuthUI();
  loadFiles();
});

uploadSubmit.addEventListener('click', async () => {
  uploadError.textContent = '';
  if (!uploadInput.files.length) {
    uploadError.textContent = '업로드할 파일을 선택하세요.';
    return;
  }
  const formData = new FormData();
  formData.append('file', uploadInput.files[0]);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
  if (res.ok) {
    uploadInput.value = '';
    loadFiles();
  } else {
    const data = await res.json();
    uploadError.textContent = data.error || '업로드에 실패했습니다.';
  }
});

checkSession().then(loadFiles);
