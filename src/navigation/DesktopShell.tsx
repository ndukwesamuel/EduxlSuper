// On phones the app is full-screen with bottom tabs, so these wrappers do
// nothing. The desktop sidebar layout lives in DesktopShell.web.tsx.
import React from 'react';

export default function DesktopShell({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function DesktopAuthFrame({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
