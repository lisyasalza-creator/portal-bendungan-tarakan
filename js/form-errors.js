export function siapkanKesalahanField(field, errorElement = null) {
  if (!errorElement) {
    errorElement = document.createElement('span');
    errorElement.id = `error-${field.id}`;
    errorElement.className = 'error error-admin';
    field.insertAdjacentElement('afterend', errorElement);
  }

  const describedBy = new Set(
    (field.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
  );
  describedBy.add(errorElement.id);
  field.setAttribute('aria-describedby', [...describedBy].join(' '));

  const clear = () => {
    field.removeAttribute('aria-invalid');
    errorElement.textContent = '';
  };
  field.addEventListener('input', clear);
  field.addEventListener('change', clear);

  return { field, error: errorElement };
}

export function tampilkanKesalahanBidang(kesalahan) {
  let pertama = null;
  kesalahan.forEach(({ field, error, message = '' }) => {
    error.textContent = message;
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (!pertama) pertama = field;
    } else {
      field.removeAttribute('aria-invalid');
    }
  });
  pertama?.focus();
  return pertama !== null;
}
