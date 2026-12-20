/**
 * Tests error-boundary state and ensures raw errors or stack traces are not exposed.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import React from 'react';
import { ErrorBoundary } from '../modules/board-ui/ErrorBoundary';

describe('Production Error Boundary & Stacktrace Safety', () => {
  it('should initialize with hasError=false', () => {
    const boundary = new ErrorBoundary({ children: null });
    expect(boundary.state.hasError).toBe(false);
  });

  it('should transition to hasError=true on getDerivedStateFromError', () => {
    const nextState = ErrorBoundary.getDerivedStateFromError();
    expect(nextState.hasError).toBe(true);
  });

  it('should render a user-friendly UI without any stacktrace or raw error leaks', () => {
    const boundary = new ErrorBoundary({ children: null });
    boundary.state = { hasError: true };

    const rendered = boundary.render();
    expect(React.isValidElement(rendered)).toBe(true);

    // Convert element tree to string representation to ensure no stacktrace exists
    const renderedString = JSON.stringify(rendered);

    // Verify stack, error filenames and internals are NEVER leaked
    expect(renderedString).not.toContain('stack');
    expect(renderedString).not.toContain('at constructor');
    expect(renderedString).not.toContain('node_modules');
    expect(renderedString).not.toContain('.tsx:');
    expect(renderedString).not.toContain('.ts:');

    // Verify friendly French text is present
    expect(renderedString).toContain('Une erreur inattendue est survenue');
    expect(renderedString).toContain('Recharger');
  });
});
