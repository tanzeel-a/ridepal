export enum ImpactFeedbackStyle {
  Light = 'light',
  Medium = 'medium',
  Heavy = 'heavy',
}

export enum NotificationFeedbackType {
  Success = 'success',
  Warning = 'warning',
  Error = 'error',
}

function tryVibrate(ms: number = 10) {
  try {
    navigator?.vibrate?.(ms);
  } catch {}
}

export async function impactAsync(style: ImpactFeedbackStyle = ImpactFeedbackStyle.Medium): Promise<void> {
  tryVibrate(style === ImpactFeedbackStyle.Heavy ? 20 : 10);
}

export async function notificationAsync(type: NotificationFeedbackType = NotificationFeedbackType.Success): Promise<void> {
  tryVibrate(type === NotificationFeedbackType.Error ? 30 : 15);
}

export async function selectionAsync(): Promise<void> {
  tryVibrate(5);
}
