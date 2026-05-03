import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { uiGenerationQueue, uiQueueEvents } from '../modules/orchestrator/index.js';

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.send('Hello, World!');
});

app.post('/generate', async (req: Request, res: Response): Promise<void> => {
  const { prompt } = req.body;
  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }

  // Enqueue the generation job
  const job = await uiGenerationQueue.add('generate-ui', { prompt });
  res.json({ jobId: job.id, message: 'Job enqueued successfully' });
});

app.get('/status/:jobId', async (req: Request, res: Response): Promise<void> => {
  const jobId = req.params.jobId;
  if (typeof jobId !== 'string') {
    res.status(400).json({ error: 'Invalid Job ID' });
    return;
  }
  
  const job = await uiGenerationQueue.getJob(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  const state = await job.getState();
  const progress = job.progress;
  const result = job.returnvalue;

  res.json({ id: job.id, state, progress, result });
});

app.get('/stream/:jobId', async (req: Request, res: Response): Promise<void> => {
  const jobId = req.params.jobId;
  
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const onProgress = ({ jobId: eventJobId, data }: { jobId: string, data: any }) => {
    if (eventJobId === jobId) {
      res.write(`data: ${JSON.stringify({ type: 'progress', data })}\n\n`);
    }
  };

  const onCompleted = ({ jobId: eventJobId, returnvalue }: { jobId: string, returnvalue: any }) => {
    if (eventJobId === jobId) {
      res.write(`data: ${JSON.stringify({ type: 'completed', data: returnvalue })}\n\n`);
      cleanup();
      res.end();
    }
  };

  const onFailed = ({ jobId: eventJobId, failedReason }: { jobId: string, failedReason: string }) => {
    if (eventJobId === jobId) {
      res.write(`data: ${JSON.stringify({ type: 'error', data: failedReason })}\n\n`);
      cleanup();
      res.end();
    }
  };

  uiQueueEvents.on('progress', onProgress);
  uiQueueEvents.on('completed', onCompleted);
  uiQueueEvents.on('failed', onFailed);

  const cleanup = () => {
    uiQueueEvents.off('progress', onProgress);
    uiQueueEvents.off('completed', onCompleted);
    uiQueueEvents.off('failed', onFailed);
  };

  req.on('close', cleanup);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});