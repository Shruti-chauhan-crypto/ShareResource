const dayMs = 86400000;

// Store the agreed rate on each new request so later policy changes cannot reprice it.
export const policy = {
  dailyRate: 10,
  reminderHours: 24,
  currency: 'INR'
};

export function lateFee(request, now = Date.now()) {
  if (request.status === 'returned') return request.finalLateFee ?? 0;
  if (!['borrowed', 'return_requested'].includes(request.status)) return 0;
  const lateMs = now - request.dueDate;
  return Math.max(0, Math.ceil(lateMs / dayMs)) * (request.dailyRate ?? policy.dailyRate);
}
