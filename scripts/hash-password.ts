/**
 * Gera o hash da senha administrativa.
 * Uso:  npm run hash-password -- "sua-senha-forte"
 * Copie o resultado para a variável de ambiente ADMIN_PASSWORD_HASH.
 */
import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/lib/password";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Informe uma senha com pelo menos 8 caracteres:  npm run hash-password -- "minha senha"');
  process.exit(1);
}
hashPassword(password).then((hash) => {
  console.log("\nADMIN_PASSWORD_HASH=" + hash);
  console.log("ADMIN_SESSION_SECRET=" + randomBytes(32).toString("base64url"));
  console.log("\nCopie as duas linhas acima para as variáveis de ambiente (.env.local e Vercel).\n");
});
