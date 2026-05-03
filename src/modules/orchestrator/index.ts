import { Queue, Worker, QueueEvents } from 'bullmq';
import { IntentParser } from '../intent-parser/index.js';
import { UIReasoner } from '../ui-reasoner/index.js';
import { Codegen } from '../codegen/index.js';

const connection = { host: '127.0.0.1', port: 6379 };

export const uiGenerationQueue = new Queue('ui-generation', { connection });
export const uiQueueEvents = new QueueEvents('ui-generation', { connection });

const intentParser = new IntentParser();
const uiReasoner = new UIReasoner();
const codegen = new Codegen();

export const uiWorker = new Worker('ui-generation', async (job) => {
  const { prompt } = job.data;
  
  await job.updateProgress({ step: 'parsing_intent', percent: 10 });
  
  // 1. Parse Intent
  const intent = await intentParser.parse(prompt);
  await job.updateProgress({ step: 'reasoning_ui', percent: 30 });

  // 2. Reason & generate AST
  const ast = await uiReasoner.plan(intent);
  await job.updateProgress({ step: 'generating_code', percent: 60 });

  // 3. Generate HTML
  const html = await codegen.generateHTML(ast, intent.theme);
  await job.updateProgress({ step: 'completed', percent: 100 });

  return { intent, ast, html };
}, { connection });

uiWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed!`);
});

uiWorker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err);
});
