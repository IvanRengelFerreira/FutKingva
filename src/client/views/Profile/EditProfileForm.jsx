import { useState } from 'react';
import TextField from '../../components/TextField/TextField.jsx';
import Button from '../../components/Button/Button.jsx';
import { useFormSubmit } from '../../services/useFormSubmit.js';
import { updateProfile } from '../../services/profile.js';
import { useSession } from '../../context/SessionContext.jsx';
import { NAME_MAX, PASSWORD_MAX, validateProfileUpdate } from '../../../shared/validation/auth.js';

// «Editar perfil» de 12 · Mi perfil: cambiar el nombre y, si se quiere, la contraseña (pidiendo la actual).
// PATCH /api/me/profile, con las mismas reglas en los dos lados (validateProfileUpdate de shared/validation/auth.js).
export default function EditProfileForm({ profile, onCancel, onSaved }) {
  const { updateUser } = useSession();
  const [form, setForm] = useState({ name: profile.name, currentPassword: '', newPassword: '', repeat: '' });
  const { submitted, sending, serverFields, message, clearServerError, submit } = useFormSubmit();
  const errors = validateProfileUpdate(form);
  const errorOf = (field) => (submitted && errors[field]) || serverFields[field];

  const change = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    clearServerError(field);
  };

  function handleSubmit(event) {
    event.preventDefault();
    submit(async () => {
      const saved = await updateProfile({ ...form, name: form.name.trim() });
      updateUser({ name: saved.name, initials: saved.initials });
      onSaved(saved, Boolean(form.newPassword));
    }, errors);
  }

  return (
    <form id="profile-edit-form" className="profile-edit" onSubmit={handleSubmit} noValidate>
      <h2 className="profile-edit__title">Editar perfil</h2>
      <TextField
        label="Nombre de usuario"
        value={form.name}
        maxLength={NAME_MAX}
        autoComplete="nickname"
        error={errorOf('name')}
        onChange={change('name')}
      />
      <fieldset className="profile-edit__password">
        <legend>Cambiar contraseña (opcional)</legend>
        <TextField
          label="Contraseña actual"
          type="password"
          value={form.currentPassword}
          maxLength={PASSWORD_MAX}
          autoComplete="current-password"
          error={errorOf('currentPassword')}
          onChange={change('currentPassword')}
        />
        <TextField
          label="Contraseña nueva"
          type="password"
          value={form.newPassword}
          maxLength={PASSWORD_MAX}
          autoComplete="new-password"
          hint="Al menos 8 caracteres, con una letra y un número"
          error={errorOf('newPassword')}
          onChange={change('newPassword')}
        />
        <TextField
          label="Repite la contraseña nueva"
          type="password"
          value={form.repeat}
          maxLength={PASSWORD_MAX}
          autoComplete="new-password"
          error={errorOf('repeat')}
          onChange={change('repeat')}
        />
      </fieldset>
      {message && (
        <p className="profile-edit__error" role="alert">
          {message}
        </p>
      )}
      <div className="profile-edit__actions">
        <Button variant="tertiary" onClick={onCancel} disabled={sending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={sending}>
          {sending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}
