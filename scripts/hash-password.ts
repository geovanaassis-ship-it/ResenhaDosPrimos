/**
 * Opcional: gera um hash da senha administrativa, para quem preferir não guardar
 * a senha em texto na Vercel. Uso:  npm run hash-password -- "sua-senha-forte"
 * Cadastre o resultado em ADMIN_PASSWORD_HASH (no lugar de ADMIN_PASSWORD).
 */
import { hashPassword } from "../src/lib/password";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Informe uma senha com pelo menos 8 caracteres:  npm run hash-password -- "minha senha"');
  process.exit(1);
}
hashPassword(password).then((hash) => {
  console.log("\nADMIN_PASSWORD_HASH=" + hash + "\n");
});
