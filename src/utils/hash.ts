import * as crypto from "node:crypto";

export function hashPassword(password: string): string {
  const salt = `$6$rounds=4096$${crypto.randomUUID()}$`;
  const hash = crypto.pbkdf2Sync(password, salt, 4096, 64, 'sha512').toString('base64');
  return `${salt}${hash}`;
}
