import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { CameraToolbar } from '@/components/CameraToolbar';
import { CameraControlsProvider, useCameraControlsContext } from './CameraControlsProvider';

vi.mock('@react-three/drei', () => ({
  Html: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

function StateProbe() {
  const controls = useCameraControlsContext();

  return (
    <output
      aria-label="camera state"
      data-view-mode={controls.viewMode}
      data-labels-enabled={String(controls.labelsEnabled)}
      data-is-animating={String(controls.isAnimating)}
      data-request-id={controls.animationRequest?.id ?? ''}
    >
      <button
        type="button"
        onClick={() => {
          if (controls.animationRequest) {
            controls.completeAnimation(controls.animationRequest.id);
          }
        }}
      >
        Complete
      </button>
    </output>
  );
}

describe('CameraControlsProvider and toolbar', () => {
  it('starts galaxy animation from the toolbar and commits mode on completion', () => {
    render(
      <CameraControlsProvider bodies={[]}>
        <CameraToolbar />
        <StateProbe />
      </CameraControlsProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Xem Thien Ha' }));

    expect(screen.getByLabelText('camera state').getAttribute('data-is-animating')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(screen.getByLabelText('camera state').getAttribute('data-view-mode')).toBe('Galaxy');
    expect(screen.getByLabelText('camera state').getAttribute('data-is-animating')).toBe('false');
  });

  it('toggles label visibility from the toolbar', () => {
    render(
      <CameraControlsProvider bodies={[]}>
        <CameraToolbar />
        <StateProbe />
      </CameraControlsProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'An nhan' }));

    expect(screen.getByLabelText('camera state').getAttribute('data-labels-enabled')).toBe('false');
  });
});
