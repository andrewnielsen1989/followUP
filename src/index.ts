import chalk from 'chalk';
import { mainMenu } from './commands/interactive';

process.on('SIGINT', () => {
  console.log(chalk.dim('\n\nGoodbye!\n'));
  process.exit(0);
});

mainMenu().catch(err => {
  console.error(chalk.red('\nFatal error:'), err.message);
  process.exit(1);
});
