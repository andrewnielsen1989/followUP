import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Modal from './Modal';

describe('Modal', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders nothing when open is false', () => {
    const { container } = render(
      <Modal open={false} onClose={jest.fn()} title="Test Modal">
        <p>content</p>
      </Modal>
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders title when open is true', () => {
    render(
      <Modal open={true} onClose={jest.fn()} title="My Modal Title">
        <p>child content</p>
      </Modal>
    );
    expect(screen.getByText('My Modal Title')).toBeInTheDocument();
  });

  it('renders children when open is true', () => {
    render(
      <Modal open={true} onClose={jest.fn()} title="Title">
        <p>Hello from children</p>
      </Modal>
    );
    expect(screen.getByText('Hello from children')).toBeInTheDocument();
  });

  it('does not render children when open is false', () => {
    render(
      <Modal open={false} onClose={jest.fn()} title="Title">
        <p>Should not appear</p>
      </Modal>
    );
    expect(screen.queryByText('Should not appear')).not.toBeInTheDocument();
  });

  it('calls onClose when backdrop is clicked', () => {
    const onClose = jest.fn();
    render(
      <Modal open={true} onClose={onClose} title="Title">
        <p>content</p>
      </Modal>
    );
    // The backdrop is the absolute-positioned div with bg-black/60
    const backdrop = document.querySelector('.absolute.inset-0') as HTMLElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = jest.fn();
    render(
      <Modal open={true} onClose={onClose} title="Title">
        <p>content</p>
      </Modal>
    );
    // The close button renders × (times symbol)
    const closeBtn = screen.getByRole('button');
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders an h2 with the title text', () => {
    render(
      <Modal open={true} onClose={jest.fn()} title="Section Title">
        <span>child</span>
      </Modal>
    );
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent('Section Title');
  });
});
