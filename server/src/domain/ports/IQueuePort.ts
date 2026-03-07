interface QueueJob<T = any> {
  id: string;
  name: string;
  data: T;
  priority?: number;
  delay?: number;
}

interface IQueuePort {
  add<T>(
    queueName: string,
    jobName: string,
    data: T,
    options?: { priority?: number; delay?: number }
  ): Promise<string>;
  process<T>(queueName: string, processor: (data: T) => Promise<void>, concurrency?: number): void;
}

export { IQueuePort, QueueJob };
