/* ─── NAVBAR SCROLL ─── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 30);
});

/* ─── MOBILE MENU ─── */
function toggleMenu() {
  document.getElementById('mobile-menu').classList.toggle('open');
}
function closeMenu() {
  document.getElementById('mobile-menu').classList.remove('open');
}

/* ─── DATE: min = tomorrow, plus validation ─── */
const dateInput = document.getElementById('date');
const dateError = document.getElementById('dateError');

// Set min to tomorrow
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const yyyy = tomorrow.getFullYear();
const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
const dd = String(tomorrow.getDate()).padStart(2, '0');
const minDate = yyyy + '-' + mm + '-' + dd;
dateInput.setAttribute('min', minDate);

// Also set default value to tomorrow for convenience
dateInput.value = minDate;

// Additional validation on blur to catch manual typing
dateInput.addEventListener('blur', function() {
  const val = this.value;
  if (val) {
    const selected = new Date(val);
    const today = new Date();
    today.setHours(0,0,0,0);
    if (selected <= today) {
      dateError.classList.add('show');
      this.style.borderColor = '#e74c3c';
    } else {
      dateError.classList.remove('show');
      this.style.borderColor = '';
    }
  }
});

/* ─── FADE-UP ANIMATION ─── */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

/* ─── BOOKING FORM SUBMIT ─── */
const form = document.getElementById('bookingForm');
const successMsg = document.getElementById('success-msg');
const successDetails = document.getElementById('success-details');
const btnLabel = document.getElementById('btn-label');
const checkboxError = document.getElementById('checkboxError');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  // ── 1. Validate checkboxes ──
  const checkboxes = document.querySelectorAll('.checkbox-item input[type="checkbox"]');
  const checked = Array.from(checkboxes).filter(cb => cb.checked);
  if (checked.length === 0) {
    checkboxError.classList.add('show');
    // scroll to error
    document.querySelector('.service-checkbox-group').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  } else {
    checkboxError.classList.remove('show');
  }

  // ── 2. Validate date (future) ──
  const dateVal = dateInput.value;
  if (dateVal) {
    const selected = new Date(dateVal);
    const today = new Date();
    today.setHours(0,0,0,0);
    if (selected <= today) {
      dateError.classList.add('show');
      dateInput.style.borderColor = '#e74c3c';
      dateInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    } else {
      dateError.classList.remove('show');
      dateInput.style.borderColor = '';
    }
  }

  /* Basic validation for other fields */
  const fname   = document.getElementById('fname').value.trim();
  const phone   = document.getElementById('phone').value.trim();
  const time    = document.getElementById('time').value;

  if (!fname || !phone || !time) {
    alert('Please fill in all required fields.');
    return;
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    alert('Please enter a valid 10-digit Indian mobile number.');
    return;
  }

  btnLabel.textContent = '⏳ Submitting…';

  const email = document.getElementById('email').value.trim();
  const note  = document.getElementById('note').value.trim();
  const formattedDate = new Date(dateVal).toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  // ── Build service string (comma-separated) ──
  const serviceList = checked.map(cb => cb.value).join(', ');

  /* ── Email via FormSubmit.co ── */
  const formData = new FormData();
  formData.append('Name', fname);
  formData.append('Phone', phone);
  formData.append('Email', email || 'Not provided');
  formData.append('Service', serviceList);
  formData.append('Date', formattedDate);
  formData.append('Time', time);
  formData.append('Special Requests', note || 'None');
  formData.append('_subject', `New Booking from ${fname} – Mohini's Salon`);
  formData.append('_captcha', 'false');
  formData.append('_template', 'table');

  /* ── Google Sheets Integration ── */
  const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycbxS_EKj6DO5a2LwMKth2mklEzAz4gCy--jzSKIRyqtFxyC8_l0XyAXrhpCYR0q3gQidjw/exec';

  let submitted = false;

  /* Send to Email (FormSubmit) */
  try {
    const res = await fetch('https://formsubmit.co/arnabrupam2001@gmail.com', {
      method: 'POST',
      body: formData
    });
    if (res.ok) submitted = true;
  } catch (_) {}

  /* Send to Google Sheets */
  try {
    await fetch(GOOGLE_SHEET_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        fname, 
        phone, 
        email: email || 'Not provided', 
        service: serviceList, 
        date: formattedDate, 
        time, 
        note: note || 'None' 
      })
    });
    submitted = true;
  } catch (_) {}

  /* Show success message */
  successDetails.textContent = `Thank you, ${fname}! Your appointment for ${serviceList} on ${formattedDate} at ${time} has been received.`;
  form.style.display = 'none';
  successMsg.style.display = 'block';

  /* Save to localStorage as backup */
  const bookings = JSON.parse(localStorage.getItem('mohini_bookings') || '[]');
  bookings.push({ fname, phone, email, service: serviceList, date: formattedDate, time, note, submittedAt: new Date().toISOString() });
  localStorage.setItem('mohini_bookings', JSON.stringify(bookings));

  btnLabel.textContent = '✦ Confirm My Appointment';
});

/* ─── SERVICE FILTER TABS (Services section) ─── */
document.addEventListener('DOMContentLoaded', function () {
  const filterTabs = document.querySelectorAll('.service-filter-bar .filter-tab');
  const serviceCards = document.querySelectorAll('.service-card');

  function applyServiceFilter(selected) {
    serviceCards.forEach(card => {
      if (selected === 'all' || card.dataset.category === selected) {
        card.style.display = '';
        // Re-trigger fade-up animation
        card.classList.remove('visible');
        setTimeout(() => {
          card.classList.add('visible');
        }, 10);
      } else {
        card.style.display = 'none';
      }
    });
  }

  filterTabs.forEach(tab => {
    tab.addEventListener('click', function () {
      filterTabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      applyServiceFilter(this.dataset.filter);
    });
  });

  // Apply default active tab's filter immediately on page load
  const defaultServiceTab = document.querySelector('.service-filter-bar .filter-tab.active');
  if (defaultServiceTab) applyServiceFilter(defaultServiceTab.dataset.filter);
});

/* ─── CHECKBOX FILTER TABS (Booking form "Select Services") ─── */
document.addEventListener('DOMContentLoaded', function () {
  const checkboxFilterTabs = document.querySelectorAll('.checkbox-filter-bar .filter-tab');
  const checkboxItems = document.querySelectorAll('.checkbox-item');

  function applyCheckboxFilter(selected) {
    checkboxItems.forEach(item => {
      item.style.display = (selected === 'all' || item.dataset.category === selected) ? '' : 'none';
    });
  }

  checkboxFilterTabs.forEach(tab => {
    tab.addEventListener('click', function () {
      checkboxFilterTabs.forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      applyCheckboxFilter(this.dataset.filter);
    });
  });

  // Apply default active tab's filter immediately on page load
  const defaultCheckboxTab = document.querySelector('.checkbox-filter-bar .filter-tab.active');
  if (defaultCheckboxTab) applyCheckboxFilter(defaultCheckboxTab.dataset.filter);
});