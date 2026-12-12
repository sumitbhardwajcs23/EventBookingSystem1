import { handler } from '../../src/lambda';

describe('AWS Lambda handler', () => {
  it('routes Lambda Function URL / HTTP API v2 GET /api/health to Express and disables callbackWaitsForEmptyEventLoop', async () => {
    const context = {
      callbackWaitsForEmptyEventLoop: true,
      awsRequestId: 'req-lambda-1',
    };

    const event = {
      version: '2.0',
      routeKey: '$default',
      rawPath: '/api/health',
      rawQueryString: '',
      headers: {
        host: 'example.lambda-url.us-east-1.on.aws',
        'x-forwarded-for': '203.0.113.10',
      },
      requestContext: {
        http: {
          method: 'GET',
          path: '/api/health',
          sourceIp: '203.0.113.10',
          protocol: 'HTTP/1.1',
          userAgent: 'jest-lambda-test',
        },
        requestId: 'req-lambda-1',
      },
      isBase64Encoded: false,
    };

    const response = (await handler(event, context)) as {
      statusCode: number;
      body: string;
    };

    expect(context.callbackWaitsForEmptyEventLoop).toBe(false);
    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({ status: 'ok' });
  });
});
