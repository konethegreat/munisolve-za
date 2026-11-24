export function createInitialMessages(initialMessage, timestamp = new Date().toISOString()) {
  if (!initialMessage) return [];
  return [
    {
      role: 'assistant',
      content: initialMessage,
      timestamp,
    },
  ];
}

export function getInitialUnreadCount(initialMessage) {
  return initialMessage ? 1 : 0;
}
