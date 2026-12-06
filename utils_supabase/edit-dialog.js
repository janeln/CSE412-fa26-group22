export function openEditDialog({ title, fields, onSave }) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'edit-dialog';

    const form = document.createElement('form');
    form.className = 'edit-dialog-form';

    const header = document.createElement('div');
    header.className = 'edit-dialog-header';

    const heading = document.createElement('h2');
    heading.textContent = title;

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'edit-dialog-close';
    closeButton.setAttribute('aria-label', 'Close edit window');
    closeButton.textContent = '\u00d7';

    const fieldGroup = document.createElement('div');
    fieldGroup.className = 'edit-dialog-fields';

    for (const field of fields) {
      const label = document.createElement('label');
      label.textContent = field.label;

      const control = field.rows
        ? document.createElement('textarea')
        : document.createElement('input');
      control.name = field.name;
      control.value = field.value ?? '';
      control.required = field.required !== false;

      if (field.rows) {
        control.rows = field.rows;
      } else {
        control.type = field.type || 'text';
      }

      label.append(control);
      fieldGroup.append(label);
    }

    const status = document.createElement('div');
    status.className = 'status edit-dialog-status';
    status.setAttribute('role', 'status');

    const actions = document.createElement('div');
    actions.className = 'edit-dialog-actions';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'secondary';
    cancelButton.textContent = 'Cancel';

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.textContent = 'Save changes';

    actions.append(cancelButton, saveButton);
    header.append(heading, closeButton);
    form.append(header, fieldGroup, status, actions);
    dialog.append(form);
    document.body.append(dialog);

    const close = () => dialog.close('cancel');
    closeButton.addEventListener('click', close);
    cancelButton.addEventListener('click', close);

    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'saved');
    }, { once: true });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      status.textContent = 'Saving changes...';
      saveButton.disabled = true;
      cancelButton.disabled = true;
      closeButton.disabled = true;

      const values = Object.fromEntries(new FormData(form).entries());

      try {
        const error = await onSave(values);
        if (error) throw error;
        dialog.close('saved');
      } catch (error) {
        status.textContent = `Could not save changes: ${error.message || 'Unknown error'}`;
        saveButton.disabled = false;
        cancelButton.disabled = false;
        closeButton.disabled = false;
      }
    });

    dialog.showModal();
    fieldGroup.querySelector('input, textarea')?.focus();
  });
}