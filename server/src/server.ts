import app from './app';
import { config } from './config/app.config';
import { schedulerService } from './services/core/scheduler.service';

const PORT = config.port;
const BASE_URL = `http://localhost:${PORT}`;

app.listen(PORT, () => {
  schedulerService.init();
  console.log('\n========================================');
  console.log('        SERVER STARTED SUCCESSFULLY');
  console.log('========================================\n');
  console.log(`📅 Scheduler Service initialized`);
  console.log(`🌍 Environment: ${config.env}`);
  console.log(`\n🚀 Server:       ${BASE_URL}`);
  console.log(`💚 Health Check: ${BASE_URL}/health`);
  console.log(`📡 API Base:     ${BASE_URL}/api\n`);
});
