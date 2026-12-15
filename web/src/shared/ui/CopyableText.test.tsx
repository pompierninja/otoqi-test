import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPY_FEEDBACK_MS } from './ui.constants';
import { CopyableText } from './CopyableText';

const ID = 'TRP-003';
const LABEL = 'Transport ID';
const COPY_BUTTON = `Copy ${LABEL} ${ID}`;

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

async function clickCopy(): Promise<void> {
  // The copy resolves a promise, then sets state: flush both inside act.
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: COPY_BUTTON }));
    await Promise.resolve();
  });
}

describe('CopyableText', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('copies the text and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);
    render(<CopyableText text={ID} label={LABEL} />);

    await clickCopy();

    expect(writeText).toHaveBeenCalledWith(ID);
    expect(screen.getByText('Copied')).toBeInTheDocument();
  });

  it('says so when the clipboard refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    render(<CopyableText text={ID} label={LABEL} />);

    await clickCopy();

    expect(screen.getByText('Could not copy')).toBeInTheDocument();
  });

  it('says so when the page has no clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<CopyableText text={ID} label={LABEL} />);

    await clickCopy();

    expect(screen.getByText('Could not copy')).toBeInTheDocument();
  });

  it('returns to rest after a moment', async () => {
    stubClipboard(() => Promise.resolve());
    render(<CopyableText text={ID} label={LABEL} />);

    await clickCopy();
    act(() => {
      vi.advanceTimersByTime(COPY_FEEDBACK_MS);
    });

    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });
});
