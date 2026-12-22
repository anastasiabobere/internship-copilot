import { app } from './api/app.ts';
import { startDailySchedule } from './daily.ts';

const PORT = 3001;

// 127.0.0.1 means other devices on the network cannot connect.
app.listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`API ready on http://localhost:${PORT}`);
  startDailySchedule();
});
