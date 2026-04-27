import 'dotenv/config';
import { startScheduler, runAllBrands } from './src/scheduler/index';

const args = process.argv.slice(2);

if (args.includes('--run-now')) {
  // For testing: bypass cron and run immediately
  runAllBrands()
    .then(() => {
      console.log('Manual run complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Manual run failed:', error);
      process.exit(1);
    });
} else {
  startScheduler();
  // Run immediately on startup so the first check doesn't wait up to 4 hours
  runAllBrands().catch(console.error);
  console.log('Social Listening Agent is running. Press Ctrl+C to stop.');
}
