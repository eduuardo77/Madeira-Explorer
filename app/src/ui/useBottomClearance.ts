/** `bottomClearance` with this phone's own bar, live: it changes with the navigation setting. */
import { useContext } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { bottomClearance } from './bottomClearance';

export function useBottomClearance(designed: number): number {
  // The context, not `useSafeAreaInsets`, which throws without a provider: the
  // workbench mounts these views on their own.
  return bottomClearance(designed, useContext(SafeAreaInsetsContext)?.bottom ?? 0);
}
