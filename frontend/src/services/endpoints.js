// TODO(teammate): fill in from the backend API documentation.
export const ENDPOINTS = {
  login: '',
  register: '',

  // Chat. Entries that need an id are functions so the teammate can build the path.
  listConversations: '',
  getMessages: (conversationId) => '', // eslint-disable-line no-unused-vars
  sendMessage: '',

  // Developer dashboard. Merge or remove these if the backend returns everything
  // from a single endpoint. monitoringModels may stay empty if unavailable.
  monitoringSummary: '',
  monitoringTimeseries: '',
  monitoringErrors: '',
  monitoringModels: '',
}