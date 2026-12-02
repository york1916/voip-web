const segments = window.location.pathname.split('/').filter(Boolean);
const rawName = decodeURIComponent(segments[segments.length - 1] || 'user');
document.querySelector('#greeting').textContent = `Hello, ${rawName}!`;