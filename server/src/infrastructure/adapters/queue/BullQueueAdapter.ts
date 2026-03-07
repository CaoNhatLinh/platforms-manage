import { config } from '@config/app.config';
import { IQueuePort } from '@domain/ports/IQueuePort';
import { Queue, Worker, QueueEvents, Job } from 'bullmq';
import Redis from 'ioredis';

export class BullQueueAdapter implements IQueuePort {
  private readonly connection: Redis;
  private readonly queues: Map<string, Queue> = new Map();
  private isConnected = false;

  constructor() {
    this.connection = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      maxRetriesPerRequest: null,
      lazyConnect: true,
      retryStrategy: (times) => {
        if (times > 10) {
          return null;
        }
        return Math.min(times * 50, 2000);
      },
    });
    this.connection.on('error', (err) => {
      if (this.isConnected) {
        this.isConnected = false;
      }
    });

    this.connection.on('connect', () => {
      this.isConnected = true;
    });
  }

  private getQueue(queueName: string): Queue {
    if (!this.queues.has(queueName)) {
      const queue = new Queue(queueName, {
        connection: this.connection as any,
      });
      queue.on('error', (err) => {});
      this.queues.set(queueName, queue);
    }
    return this.queues.get(queueName)!;
  }

  async add<T>(
    queueName: string,
    jobName: string,
    data: T,
    options?: { priority?: number; delay?: number }
  ): Promise<string> {
    try {
      if (this.connection.status !== 'ready' && this.connection.status !== 'connecting') {
        try {
          await this.connection.connect();
        } catch (e) {}
      }

      const queue = this.getQueue(queueName);
      const job = await queue.add(jobName, data, {
        priority: options?.priority,
        delay: options?.delay,
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      });
      return job.id!;
    } catch (error) {
      throw error;
    }
  }

  process<T>(queueName: string, processor: (data: T) => Promise<void>, concurrency = 2): void {
    try {
      const worker = new Worker(
        queueName,
        async (job: Job) => {
          await processor(job.data);
        },
        {
          connection: this.connection as any,
          concurrency,
        }
      );
      worker.on('error', (err) => {});
    } catch (error) {}
  }
}
