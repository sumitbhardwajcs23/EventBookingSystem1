import serverlessHttp from 'serverless-http';
import { createApp } from './app';
import { createContainer } from './container';

// Reuse DI container, Prisma client, and Express app across warm Lambda invocations.
const container = createContainer();
const app = createApp({ container });
const expressHandler = serverlessHttp(app);

export interface LambdaContextLike {
  callbackWaitsForEmptyEventLoop?: boolean;
  awsRequestId?: string;
}

/**
 * AWS Lambda entrypoint wrapping the Express application via serverless-http.
 */
export async function handler(event: object, context: LambdaContextLike = {}): Promise<unknown> {
  context.callbackWaitsForEmptyEventLoop = false;
  return expressHandler(event, context);
}
