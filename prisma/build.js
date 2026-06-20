/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const schemaPath = path.join(__dirname, 'schema.prisma');
const url = process.env.DATABASE_URL;

if (url && (url.startsWith('postgres://') || url.startsWith('postgresql://'))) {
  try {
    let content = fs.readFileSync(schemaPath, 'utf8');
    if (content.includes('provider = "sqlite"')) {
      content = content.replace('provider = "sqlite"', 'provider = "postgresql"');
      fs.writeFileSync(schemaPath, content);
      console.log('Prisma: Dectectado banco PostgreSQL. Provedor alterado para "postgresql" para o build de produção.');
    } else {
      console.log('Prisma: Provedor já configurado como "postgresql".');
    }
  } catch (error) {
    console.error('Prisma: Erro ao ajustar o provedor no schema.prisma:', error);
  }
} else {
  console.log('Prisma: Utilizando provedor padrão (sqlite) para desenvolvimento local.');
}
