function integrationEnv(name: string): string | undefined {
  return process.env[name];
}

export function privateFilesIntegrationEndpoint(): string {
  return (
    integrationEnv("S3_INTEGRATION_ENDPOINT") ??
    integrationEnv("S3_ENDPOINT") ??
    "http://localhost:4004"
  );
}

export function privateFilesIntegrationAccessKeyId(): string {
  return (
    integrationEnv("S3_INTEGRATION_ACCESS_KEY_ID") ??
    integrationEnv("S3_ACCESS_KEY_ID") ??
    "timestate"
  );
}

export function privateFilesIntegrationSecretAccessKey(): string {
  return (
    integrationEnv("S3_INTEGRATION_SECRET_ACCESS_KEY") ??
    integrationEnv("S3_SECRET_ACCESS_KEY") ??
    "localdev"
  );
}

export function privateFilesIntegrationRegion(): string {
  return integrationEnv("S3_INTEGRATION_REGION") ?? integrationEnv("S3_REGION") ?? "us-east-1";
}

export function privateFilesIntegrationBucket(): string {
  return integrationEnv("S3_INTEGRATION_PRIVATE_FILES_BUCKET") ?? "timestate-private-files-test";
}
