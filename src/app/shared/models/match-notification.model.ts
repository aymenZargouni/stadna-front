export enum MatchNotificationType {
  CHAT_MESSAGE = 'CHAT_MESSAGE',
  MATCH_STARTING_SOON = 'MATCH_STARTING_SOON',
  SYSTEM = 'SYSTEM'
}

export interface MatchNotification {
  id: number;
  content: string;
  type: MatchNotificationType;
  relatedId?: number;
  isRead: boolean;
  createdAt: string;
}
