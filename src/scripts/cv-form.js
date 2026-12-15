// Careers page: the "Join Us" dialog and its CV form. The browser checks the required fields;
// this script adds the file checks.
const dialog = document.getElementById('cv-dialog');
const form = dialog.querySelector('form');
const fileInput = form.querySelector('[type="file"]');
const fileLabel = document.getElementById('file-label');
const response = form.querySelector('.form-response');
const maxSize = 10 * 1024 * 1024;

function checkFile() {
  const file = fileInput.files[0];
  let error = '';
  if (file && !/\.(pdf|docx?)$/i.test(file.name)) error = 'Choose a PDF, DOC or DOCX file.';
  else if (file && file.size > maxSize) error = 'Choose a file smaller than or equal to 10 MB.';
  fileLabel.textContent = file ? file.name : 'Choose a file';
  fileInput.setCustomValidity(error);
  if (error) fileInput.reportValidity();
}

fileInput.addEventListener('change', checkFile);
form.addEventListener('input', () => { response.textContent = ''; });
form.addEventListener('submit', event => {
  if (form.hasAttribute('action')) {
    response.textContent = 'Sending application…';
    return;
  }
  // No form service is set in site.config.ts, so nothing can be sent.
  event.preventDefault();
  response.textContent = `Online applications are not open yet. ${fileInput.files[0].name} was not sent.`;
});

document.querySelector('[data-open="cv-dialog"]').addEventListener('click', () => dialog.showModal());
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  const inside = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
  if (event.target === dialog && !inside) dialog.close(); // a click on the backdrop
});
dialog.addEventListener('close', () => {
  form.reset();
  checkFile();
  response.textContent = '';
});
