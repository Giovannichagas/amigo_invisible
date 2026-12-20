declare namespace Cloudflare {
  interface Env {
    DB?: D1Database; BUCKET?: R2Bucket;
    DRAW_SECRET?: string; RESEND_API_KEY?: string; EMAIL_FROM?: string;
  }
}
