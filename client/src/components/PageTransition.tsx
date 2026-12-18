import { ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
  transitionKey?: string;
  skipInitialAnimation?: boolean;
}

export function PageTransition({ children, transitionKey, skipInitialAnimation = false }: PageTransitionProps) {
  void transitionKey;
  void skipInitialAnimation;
  return <div>{children}</div>;
}
