// Routes of the AgriLLM gateway (FastAPI, port 8000).
// The gateway now has /auth/login and /auth/register.
// Conversations are still kept in the browser (localStorage), so those stay empty.
export const ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',

  listConversations: '',
  getMessages: (conversationId) => '', // eslint-disable-line no-unused-vars
  sendMessage: '/generate',

  // /metrics/requests returns raw rows: the frontend builds the charts from them.
  monitoringSummary: '/metrics/summary',
  monitoringTimeseries: '/metrics/requests',
  monitoringErrors: '/metrics/requests',
  monitoringModels: '/metrics/requests',
  monitoringTopics: '/metrics/topics',
}