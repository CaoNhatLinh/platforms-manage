import { Platform } from '../value-objects/Platform';
import { IInsightProviderPort } from './IInsightProviderPort';
import { IPostManagerPort } from './IPostManagerPort';
import { IPublisherPort } from './IPublisherPort';
import { ISocialReaderPort } from './ISocialReaderPort';

interface ISocialProviderPort
  extends IPublisherPort, ISocialReaderPort, IInsightProviderPort, IPostManagerPort {
  readonly platform: Platform;
}

export { ISocialProviderPort };
