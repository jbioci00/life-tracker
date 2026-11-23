import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Vibracija na dodir (samo na mobitelu; na webu ne radi ništa)
export const tap = () => {
  if (Platform.OS === 'web') return;
  try { Haptics.selectionAsync(); } catch {}
};

export const success = () => {
  if (Platform.OS === 'web') return;
  try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
};
