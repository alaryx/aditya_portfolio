import "dotenv/config";

// Unit tests that hash keys need a secret even when .env is absent (e.g. CI).
process.env.AUTH_SECRET ??= "test-only-secret-not-used-in-production";
