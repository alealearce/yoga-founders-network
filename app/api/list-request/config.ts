/** True when the form can send its email. Read by /api/health. */
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);
