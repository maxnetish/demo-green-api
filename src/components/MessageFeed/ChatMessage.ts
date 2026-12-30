export default interface ChatMessage {
  id: string;
  text: string;
  type: 'incoming' | 'outcoming';
  // incoming: boolean;
  timestamp: number;
}
