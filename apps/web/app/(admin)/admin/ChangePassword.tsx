'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Icon } from './Icon';

function passwordError(error: unknown) {
  switch ((error as { code?: string })?.code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
      return 'The current password is incorrect.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a stronger password that meets your account’s password requirements.';
    case 'auth/requires-recent-login':
    case 'auth/user-token-expired':
    case 'auth/user-disabled':
      return 'Sign in again before changing your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes before trying again.';
    case 'auth/network-request-failed':
      return 'Check your connection and try again.';
    default:
      return 'Could not change your password. Try again.';
  }
}

export function ChangePassword({ user, onClose, onSuccess }: {
  user: User;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const currentPassword = useRef<HTMLInputElement>(null);
  const title = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      element.showModal();
      currentPassword.current?.focus();
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !user.email) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = String(data.get('currentPassword') ?? '');
    const next = String(data.get('newPassword') ?? '');
    setError('');
    if (next !== data.get('confirmation')) {
      setError('The new passwords do not match.');
      const confirmation = form.elements.namedItem('confirmation');
      if (confirmation instanceof HTMLInputElement) confirmation.focus();
      return;
    }
    if (current === next) {
      setError('Choose a new password that differs from your current password.');
      return;
    }
    setBusy(true);
    try {
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = await import('firebase/auth');
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      form.reset();
      onSuccess();
      dialog.current?.close();
    } catch (failure) {
      setError(passwordError(failure));
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialog} className="modal password-dialog" aria-labelledby={title} onClose={onClose}
    onCancel={event => { if (busy) event.preventDefault(); }}>
    <header className="modal-head">
      <h2 id={title}>Change password</h2>
      <button className="iconbtn" type="button" aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()}><Icon name="close"/></button>
    </header>
    <form onSubmit={submit}>
      <fieldset className="modal-body" disabled={busy}>
        <div className="field"><label htmlFor={title + '-current'}>Current password</label>
          <input className="input" id={title + '-current'} name="currentPassword" type="password" autoComplete="current-password" ref={currentPassword} required/></div>
        <div className="field"><label htmlFor={title + '-new'}>New password</label>
          <input className="input" id={title + '-new'} name="newPassword" type="password" autoComplete="new-password" required/></div>
        <div className="field"><label htmlFor={title + '-confirmation'}>Confirm new password</label>
          <input className="input" id={title + '-confirmation'} name="confirmation" type="password" autoComplete="new-password" required/></div>
        {error && <p className="msg" role="alert">{error}</p>}
      </fieldset>
      <div className="modal-foot">
        <button className="btn" type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
        <button className="btn gold" type="submit" disabled={busy}>{busy ? 'Changing password…' : 'Save password'}</button>
      </div>
    </form>
  </dialog>;
}
