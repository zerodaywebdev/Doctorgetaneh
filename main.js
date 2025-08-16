function openForm(){ document.getElementById('modal').classList.remove('hidden'); }
function closeForm(){ document.getElementById('modal').classList.add('hidden'); }

const form = document.getElementById('regForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const subjects = Array.from(document.querySelectorAll('input[type=checkbox]:checked')).map(cb => cb.value);
  const payload = {
    student_name: fd.get('student_name'),
    email: fd.get('email'),
    phone: fd.get('phone'),
    grade: Number(fd.get('grade')),
    subjects,
    preferred_mode: fd.get('preferred_mode'),
    guardian_name: fd.get('guardian_name'),
    notes: fd.get('notes')
  };
  document.getElementById('error').textContent = '';
  document.getElementById('success').textContent = '';
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const msg = (data && (data.errors || data.error)) || ['Failed to submit'];
      document.getElementById('error').textContent = Array.isArray(msg) ? msg.join(', ') : msg;
    } else {
      document.getElementById('success').textContent = `Thanks! Your reference: ${data.ref}`;
      form.reset();
      setTimeout(()=>{ closeForm(); }, 1200);
    }
  } catch (err) {
    document.getElementById('error').textContent = 'Network error. Please try again.';
  }
});
