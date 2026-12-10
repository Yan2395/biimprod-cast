import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/casting-modal';

afterEach(cleanup);

function Harness() {
  const [open, setOpen] = useState(false);
  return <><Button onClick={() => setOpen(true)}>Open</Button>{open && <Modal title="Test" onClose={() => setOpen(false)}><input aria-label="Amount" /></Modal>}</>;
}

it('dismisses a casting dialog with Escape', async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'Open' }));
  const input = screen.getByRole('textbox', { name: 'Amount' });
  input.focus();
  fireEvent.keyDown(input, { key: 'Escape', code: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Amount' })).toBeNull());
});

it('prevents focus moving to background controls while a casting dialog is open', async () => {
  render(<Harness />);
  const background = screen.getByRole('button', { name: 'Open' });
  fireEvent.click(background);
  const input = screen.getByRole('textbox', { name: 'Amount' });
  input.focus();
  background.focus();
  await waitFor(() => expect(input).toHaveFocus());
});