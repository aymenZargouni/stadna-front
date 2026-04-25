export type NotificationType = 'CHAT_MESSAGE' | 'MATCH_STARTING_SOON' | 'SYSTEM';

export interface StadnaNotification {
  id?: number;
  content: string;
  type: NotificationType;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}
