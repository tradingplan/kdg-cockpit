const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const envPath = path.join(__dirname, '../.env');
let neonUrl = '';

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  // Busca a URL da Neon mesmo se ela estiver comentada no .env
  const match = envContent.match(/(postgresql:\/\/neondb_owner:[^"\s\n]+)/);
  if (match) {
    neonUrl = match[1];
  }
}

if (!neonUrl) {
  console.error("❌ Não foi possível encontrar a URL de conexão do Neon no seu arquivo .env.");
  process.exit(1);
}

console.log("🔄 Iniciando sincronização do banco local com a Neon...");

try {
  const cwd = process.cwd();

  console.log("📥 1/4 Extraindo backup da Neon via container temporário Postgres 18...");
  execSync(
    `docker run --rm -v "${cwd}:/backup" postgres:18 pg_dump "${neonUrl}" --clean --no-owner --no-privileges -f /backup/neon_backup.sql`,
    { stdio: 'inherit' }
  );

  console.log("🧹 2/4 Resetando banco local para evitar conflito de IDs antigos...");
  execSync('npx prisma db push --force-reset', { stdio: 'inherit' });

  console.log("📤 3/4 Copiando o script SQL para o container local...");
  execSync('docker cp ./neon_backup.sql kdg-labs-postgres:/tmp/neon_backup.sql', { stdio: 'inherit' });

  console.log("⚡ 4/4 Executando a restauração dos dados no Postgres local...");
  execSync('docker exec -i kdg-labs-postgres psql -U postgres -d kdg_labs -f /tmp/neon_backup.sql', { stdio: 'inherit' });

  console.log("🧼 Limpando arquivos temporários...");
  execSync('docker exec -i kdg-labs-postgres rm /tmp/neon_backup.sql', { stdio: 'inherit' });
  
  const localSqlFile = path.join(cwd, 'neon_backup.sql');
  if (fs.existsSync(localSqlFile)) {
    fs.unlinkSync(localSqlFile);
  }

  console.log("✅ Banco local sincronizado com sucesso com a Neon!");
} catch (error) {
  console.error("❌ Erro durante a sincronização:", error.message);
  process.exit(1);
}
