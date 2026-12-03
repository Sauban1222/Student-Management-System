export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const response = error?.response
  if (!response) {
    return error?.code === 'ECONNABORTED'
      ? 'The request took too long. Please try again.'
      : 'Unable to reach EduManage. Check your connection and try again.'
  }

  if (response.status === 401) {
    return response.data?.message || 'Your session has expired. Please sign in again.'
  }
  if (response.status === 403) return 'You do not have permission to perform this action.'
  if (response.status === 429) return 'Too many attempts. Please wait a while and try again.'
  if (response.status >= 500) return 'EduManage is temporarily unavailable. Please try again shortly.'

  return response.data?.errors?.[0]?.message || response.data?.message || fallback
}
