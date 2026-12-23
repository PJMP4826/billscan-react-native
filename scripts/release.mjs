#!/usr/bin/env node
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const run = (cmd, options = {}) => execSync(cmd, { stdio: 'inherit', ...options });
const capture = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim();

const rl = createInterface({ input, output });

try {
  // 1. Verificar que no haya cambios sin commitear
  const status = capture('git status --porcelain');
  if (status) {
    console.error('\n❌ Tienes cambios sin commitear. Haz commit o stash antes de liberar.');
    process.exit(1);
  }

  const branch = capture('git rev-parse --abbrev-ref HEAD');
  const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));
  const currentVersion = pkg.version;

  console.log(`\n📦 BillScan — Versión actual: v${currentVersion} (rama: ${branch})`);
  console.log('\n¿Qué tipo de versión quieres lanzar?');
  console.log('  1) prerelease  -> Prueba cerrada (alpha)  [ej. 1.0.0-beta.0 -> 1.0.0-beta.1]');
  console.log('  2) patch       -> Producción (corrección) [ej. 1.0.0 -> 1.0.1]');
  console.log('  3) minor       -> Producción (feature)    [ej. 1.0.0 -> 1.1.0]');
  console.log('  4) major       -> Producción (breaking)   [ej. 1.0.0 -> 2.0.0]');

  const choice = (await rl.question('\nElige una opción (1-4): ')).trim();

  const map = {
    '1': { bump: 'prerelease --preid=beta', target: 'Prueba cerrada (alpha)' },
    '2': { bump: 'patch', target: 'Producción (production)' },
    '3': { bump: 'minor', target: 'Producción (production)' },
    '4': { bump: 'major', target: 'Producción (production)' },
  };

  const selected = map[choice];
  if (!selected) {
    console.error('\n❌ Opción inválida. Cancelado.');
    process.exit(1);
  }

  const confirm = (
    await rl.question(`\nSe ejecutará "pnpm version ${selected.bump}" hacia ${selected.target}. ¿Continuar? (s/N): `)
  )
    .trim()
    .toLowerCase();

  if (confirm !== 's' && confirm !== 'si' && confirm !== 'sí' && confirm !== 'y') {
    console.log('\nCancelado.');
    process.exit(0);
  }

  run(`pnpm version ${selected.bump}`);
  run('git push --follow-tags');

  const newPkg = JSON.parse(readFileSync('./package.json', 'utf8'));
  console.log(`\n✅ Listo: tag v${newPkg.version} enviado a GitHub. Revisa el avance en GitHub Actions.`);
} finally {
  rl.close();
}