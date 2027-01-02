// Runtime configuration. Neon injects DATABASE_URL, the Auth URLs and the
// storage credentials; everything else is set on the function deployment.

const req = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
};
const opt = (name: string): string | undefined => process.env[name] || undefined;

export const env = {
  databaseUrl: () => req('DATABASE_URL'),
  authBaseUrl: () => req('NEON_AUTH_BASE_URL'),
  authJwksUrl: () => opt('NEON_AUTH_JWKS_URL') ?? `${req('NEON_AUTH_BASE_URL')}/.well-known/jwks.json`,

  s3Endpoint: () => req('AWS_ENDPOINT_URL_S3').replace(/\/+$/, ''),
  s3Region: () => opt('AWS_REGION') ?? 'us-east-1',
  s3AccessKey: () => req('AWS_ACCESS_KEY_ID'),
  s3SecretKey: () => req('AWS_SECRET_ACCESS_KEY'),

  /** Public address of the web app, used in email links. */
  appUrl: () => (opt('APP_URL') ?? 'https://zozunogoal.zozuno.space').replace(/\/+$/, ''),
  /** Where browsers fetch stored files: the app's own domain, rewritten to the storage endpoint. */
  publicFilesUrl: () => (opt('PUBLIC_FILES_URL') ?? `${env.appUrl()}/api/files`).replace(/\/+$/, ''),
  /** Comma-separated browser origins allowed to call the API. */
  allowedOrigins: () =>
    (opt('ALLOWED_ORIGINS') ?? 'http://localhost:8080,https://zozunogoal.zozuno.space')
      .split(',').map((s) => s.trim()).filter(Boolean),

  vapidPublic: () => opt('VAPID_PUBLIC_KEY'),
  vapidPrivate: () => opt('VAPID_PRIVATE_KEY'),
  vapidSubject: () => opt('VAPID_SUBJECT') ?? 'mailto:notifications@zozuno.space',

  /** Optional: Resend for email. Without it emails are skipped and logged. */
  resendKey: () => opt('RESEND_API_KEY'),
  emailFrom: () => opt('EMAIL_FROM') ?? 'Zuno Goal <noreply@zozuno.space>',

  /** Optional: OpenAI key for spoken reminder tones. */
  openaiKey: () => opt('OPENAI_API_KEY'),

  /** Optional: WhatsApp Cloud API (Meta) for mirrored notifications. */
  whatsappToken: () => opt('WHATSAPP_ACCESS_TOKEN'),
  whatsappPhoneId: () => opt('WHATSAPP_PHONE_NUMBER_ID'),
  whatsappTemplate: () => opt('WHATSAPP_TEMPLATE') ?? 'goalpath_notification',

  /** Optional shared secret so the cron routes can also be called by hand or by an external scheduler. */
  cronSecret: () => opt('CRON_SECRET'),
};
